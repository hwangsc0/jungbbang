const categories = ["대출", "보험", "생활비", "교육", "관리비", "저축", "기타"];
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const monthPattern = /^[0-9]{4}-(?:0[1-9]|1[0-2])$/;
const conflict = "다른 기록이 있어요. 새로고침 후 다시 확인해 주세요.";

function check(condition, message = "장부 데이터 형식을 확인해 주세요.") {
  if (!condition) throw new Error(message);
}
function validAmount(n) {
  return Number.isSafeInteger(n) && n >= 0 && n <= 99999999999;
}
function validDay(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + "T12:00:00Z");
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === day;
}

export function emptyLedger() { return {items: [], history: [], payments: []}; }

export function validateLedger(s) {
  check(s && [s.items, s.history, s.payments].every(Array.isArray));
  const items = new Set();
  for (const item of s.items) {
    check(Number.isSafeInteger(item.id) && item.id > 0 && !items.has(item.id));
    check(categories.includes(item.category) && typeof item.name === "string" && item.name.trim() && item.name.length <= 120);
    items.add(item.id);
  }
  const seen = new Set();
  for (const r of s.history) {
    const key = r.item + "/" + r.month;
    check(items.has(r.item) && monthPattern.test(r.month) && !seen.has(key));
    check(validAmount(r.amount) && ["pending", "confirmed", "skipped"].includes(r.status));
    check(r.basis_month == null || monthPattern.test(r.basis_month));
    seen.add(key);
  }
  for (const p of s.payments) {
    check(uuid.test(p.id) && !seen.has(p.id) && items.has(p.item) && validDay(p.day));
    check(validAmount(p.amount) && typeof p.memo === "string" && p.memo.length <= 240);
    seen.add(p.id);
  }
  return s;
}

export function changeLedger(s, path, data, today) {
  if (path === "/api/items") {
    const name = data.name.trim();
    const existing = s.items.find(i => i.category === data.category && i.name === name);
    if (existing) return {id: existing.id};
    const id = s.items.reduce((max,i) => Math.max(i.id,max), 0) + 1;
    s.items.push({id, category:data.category, name});
    return {id};
  }
  const payment = s.payments.find(p => p.id === data.id);
  if (path === "/api/delete") {
    check(payment, conflict);
    s.payments.splice(s.payments.indexOf(payment), 1);
    return {};
  }
  check(s.items.some(i => i.id === data.item), "항목을 선택해 주세요.");
  const monthly = s.history.find(r => r.item === data.item && r.month === data.month);
  if (path === "/api/review") {
    check(monthly && monthly.status === data.previous, conflict);
    check(data.status !== "confirmed" || data.month <= today.slice(0,7), "실제 납부한 월을 선택해 주세요.");
    monthly.status = data.status;
    return {};
  }
  check(validAmount(data.amount), "금액을 확인해 주세요.");
  if (path === "/api/month-entry") {
    check(monthPattern.test(data.month) && data.month <= today.slice(0,7), "실제 납부한 월을 선택해 주세요.");
    check(!s.payments.some(p => p.item === data.item && p.day.startsWith(data.month)), conflict);
    if (monthly) {
      check(monthly.status !== "confirmed" && monthly.status === data.existing?.status && monthly.amount === data.existing?.amount, conflict);
      monthly.amount = data.amount;
      monthly.status = "confirmed";
    } else {
      check(!data.existing, conflict);
      s.history.push({item:data.item, month:data.month, amount:data.amount, manual:1, status:"confirmed"});
    }
    return {};
  }
  if (path === "/api/amount") {
    const row = data.kind === "history" ? monthly : payment;
    check(row && row.amount === data.previous, conflict);
    if (data.kind === "history") check(row.status === "confirmed", conflict);
    else check(row.item === data.item && row.day.startsWith(data.month), conflict);
    row.amount = data.amount;
    return {};
  }
  check(path === "/api/payments" || path === "/api/edit");
  check(validDay(data.day) && data.day <= today, "실제 납부일을 확인해 주세요.");
  const values = {id:data.id, item:data.item, day:data.day, amount:data.amount, memo:data.memo.trim()};
  if (path === "/api/edit") {
    check(payment, conflict);
    Object.assign(payment, values);
  } else if (payment) {
    check(Object.entries(values).every(([key,v]) => payment[key] === v), conflict);
  } else {
    s.payments.push(values);
  }
  return {id:data.id};
}
