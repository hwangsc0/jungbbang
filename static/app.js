"use strict";
const $ = (s, root = document) => root.querySelector(s);
const app = $("#app"), dialog = $("#dialog"), modal = $("#dialogBody");
const fmt = new Intl.NumberFormat("ko-KR");
const money = n => fmt.format(n) + "원";
const esc = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const label = item => esc(item.name.replace(/\d{8,}/g, n => "•••• " + n.slice(-4)));
const pad = n => String(n).padStart(2,"0");
const dateString = d => d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const today = () => dateString(new Date());
const monthName = m => Number(m.slice(0,4))+"년 "+Number(m.slice(5))+"월";
const colors = {"대출":"#437c5f","보험":"#87a487","생활비":"#d3ac6d","교육":"#86a9b1","관리비":"#b3a0b9","저축":"#aeaf76","기타":"#89939a"};
const paths = {
 overview:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 entry:'<path d="M12 5H5v14h14v-7M11 13l1-4 7-7 3 3-7 7z"/>',
 matrix:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10m6-10v10"/>',
 import:'<path d="M12 3v11m-4-4 4 4 4-4M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
 left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',plus:'<path d="M12 5v14M5 12h14"/>',
 wallet:'<path d="M3 7a2 2 0 0 1 2-2h13v3M3 7v11a2 2 0 0 0 2 2h15V8H5a2 2 0 0 1-2-1z"/><path d="M20 12h-5v4h5"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>', edit:'<path d="m4 16 1 4 4-1L20 8l-5-5z"/>'
};
const icon = k => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+paths[k]+'</svg>';
const views = {overview:"월간 현황",entry:"연속 입력",matrix:"월별 표",import:"가져온 기록"};
let state, page, month, year, filter = "전체", matrixFilter="전체", reviewMonth, dayDraft = today();
let toastTimer, currentDetail, entryKey = crypto.randomUUID();
const getItem = id => state.items.find(i => i.id === id);
function notice(msg){ $("#toast").textContent=msg; clearTimeout(toastTimer); toastTimer=setTimeout(()=>$("#toast").textContent="",2900); }
async function api(url, data){
 if(window.ledgerCloud)return window.ledgerCloud.api(url,data);
 const res=await fetch(url,data===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
 const json=await res.json(); if(!res.ok) throw Error(json.error||"요청을 처리하지 못했어요."); return json;
}
const refresh = async () => {state=await api("/api/state");};
function rowData(id,m){
 const legacy=state.history.find(x=>x.item===id && x.month===m && x.status==="confirmed");
 const pays=state.payments.filter(x=>x.item===id && x.day.startsWith(m));
 return {legacy,pays,has:Boolean(legacy || pays.length),total:(legacy?.amount||0)+pays.reduce((s,x)=>s+x.amount,0)};
}
function nav(){
 page=location.hash.slice(1); if(!Object.hasOwn(views,page))page="overview";
 $("#nav").innerHTML=Object.entries(views).map(([k,v])=>'<a href="#'+k+'" class="navlink '+(page===k?"active":"")+'" '+(page===k?'aria-current="page"':'')+'>'+icon(k)+v+'</a>').join("");
 $("#crumb").textContent=views[page]; document.title=views[page]+" · 차곡 가계부";
}
function heading(title, sub, actions=""){
 return '<header class="heading"><div><h1>'+title+'</h1><p>'+sub+'</p></div><div class="toolbar">'+actions+'</div></header>';
}
function monthControl(){
 return '<div class="monthnav"><button class="iconbtn" data-action="prev" aria-label="이전 달">'+icon("left")+'</button><input type="month" id="month" aria-label="조회 월" value="'+month+'"><button class="iconbtn" data-action="next" aria-label="다음 달">'+icon("right")+'</button></div>';
}
function filterRow(selected){
 return '<div class="filters">'+["전체",...new Set(state.items.map(i=>i.category))].map(c=>'<button class="chip '+(selected===c?"on":"")+'" data-filter="'+esc(c)+'" aria-pressed="'+(selected===c)+'">'+esc(c)+'</button>').join("")+'</div>';
}
const dot = cat => '<i class="dot" style="background:'+ (colors[cat]||colors["기타"])+'"></i>';
const tag = cat => '<span class="tag">'+dot(cat)+esc(cat)+'</span>';
const addButton = '<a class="btn primary" href="#entry">'+icon("plus")+'납부 입력</a>';
function overview(){
 const rows=state.items.map(item=>({item,...rowData(item.id,month)}));
 const sum=rows.reduce((s,r)=>s+r.total,0), counted=rows.filter(r=>r.has).length;
 const totals={};rows.forEach(r=>{totals[r.item.category]=(totals[r.item.category]||0)+r.total;});
 const cats=Object.entries(totals).sort((a,b)=>b[1]-a[1]);
 const bars=cats.filter(([,v])=>v>0).map(([k,v])=>'<span style="flex:'+v+';background:'+colors[k]+'"></span>').join("");
 const legend=cats.map(([k,v])=>'<div>'+dot(k)+esc(k)+'<b>'+ (sum?Math.round(v/sum*100):0)+'%</b></div>').join("");
 const body=rows.filter(r=>filter==="전체"||r.item.category===filter).map(r=>{
  const src=[r.legacy?"월 합계":"",r.pays.length?r.pays.length+"건 납부":""].filter(Boolean).join(" · ");
  return '<tr><td>'+tag(r.item.category)+'</td><td><button class="tablebtn" data-detail="'+r.item.id+'">'+label(r.item)+'</button></td><td class="tagline">'+(src||'<button class="tablebtn" data-detail="'+r.item.id+'">미기록</button>')+'</td><td class="num"><button class="amountlink" data-month-amount="'+r.item.id+'">'+(r.has?money(r.total):'<span class="dim">—</span>')+'</button></td></tr>';
 }).join("");
 return heading("월간 현황","한 달의 고정지출을 한눈에 살펴보세요.",monthControl()+addButton)+
 '<div class="dashgrid"><section class="card hero"><div class="art" aria-hidden="true"><i></i><i></i><i></i></div><div class="caption">'+icon("wallet")+'월 납부 합계</div><div><div class="monthline">'+monthName(month)+'</div><div class="figure">'+fmt.format(sum)+'<small>원</small></div></div><div class="herofoot"><span>기록한 항목 <b>'+counted+'개</b></span><span>전체 항목 <b>'+rows.length+'개</b></span></div></section><section class="card distribution"><h2>분류별 지출 비중</h2><div class="distbar" aria-hidden="true">'+bars+'</div><div class="legend">'+legend+'</div></section></div>'+
 '<section class="card"><div class="sectionHead"><div><h2>항목별 납부 현황</h2><p>항목명으로 내역을 보고, 금액을 눌러 수정하세요.</p></div><a href="#matrix" class="btn">월별 표 보기 '+icon("right")+'</a></div>'+filterRow(filter)+'<div class="scroll"><table class="overviewTable"><thead><tr><th>분류</th><th>항목명</th><th>기록 내역</th><th class="num">납부 금액</th></tr></thead><tbody>'+body+'</tbody></table></div></section>';
}
function annualTotalCell(monthly){
 const hasRecords=monthly.some(record=>record.has);
 const total=monthly.reduce((sum,record)=>sum+record.total,0);
 return '<td class="num annualTotal">'+(hasRecords?fmt.format(total):'—')+'</td>';
}
function matrix(){
 const months=Array.from({length:12},(_,j)=>year+"-"+pad(j+1));
 const items=state.items.filter(i=>matrixFilter==="전체"||i.category===matrixFilter);
 const totals=months.map(()=>({total:0,has:false}));
 const rows=items.map(item=>{
  const monthly=months.map(m=>rowData(item.id,m));
  const cells=monthly.map((record,index)=>{
   totals[index].total+=record.total;
   totals[index].has||=record.has;
   const amount=record.has?fmt.format(record.total):'<span class="dim">—</span>';
   return '<td class="num"><button class="amountlink" data-month-amount="'+item.id+'" data-month="'+months[index]+'">'+amount+'</button></td>';
  });
  return '<tr><td>'+label(item)+'</td>'+cells.join("")+annualTotalCell(monthly)+'</tr>';
 }).join("");
 return heading("월별 표","월별 금액을 비교하고 납부 내역을 확인하세요.",'<div class="monthnav"><button class="iconbtn" data-action="prev" aria-label="이전 연도">'+icon("left")+'</button><b class="year">'+year+'년</b><button class="iconbtn" data-action="next" aria-label="다음 연도">'+icon("right")+'</button></div>'+addButton)+
 '<section class="card"><div class="sectionHead"><h2>항목별 월 합계</h2><span class="sub">단위 원 · 빈칸은 미기록</span></div>'+filterRow(matrixFilter)+'<div class="scroll"><table class="sheetTable"><thead><tr><th>항목명</th>'+months.map((_,i)=>'<th class="num">'+(i+1)+'월</th>').join("")+'<th scope="col" class="num annualTotal">연간 합계</th></tr></thead><tbody><tr class="sum"><td>합계</td>'+totals.map(v=>'<td class="num">'+(v.has?fmt.format(v.total):'—')+'</td>').join("")+annualTotalCell(totals)+'</tr>'+rows+'</tbody></table></div></section>';
}
function itemOptions(id){
 return '<option value="">항목 선택</option>'+Object.keys(colors).map(c=>{
 const list=state.items.filter(i=>i.category===c); if(!list.length)return "";
 return '<optgroup label="'+esc(c)+'">'+list.map(i=>'<option value="'+i.id+'" '+(i.id===id?"selected":"")+'>'+label(i)+'</option>').join("")+'</optgroup>';
 }).join("")+'<option value="new">＋ 새 항목 만들기</option>';
}
// Keep fractions exact until the final whole-won check.
function calculateAmount(text){
 const expression=text.trim().replace(/^=/,"").replaceAll("×","*").replaceAll("÷","/").replaceAll("−","-");
 const invalid=()=>{throw Error("숫자, 사칙연산 기호와 괄호를 확인해 주세요.");};
 if(text.length>160)invalid();
 const tokens=expression.match(/(?:[0-9,]+(?:\.[0-9]+)?|\.[0-9]+)|[^\s]/g)||[];
 let index=0;
 function factor(){
  const token=tokens[index++];
  if(token==="+" || token==="-"){
   const [n,d]=factor();
   return [token==="-"?-n:n,d];
  }
  if(token==="("){
   const value=sum();
   if(tokens[index++]!==")")invalid();
   return value;
  }
  if(!token || !/^(?:(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]+)?|\.[0-9]+)$/.test(token))invalid();
  const [whole,decimal=""]=token.replaceAll(",","").split(".");
  return [BigInt(whole+decimal),10n**BigInt(decimal.length)];
 }
 function product(){
  let [n,d]=factor();
  while(tokens[index]==="*" || tokens[index]==="/"){
   const operator=tokens[index++];
   const [a,b]=factor();
   if(operator==="/"){
    if(a===0n)throw Error("0으로 나눌 수 없어요.");
    n*=b;d*=a;
   }else{n*=a;d*=b;}
  }
  return [n,d];
 }
 function sum(){
  let [n,d]=product();
  while(tokens[index]==="+" || tokens[index]==="-"){
   const operator=tokens[index++];
   const [a,b]=product();
   n=n*b+(operator==="+"?a:-a)*d;
   d*=b;
  }
  return [n,d];
 }
 const [n,d]=sum();
 if(index!==tokens.length)invalid();
 if(n%d!==0n)throw Error("계산 결과가 원 단위 정수가 되도록 입력해 주세요.");
 const amount=n/d;
 if(amount<0n || amount>99999999999n)throw Error("금액은 0원부터 99,999,999,999원까지 입력해 주세요.");
 return Number(amount);
}
function amountField(caption,value){
 return '<label>'+caption+' (원)<input name="amount" type="text" inputmode="text" required maxlength="160" autocomplete="off" spellcheck="false" placeholder="예: 12,000 + 3,500" value="'+esc(value)+'"><small class="help" data-calculation aria-live="polite"></small></label>';
}
function showCalculation(field,commit){
 const preview=field.parentElement.querySelector("[data-calculation]");
 preview.textContent="";
 field.setCustomValidity("");
 if(!field.value.trim())return;
 try{
  const result=calculateAmount(field.value);
  if(commit)field.value=String(result);
  else if(!/^[0-9,]+$/.test(field.value.trim()))preview.textContent="= "+money(result);
 }catch(error){
  field.setCustomValidity(error.message);
  preview.textContent=error.message;
 }
}
document.addEventListener("input",e=>{if(e.target.name==="amount")showCalculation(e.target,false);});
document.addEventListener("focusout",e=>{if(e.target.name==="amount")showCalculation(e.target,true);});
function paymentForm(p={}){
 return '<form class="form" data-form="payment" data-id="'+esc(p.id||"")+'"><label>납부일<input required type="date" name="day" max="'+today()+'" value="'+esc(p.day||dayDraft)+'"></label><label>납부 항목<select name="item" required>'+itemOptions(p.item)+'</select></label><div class="newitem" hidden><label>분류<select name="category">'+Object.keys(colors).map(c=>'<option>'+c+'</option>').join("")+'</select></label><label>새 항목명<input name="name" maxlength="120"></label></div>'+amountField("납부 금액",p.amount??"")+'<label>메모 (선택)<input name="memo" maxlength="240" placeholder="남겨둘 내용" value="'+esc(p.memo||"")+'"></label><p class="msg" role="alert"></p><div class="formfoot">'+(p.id?'<button type="button" class="btn warn" data-remove="'+p.id+'">삭제</button>':'')+'<button class="btn primary" type="submit">'+(p.id?"수정 저장":"저장하고 계속 입력")+'</button></div></form>';
}
function amountButton(key,amount){
 return '<button class="amountlink" data-amount-edit="'+esc(key)+'" aria-label="'+money(amount)+' 수정">'+money(amount)+'</button>';
}
function payRow(p){
 const i=getItem(p.item);
 return '<div class="entryrow"><div><button class="tablebtn" data-edit="'+p.id+'" title="납부 기록 수정"><b>'+label(i)+'</b></button><small>'+p.day+' · '+esc(i.category)+(p.memo?' · '+esc(p.memo):'')+'</small></div>'+amountButton(p.id,p.amount)+'</div>';
}
function entry(){
 const recent=state.payments.slice().reverse();
 return heading("연속 입력","통장이나 카드 내역을 보면서 납부한 순서대로 입력하세요.")+
 '<div class="entrygrid"><section class="card panel"><h2>납부 추가</h2>'+paymentForm()+'</section><section class="card"><div class="sectionHead"><div><h2>최근 입력 내역</h2><p>최근 저장한 순서로 표시해요.</p></div><span class="pill">'+recent.length+'건</span></div><div class="entrylist">'+(recent.slice(0,30).map(p=>payRow(p)).join("")||'<p class="empty">첫 납부를 저장하면 여기에 표시돼요.</p>')+'</div></section></div>';
}
let reviewFilter="pending";
function imports(){
 const imported=state.history.filter(r=>!r.basis_month && !r.manual);
 const confirmed=imported.filter(r=>r.status==="confirmed").length;
 const pool=imported.filter(r=>r.status===reviewFilter);
 const months=[...new Set(pool.map(x=>x.month))].sort((a,b)=>reviewFilter==="confirmed"?b.localeCompare(a):a.localeCompare(b));
 if(!months.includes(reviewMonth))reviewMonth=months[0];
 const options=months.map(m=>'<option value="'+m+'" '+(m===reviewMonth?"selected":"")+'>'+monthName(m)+'</option>').join("");
 const rows=pool.filter(r=>r.month===reviewMonth).map(r=>{
  const i=getItem(r.item);
  let acts="";
  if(r.status==="pending")acts='<button class="btn" data-review="confirmed" '+(r.month>today().slice(0,7)?"disabled title=\"미래 월은 아직 반영할 수 없어요.\"":"")+'>납부 확인</button><button class="btn" data-review="skipped">제외</button>';
  if(r.status!=="pending")acts='<button class="btn" data-review="pending">확인 대기로</button>';
  return '<div class="entryrow" data-id="'+r.item+'" data-month="'+r.month+'" data-status="'+r.status+'"><div><b>'+label(i)+'</b><small>'+esc(i.category)+' · '+r.month+'</small></div><strong>'+money(r.amount)+'</strong><span class="reviewbar">'+acts+'</span></div>';
 }).join("");
 const tabs=[["pending","확인 대기"],["confirmed","반영 완료"],["skipped","제외"]].map(([k,v])=>'<button class="chip '+(reviewFilter===k?'on':'')+'" data-status-filter="'+k+'">'+v+' '+imported.filter(r=>r.status===k).length+'</button>').join("");
 const backupTools='<button class="btn" data-action="backup">장부 백업</button>'+
  (window.ledgerCloud && !state.items.length?'<label class="btn">기존 장부 가져오기<input type="file" id="restoreLedger" accept=".json" hidden></label>':'');
 return heading("가져온 기록","고정지출(2025~) 탭에서 가져온 월별 기록을 확인하세요.",backupTools)+
 '<section class="card"><div class="sectionHead"><div><h2>기존 시트 월 합계</h2><p>'+confirmed+'개 월별 금액이 반영됐어요. 확인 대기 금액은 실제 납부한 경우에만 반영하세요.</p></div>'+(months.length?'<select id="reviewMonth" aria-label="가져온 기록 조회 월" class="monthreview">'+options+'</select>':'')+'</div><div class="filters">'+tabs+'</div><div class="entrylist">'+(rows||'<p class="empty">해당하는 기록이 없어요.</p>')+'</div></section>';
}
function render(){nav();app.innerHTML=({overview,entry,matrix,import:imports})[page]();}
function openModal(html){
 modal.innerHTML=html;
 dialog.setAttribute("aria-labelledby","modalTitle");
 if(!dialog.open)dialog.showModal();
}
const closeButton='<button class="iconbtn" data-action="close" aria-label="닫기">'+icon("close")+'</button>';
function monthlyLabel(record){if(record.manual)return "직접 입력한 월 합계";return record.basis_month?"고정비 월 합계":"기존 시트 월 합계";}
function detail(id,m,direct=false){
 currentDetail={id,m};const i=getItem(id), r=rowData(id,m);
 if(!r.has && m<=today().slice(0,7))return editAmount("new");
 if(direct && Number(Boolean(r.legacy))+r.pays.length===1){
  return editAmount(r.legacy?"history":r.pays[0].id);
 }
 const legacy=r.legacy?'<div class="entryrow"><div><b>'+monthlyLabel(r.legacy)+'</b><small>'+monthName(m)+(r.legacy.basis_month?' · '+monthName(r.legacy.basis_month)+' 금액 기준':'')+' · 납부일 미상</small></div>'+amountButton('history',r.legacy.amount)+'</div>':"";
 openModal('<div class="sectionHead"><div><p>'+monthName(m)+' · '+esc(i.category)+'</p><h2 id="modalTitle">'+label(i)+'</h2></div>'+closeButton+'</div><div class="row"><span>납부 합계</span><strong>'+(r.has?money(r.total):'미기록')+'</strong></div><div class="entrylist">'+(!r.has?'<p class="help">해당 월이 되면 실제 납부액을 입력할 수 있어요.</p>':'')+legacy+r.pays.slice().sort((a,b)=>b.day.localeCompare(a.day)).map(p=>payRow(p)).join("")+'</div>');
}
function editAmount(key){
 const {id,m}=currentDetail;
 const creating=key==="new";
 const history=key==="history";
 const existing=state.history.find(r=>r.item===id && r.month===m);
 const record=creating || history ? existing : state.payments.find(p=>p.id===key);
 if(!creating && !record)return;
 const caption=creating?"월 납부 금액":history?monthlyLabel(record):"납부 금액";
 const hint=creating && existing ? '<p class="help">'+(existing.status==="pending"?"확인 대기":"제외")+' 기록이 있어요. 저장하면 입력한 금액이 이 달의 납부 합계에 반영돼요.</p>' : "";
 const cancel=creating || !dialog.open?"close":"cancel-amount";
 openModal('<div class="sectionHead"><div><p>'+label(getItem(id))+' · '+(creating||history?monthName(m):esc(record.day))+'</p><h2 id="modalTitle">'+(creating?"금액 입력":"금액 수정")+'</h2></div>'+closeButton+'</div>'+
  '<form class="form" data-form="amount" data-return="'+cancel+'" data-key="'+esc(key)+'" data-item="'+id+'" data-month="'+m+'" data-status="'+esc(record?.status)+'" data-previous="'+(record?.amount??"")+'">'+hint+
  amountField(caption,record?.amount??"")+
  '<p class="msg" role="alert"></p><div class="formfoot"><button class="btn" type="button" data-action="'+cancel+'">취소</button><button class="btn primary" type="submit">저장</button></div></form>');
 const field=$('input[name="amount"]',modal);
 field.focus();field.select();
}
async function saveAmount(form){
 const button=$('button[type="submit"]',form);
 if(button.disabled)return;
 button.disabled=true;
 const {key,item,month:m,previous}=form.dataset;
 try{
  const values={item:Number(item),month:m,amount:calculateAmount(form.elements.amount.value)};
  if(key==="new"){
   const existing=form.dataset.status ? {status:form.dataset.status,amount:Number(previous)} : null;
   await api("/api/month-entry",{...values,existing});
  }else{
   await api("/api/amount",{...values,kind:key==="history"?"history":"payment",id:key,previous:Number(previous)});
  }
  await refresh();
  const left=$(".sheetTable")?.parentElement.scrollLeft;
  render();
  if(left && $(".sheetTable"))$(".sheetTable").parentElement.scrollLeft=left;
  if(dialog.open && form.isConnected){
   if(form.dataset.return==="close")dialog.close();
   else detail(Number(item),m);
  }
  notice(key==="new"?"금액을 저장했어요.":"금액을 수정했어요.");
 }catch(err){$(".msg",form).textContent=err.message;button.disabled=false;}
}
function editPayment(id){
 const p=state.payments.find(x=>x.id===id);
 openModal('<div class="sectionHead"><h2 id="modalTitle">납부 기록 수정</h2>'+closeButton+'</div>'+paymentForm(p));
}
function shift(dir){
 if(page==="matrix"){year+=dir;}else{const d=new Date(month+"-01T12:00:00");d.setMonth(d.getMonth()+dir);month=dateString(d).slice(0,7);year=Number(month.slice(0,4));}
 render();
}
async function handleClick(e){
 const el=e.target.closest("button");if(!el)return;
 if(el.dataset.action==="backup"){
  const latest=await api("/api/state");
  const blob=new Blob([JSON.stringify({format:"chagok-ledger-v1",ledger:latest})],{type:"application/json"});
  const url=URL.createObjectURL(blob), link=document.createElement("a");
  link.href=url;link.download="chagok-ledger-"+today()+".json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  return;
 }
 if(el.dataset.action==="close")return dialog.close();
 if(el.dataset.action==="prev"||el.dataset.action==="next")return shift(el.dataset.action==="prev"?-1:1);
 if(el.dataset.filter){if(page==="matrix")matrixFilter=el.dataset.filter;else filter=el.dataset.filter;return render();}
 if(el.dataset.monthAmount)return detail(Number(el.dataset.monthAmount),el.dataset.month||month,true);
 if(el.dataset.detail)return detail(Number(el.dataset.detail),el.dataset.month||month);
 if(el.dataset.amountEdit){
  if(!dialog.open){
   const payment=state.payments.find(p=>p.id===el.dataset.amountEdit);
   if(!payment)return;
   currentDetail={id:payment.item,m:payment.day.slice(0,7)};
  }
  return editAmount(el.dataset.amountEdit);
 }
 if(el.dataset.action==="cancel-amount")return detail(currentDetail.id,currentDetail.m);
 if(el.dataset.edit){if(!dialog.open)currentDetail=null;return editPayment(el.dataset.edit);}
 if(el.dataset.statusFilter){reviewFilter=el.dataset.statusFilter;return render();}
 if(el.dataset.review){
  const row=el.closest(".entryrow");el.disabled=true;
  try{await api("/api/review",{item:Number(row.dataset.id),month:row.dataset.month,previous:row.dataset.status,status:el.dataset.review});await refresh();render();notice("기록 상태를 변경했어요.");}catch(err){el.disabled=false;notice(err.message);}
 }
 if(el.dataset.remove){
  if(!confirm("이 납부 기록을 삭제할까요? 월 합계에도 반영됩니다."))return;
  el.disabled=true;
  try{await api("/api/delete",{id:el.dataset.remove});await refresh();dialog.close();render();if(currentDetail)detail(currentDetail.id,currentDetail.m);notice("납부 기록을 삭제했어요.");}catch(err){el.disabled=false;notice(err.message);}
 }
}
document.addEventListener("click",handleClick);
document.addEventListener("change",async e=>{
 const el=e.target;
 if(el.id==="restoreLedger" && el.files[0]){
  el.disabled=true;
  try{await window.ledgerCloud.importFile(el.files[0]);await refresh();render();notice("기존 장부를 가져왔어요.");}
  catch(err){notice(err.message);el.disabled=false;el.value="";}
  return;
 }
 if(el.id==="month"&&el.value){month=el.value;year=Number(month.slice(0,4));render();}
 if(el.id==="reviewMonth"){reviewMonth=el.value;render();}
 if(el.name==="item"){const form=el.form;$(".newitem",form).hidden=el.value!=="new";form.elements.name.required=el.value==="new";}
 if(el.name==="day"&&!dialog.open && el.value)dayDraft=el.value;
});
document.addEventListener("submit",async e=>{
 const form=e.target;
 if(form.dataset.form==="amount"){e.preventDefault();return saveAmount(form);}
 if(form.dataset.form!=="payment")return;e.preventDefault();
 const data=Object.fromEntries(new FormData(form)), editing=form.dataset.id;
 const button=$('button[type="submit"]',form);if(button.disabled)return;button.disabled=true;
 try{
  const amount=calculateAmount(data.amount);
  let item=Number(data.item);
  if(data.item==="new"){const res=await api("/api/items",{category:data.category,name:data.name});item=res.id;}
  await api(editing?"/api/edit":"/api/payments",{id:editing||entryKey,item,day:data.day,amount,memo:data.memo});
  if(!editing){dayDraft=data.day;month=data.day.slice(0,7);year=Number(month.slice(0,4));}
  await refresh();if(!editing)entryKey=crypto.randomUUID();
  if(dialog.open)dialog.close();render();
  if(editing && currentDetail){detail(currentDetail.id,currentDetail.m);}
  if(!editing && page==="entry")$('select[name="item"]').focus();
  notice(editing?"수정했어요.":"저장했어요. 같은 날짜로 이어서 입력하세요.");
 }catch(err){$(".msg",form).textContent=err.message;button.disabled=false;}
});
dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
window.addEventListener("hashchange",()=>{if(!state)return;currentDetail=null;if(dialog.open)dialog.close();render();window.scrollTo(0,0);});
async function start(){
 try{if(window.ledgerCloud)await window.ledgerCloud.init();
 await refresh();const months=state.history.filter(x=>x.status==="confirmed").map(x=>x.month).concat(state.payments.map(x=>x.day.slice(0,7)));
 month=months.sort().pop()||today().slice(0,7);year=Number(month.slice(0,4));render();}
 catch(err){app.innerHTML='<p class="empty" role="alert">장부를 열지 못했어요. 서버 연결을 확인한 뒤 새로고침해 주세요.</p>';}
}
start();
