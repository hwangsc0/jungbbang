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
  if(!userId){
    if(path!=="/api/state")throw Error("수정하려면 로그인해 주세요.");
    const {data:summary,error}=await db.from("chagok_monthly_public").select("items,history").single();
    if(error)throw error;
    return {...summary,payments:[]};
  }
  if(path==="/api/state")return load();
  const draft=structuredClone(snapshot);
  const now=new Date();
  const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
  const result=changeLedger(draft,path,data,today);
  await save(draft);
  return result;
}

function signIn(intent = {}) {
  if(document.querySelector("#loginDialog"))return;
  const dialog=document.createElement("dialog");
  dialog.id="loginDialog";
  dialog.setAttribute("aria-labelledby","loginTitle");
  dialog.innerHTML='<form class="form"><h2 id="loginTitle">가계부 편집 로그인</h2><label>이메일<input type="email" name="email" autocomplete="username" required></label><label>비밀번호<input type="password" name="password" autocomplete="current-password" required></label><p class="msg" role="alert"></p><div class="formfoot"><button type="button" class="btn">취소</button><button type="submit" class="btn primary">로그인</button></div></form>';
  document.body.append(dialog);
  dialog.addEventListener("close",()=>dialog.remove(),{once:true});
  dialog.querySelector('[type="button"]').onclick=()=>dialog.close();
  dialog.querySelector("form").onsubmit=async event=>{
    event.preventDefault();
    const form=event.currentTarget, button=form.querySelector('[type="submit"]');
    if(button.disabled)return;
    button.disabled=true;
    try {
      const values=new FormData(form);
      sessionStorage.setItem("ledger-edit-intent",JSON.stringify(intent));
      const {error}=await db.auth.signInWithPassword({email:values.get("email"),password:values.get("password")});
      if(error)throw error;
    } catch {
      sessionStorage.removeItem("ledger-edit-intent");
      form.querySelector(".msg").textContent="로그인하지 못했어요. 이메일과 비밀번호를 확인해 주세요.";
    } finally {button.disabled=false;}
  };
  dialog.showModal();
}

async function init() {
  const {data,error}=await db.auth.getSession();
  if(error)throw error;
  userId=data.session?.user.id;
  document.querySelector(".local").textContent=userId?"개인 클라우드 장부":"공개 조회";
  db.auth.onAuthStateChange((_,session)=>{if(session?.user.id!==userId)location.reload();});
  const button=document.createElement("button");
  button.className="btn";
  button.textContent=userId?"로그아웃":"편집 로그인";
  button.onclick=userId ? async()=>{
    const {error}=await db.auth.signOut({scope:"local"});
    if(error)alert("로그아웃을 완료하지 못했어요. 다시 시도해 주세요.");
  } : ()=>signIn();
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
window.ledgerCloud={init,api,importFile,signIn,get readOnly(){return !userId;}};
