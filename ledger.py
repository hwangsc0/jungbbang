import datetime as dt
import json
import os
import re
import sqlite3
import sys
import uuid
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
DB = Path(os.environ.get("LEDGER_DB", ROOT / ".private" / "ledger.sqlite3"))
CATEGORIES = ["대출", "보험", "생활비", "교육", "관리비", "저축", "기타"]
SCHEMA = """
CREATE TABLE IF NOT EXISTS items (
 id INTEGER PRIMARY KEY, category TEXT NOT NULL, name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS history (
 item INTEGER NOT NULL REFERENCES items, month TEXT NOT NULL, amount INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('confirmed','pending','skipped')), PRIMARY KEY(item, month)
);
CREATE TABLE IF NOT EXISTS payments (
 id TEXT PRIMARY KEY, item INTEGER NOT NULL REFERENCES items, day TEXT NOT NULL,
 amount INTEGER NOT NULL CHECK(amount >= 0), memo TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS imports (source TEXT PRIMARY KEY);
"""

@contextmanager
def connection():
    db = sqlite3.connect(DB, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    try:
        with db:
            yield db
    finally:
        db.close()

def initialize():
    DB.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with connection() as db:
        db.executescript(SCHEMA)
        db.execute("BEGIN IMMEDIATE")
        columns = {r["name"] for r in db.execute("PRAGMA table_info(history)")}
        if "basis_month" not in columns:
            db.execute("ALTER TABLE history ADD COLUMN basis_month TEXT")
        if "manual" not in columns:
            db.execute("ALTER TABLE history ADD COLUMN manual INTEGER NOT NULL DEFAULT 0")
    os.chmod(DB, 0o600)

def import_records(data):
    with connection() as db:
        db.execute("BEGIN IMMEDIATE")
        if db.execute("SELECT 1 FROM imports WHERE source=?", (data["source"],)).fetchone():
            return
        for row in data["items"]:
            item = db.execute("INSERT INTO items(category,name) VALUES (?,?)",
                              (row["category"], row["name"])).lastrowid
            db.executemany("INSERT INTO history(item,month,amount,status) VALUES (?,?,?,?)",
                           [(item, m, a, s) for m, a, s in row["months"]])
        db.execute("INSERT INTO imports VALUES (?)", (data["source"],))

def read_state():
    with connection() as db:
        db.execute("BEGIN")
        return {table: [dict(row) for row in db.execute("SELECT * FROM " + table)]
                for table in ("items", "history", "payments")}

def require(condition, message):
    if not condition:
        raise ValueError(message)

def validate_amount(amount):
    require(type(amount) is int and 0 <= amount <= 99999999999,
            "금액은 0원부터 99,999,999,999원까지 정수로 입력해 주세요.")

def item_id(db, data):
    item = data.get("item")
    require(type(item) is int and db.execute("SELECT 1 FROM items WHERE id=?", (item,)).fetchone(),
            "항목을 선택해 주세요.")
    return item

def mutate(action, data):
    require(isinstance(data, dict), "입력 형식을 확인해 주세요.")
    with connection() as db:
        db.execute("BEGIN IMMEDIATE")
        if action == "/api/month-entry":
            item = item_id(db, data)
            month, amount = data.get("month"), data.get("amount")
            validate_amount(amount)
            require(isinstance(month, str) and re.fullmatch(r"[0-9]{4}-(0[1-9]|1[0-2])", month)
                    and "0001-01" <= month <= dt.date.today().strftime("%Y-%m"),
                    "실제로 납부한 월을 선택해 주세요.")
            conflict = "다른 기록이 있어요. 새로고침 후 금액을 확인해 주세요."
            payment = db.execute("SELECT 1 FROM payments WHERE item=? AND substr(day,1,7)=? LIMIT 1",
                                 (item, month)).fetchone()
            require(not payment, conflict)
            record = db.execute("SELECT amount,status FROM history WHERE item=? AND month=?",
                                (item, month)).fetchone()
            expected = data.get("existing")
            if record:
                require(record["status"] in ("pending", "skipped") and expected == dict(record), conflict)
                db.execute("UPDATE history SET amount=?,status='confirmed' WHERE item=? AND month=?",
                           (amount, item, month))
            else:
                require(expected is None, conflict)
                db.execute("INSERT INTO history(item,month,amount,status,manual) VALUES (?,?,?,'confirmed',1)",
                           (item, month, amount))
            return {}
        if action == "/api/amount":
            amount, previous = data.get("amount"), data.get("previous")
            validate_amount(amount)
            require(type(previous) is int, "기존 금액을 확인해 주세요.")
            item = item_id(db, data)
            if data.get("kind") == "history":
                changed = db.execute(
                    "UPDATE history SET amount=? WHERE item=? AND month=? AND amount=? AND status='confirmed'",
                    (amount, item, data.get("month"), previous))
            else:
                require(data.get("kind") == "payment", "기록 종류를 확인해 주세요.")
                changed = db.execute(
                    "UPDATE payments SET amount=? WHERE id=? AND item=? AND substr(day,1,7)=? AND amount=?",
                    (amount, data.get("id"), item, data.get("month"), previous))
            require(changed.rowcount, "기록이 변경됐어요. 새로고침한 뒤 다시 확인해 주세요.")
            return {}
        if action == "/api/items":
            category, name = data.get("category"), str(data.get("name", "")).strip()
            require(category in CATEGORIES and 0 < len(name) <= 120, "분류와 항목명을 확인해 주세요.")
            exists = db.execute("SELECT id FROM items WHERE category=? AND name=?", (category, name)).fetchone()
            if exists:
                return {"id": exists[0]}
            return {"id": db.execute("INSERT INTO items(category,name) VALUES (?,?)", (category,name)).lastrowid}
        if action == "/api/review":
            item = item_id(db, data)
            month, status = data.get("month"), data.get("status")
            require(isinstance(month,str) and status in ("confirmed","skipped","pending"), "확인 상태가 올바르지 않아요.")
            require(status != "confirmed" or month <= dt.date.today().strftime("%Y-%m"),
                    "미래 월은 납부 후 반영해 주세요.")
            changed = db.execute("UPDATE history SET status=? WHERE item=? AND month=? AND status=?",
                                 (status, item, month, data.get("previous"))).rowcount
            require(changed, "기록 상태가 변경됐어요. 새로고침해 주세요.")
            return {}
        require(action in ("/api/payments", "/api/edit", "/api/delete"), "지원하지 않는 요청이에요.")
        key = str(data.get("id", ""))
        require(re.fullmatch(r"[0-9a-f-]{36}", key) and str(uuid.UUID(key)) == key, "저장 번호가 올바르지 않아요.")
        if action == "/api/delete":
            require(db.execute("DELETE FROM payments WHERE id=?", (key,)).rowcount, "이미 삭제된 기록이에요.")
            return {}
        item = item_id(db, data)
        raw_day, amount, memo = data.get("day"), data.get("amount"), data.get("memo", "")
        require(isinstance(raw_day,str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw_day), "납부일을 확인해 주세요.")
        try:
            day = dt.date.fromisoformat(raw_day)
        except ValueError:
            raise ValueError("납부일을 확인해 주세요.") from None
        require(day <= dt.date.today(), "실제로 납부한 날짜를 입력해 주세요.")
        validate_amount(amount)
        require(isinstance(memo,str) and len(memo) <= 240, "메모는 240자까지 입력할 수 있어요.")
        values = (item, day.isoformat(), amount, memo.strip(), key)
        if action == "/api/edit":
            require(db.execute("UPDATE payments SET item=?,day=?,amount=?,memo=? WHERE id=?", values).rowcount,
                    "기록을 찾을 수 없어요.")
        else:
            saved = db.execute("SELECT item,day,amount,memo,id FROM payments WHERE id=?", (key,)).fetchone()
            if saved:
                require(tuple(saved) == values, "같은 저장 번호에 다른 내용이 있어요. 새로고침해 주세요.")
            else:
                db.execute("INSERT INTO payments(item,day,amount,memo,id) VALUES (?,?,?,?,?)", values)
        return {"id": key}

class Handler(BaseHTTPRequestHandler):
    def reply(self, status, content, mime):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'self'; font-src 'self' https://sui.ssgcdn.com; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def result(self, code, value):
        self.reply(code, json.dumps(value, ensure_ascii=False).encode(), "application/json; charset=utf-8")

    def allowed(self):
        port = self.server.server_port
        return self.headers.get("Host") in (f"127.0.0.1:{port}", f"localhost:{port}")

    def do_GET(self):
        if not self.allowed():
            return self.result(403, {})
        path = urlsplit(self.path).path
        if path == "/api/state":
            return self.result(200, read_state())
        files = {"/": ("index.html","text/html"), "/style.css": ("style.css","text/css"),
                 "/app.js": ("app.js","text/javascript"), "/mark.svg": ("mark.svg","image/svg+xml")}
        if path not in files:
            return self.result(404,{})
        name, mime = files[path]
        self.reply(200, (ROOT / "static" / name).read_bytes(), mime + "; charset=utf-8")

    def do_POST(self):
        origin = self.headers.get("Origin")
        if not self.allowed() or (origin and origin != "http://" + self.headers["Host"]):
            return self.result(403,{})
        if self.headers.get_content_type() != "application/json":
            return self.result(415,{})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            require(0 < size <= 8192, "요청 크기가 올바르지 않아요.")
            data = json.loads(self.rfile.read(size))
            self.result(200, mutate(self.path, data))
        except (ValueError, TypeError) as exc:
            self.result(400, {"error": str(exc)})
        except sqlite3.Error:
            self.result(503, {"error": "저장소에 연결하지 못했어요. 잠시 후 다시 시도해 주세요."})

if __name__ == "__main__":
    initialize()
    if sys.argv[1:] == ["--import"]:
        import_records(json.load(sys.stdin))
    else:
        port = int(os.environ.get("PORT", "8765"))
        server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
        print(f"http://localhost:{port}", flush=True)
        server.serve_forever()
