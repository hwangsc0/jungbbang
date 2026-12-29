import { createClient } from "@supabase/supabase-js";
import { changeLedger, emptyLedger, validateLedger } from "./ledger-state.js";

const db = createClient(PROJECT_URL, PUBLISHABLE_KEY, {
  auth:{storageKey:"chagok-"+new URL(PROJECT_URL).hostname.split(".")[0],detectSessionInUrl:false}
});
let userId, revision = 0, snapshot;
const table = () => db.from("chagok_ledgers");
const conflict = "다른 기기에서 장부가 바뀌었어요. 새로고침한 뒤 다시 확인해 주세요.";

async function load() {
  const {data,error} = await table().select("document,revision").eq("owner_id",userId).maybeSingle();
  if(error) throw error;
  revision=data?.revision || 0;
  snapshot=validateLedger(data?.document || emptyLedger());
  return structuredClone(snapshot);
}

async function save(document) {
  validateLedger(document);
  const next=revision+1;
  const changes={document,revision:next};
  const query=revision
    ? table().update(changes).eq("owner_id",userId).eq("revision",revision)
    : table().insert({...changes,owner_id:userId});
  const {data,error}=await query.select("revision").maybeSingle();
  if(error?.code==="23505" || (!error && !data)) throw Error(conflict);
  if(error) throw error;
  revision=next;
  snapshot=document;
}

async function api(path,data) {
  if(!userId)throw Error("로그인이 필요해요.");
  if(path==="/api/state")return load();
  const draft=structuredClone(snapshot);
  const now=new Date();
  const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
  const result=changeLedger(draft,path,data,today);
  await save(draft);
  return result;
}

function signIn() {
  const app=document.querySelector("#app");
  app.innerHTML='<section class="card panel" style="max-width:420px;margin:3rem auto"><form class="form"><h2>내 가계부 로그인</h2><label>이메일<input type="email" name="email" autocomplete="username" required></label><label>비밀번호<input type="password" name="password" autocomplete="current-password" required></label><p class="msg" role="alert"></p><button class="btn primary">로그인</button></form></section>';
  return new Promise(resolve=>{
    const form=app.querySelector("form");
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      const button=form.querySelector("button");
      if(button.disabled)return;
      button.disabled=true;
      try {
        const values=new FormData(form);
        const {data,error}=await db.auth.signInWithPassword({email:values.get("email"),password:values.get("password")});
        if(error)throw error;
        resolve(data.user.id);
      } catch {
        form.querySelector(".msg").textContent="로그인하지 못했어요. 이메일, 비밀번호와 연결 상태를 확인해 주세요.";
      } finally {button.disabled=false;}
    });
  });
}

async function init() {
  document.querySelector(".local").textContent="개인 클라우드 장부";
  const {data,error}=await db.auth.getSession();
  if(error)throw error;
  userId=data.session?.user.id || await signIn();
  db.auth.onAuthStateChange((_,session)=>{if(session?.user.id!==userId)location.reload();});
  const button=document.createElement("button");
  button.className="btn";
  button.textContent="로그아웃";
  button.onclick=async()=>{
    const {error}=await db.auth.signOut({scope:"local"});
    if(error)alert("로그아웃을 완료하지 못했어요. 다시 시도해 주세요.");
  };
  document.querySelector(".brand").after(button);
}

async function importFile(file) {
  if (!file || file.size>16000000)throw Error("올바른 장부 백업 파일을 선택해 주세요.");
  const backup=JSON.parse(await file.text());
  if(backup.format!=="chagok-ledger-v1")throw Error("중빵귀 가계부 백업 파일을 선택해 주세요.");
  const ledger=validateLedger(backup.ledger);
  if (revision || snapshot.items.length)throw Error("비어 있는 새 장부에서만 기존 기록을 가져올 수 있어요.");
  await save(ledger);
}
window.ledgerCloud={init,api,importFile};
