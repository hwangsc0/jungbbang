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
const colors = {"대출":"#ff5452","보험":"#07a740","생활비":"#ff9d00","교육":"#178aff","관리비":"#6677c0","저축":"#3fb7dd","기타":"#888888"};
const paths = {
 overview:'<path d="M10.6005 8.96597C10.6005 9.86804 9.86927 10.5993 8.9672 10.5993H5.23387C4.33181 10.5993 3.60054 9.86804 3.60054 8.96597V5.23264C3.60054 4.33057 4.33181 3.5993 5.23387 3.5993H8.9672C9.86927 3.5993 10.6005 4.33057 10.6005 5.23264V8.96597Z"/><path d="M10.6003 18.766C10.6003 19.668 9.86907 20.3993 8.96701 20.3993H5.23368C4.33161 20.3993 3.60034 19.668 3.60034 18.766V15.0326C3.60034 14.1306 4.33161 13.3993 5.23368 13.3993H8.96701C9.86907 13.3993 10.6003 14.1306 10.6003 15.0326V18.766Z"/><path d="M20.4003 8.96597C20.4003 9.86804 19.6691 10.5993 18.767 10.5993H15.0337C14.1316 10.5993 13.4003 9.86804 13.4003 8.96597V5.23264C13.4003 4.33057 14.1316 3.5993 15.0337 3.5993H18.767C19.6691 3.5993 20.4003 4.33057 20.4003 5.23264V8.96597Z"/><path d="M20.4003 18.766C20.4003 19.668 19.6691 20.3993 18.767 20.3993H15.0337C14.1316 20.3993 13.4003 19.668 13.4003 18.766V15.0326C13.4003 14.1306 14.1316 13.3993 15.0337 13.3993H18.767C19.6691 13.3993 20.4003 14.1306 20.4003 15.0326V18.766Z"/>',
 entry:'<path fill-rule="evenodd" clip-rule="evenodd" d="M14.8525 4.17614C15.536 3.49272 16.6447 3.49272 17.3281 4.17614L20.124 6.97204C20.8074 7.65546 20.8074 8.76423 20.124 9.44762L9.33496 20.2367C9.00678 20.5648 8.56078 20.7494 8.09668 20.7494H5.30078C4.33433 20.7494 3.55085 19.9658 3.55078 18.9994V16.2035C3.55078 15.7394 3.73533 15.2934 4.06348 14.9652L14.8525 4.17614ZM5.12402 16.0267C5.07731 16.0736 5.05078 16.1373 5.05078 16.2035V18.9994C5.05085 19.1374 5.16275 19.2494 5.30078 19.2494H8.09668C8.16285 19.2494 8.22658 19.2229 8.27344 19.1761L15.1123 12.3363L11.9629 9.1859L5.12402 16.0267ZM16.2666 5.23668C16.1689 5.13934 16.0106 5.13915 15.9131 5.23668L13.0234 8.12536L16.1738 11.2748L19.0635 8.38708C19.161 8.28956 19.1608 8.13122 19.0635 8.03356L16.2666 5.23668Z"/>',
 matrix:'<path fill-rule="evenodd" clip-rule="evenodd" d="M16.5 2.70117C16.9142 2.70117 17.25 3.03696 17.25 3.45117V5.17383H19.1133C20.0243 5.17408 20.7627 5.9131 20.7627 6.82422V19.5293C20.7624 20.4402 20.0242 21.1785 19.1133 21.1787H4.9082C3.99709 21.1787 3.25807 20.4404 3.25781 19.5293V6.82422C3.25781 5.91295 3.99693 5.17383 4.9082 5.17383H6.75V3.45117C6.75 3.03696 7.08579 2.70117 7.5 2.70117C7.91421 2.70117 8.25 3.03696 8.25 3.45117V5.17383H15.75V3.45117C15.75 3.03696 16.0858 2.70117 16.5 2.70117ZM4.75781 19.5293C4.75806 19.6119 4.82552 19.6787 4.9082 19.6787H19.1133C19.1958 19.6785 19.2624 19.6118 19.2627 19.5293V11.25H4.75781V19.5293ZM4.9082 6.67383C4.82536 6.67383 4.75781 6.74138 4.75781 6.82422V9.75H19.2627V6.82422C19.2627 6.74153 19.1959 6.67408 19.1133 6.67383H4.9082Z"/>',
 import:'<path d="M18 19.5C18.4143 19.5 18.75 19.8358 18.75 20.25C18.75 20.6642 18.4143 21 18 21H6.00004C5.58586 21 5.25004 20.6642 5.25004 20.25C5.25004 19.8358 5.58586 19.5 6.00004 19.5H18Z"/><path d="M12 4.5C12.4143 4.5 12.75 4.83579 12.75 5.25V15.5967L17.5059 11.4355C17.8176 11.1628 18.2917 11.1943 18.5645 11.5059C18.8372 11.8175 18.8058 12.2917 18.4942 12.5645L12.4942 17.8145C12.4809 17.8261 12.4651 17.8342 12.4512 17.8447C12.4343 17.8576 12.4175 17.8704 12.3995 17.8818C12.3769 17.8961 12.3537 17.9083 12.3301 17.9199C12.3129 17.9284 12.2963 17.9381 12.2784 17.9453C12.2471 17.9578 12.215 17.9665 12.1827 17.9746C12.168 17.9783 12.1536 17.9826 12.1387 17.9854C12.1322 17.9866 12.1257 17.9882 12.1192 17.9893C12.0803 17.9955 12.0406 18 12 18C11.9594 18 11.9198 17.9955 11.8809 17.9893C11.874 17.9882 11.8672 17.9866 11.8604 17.9854C11.8444 17.9823 11.8291 17.9776 11.8135 17.9736C11.7831 17.9658 11.7531 17.957 11.7237 17.9453C11.7038 17.9374 11.6851 17.9275 11.6661 17.918C11.6436 17.9067 11.6212 17.8955 11.5996 17.8818C11.5816 17.8704 11.5648 17.8576 11.5479 17.8447C11.5343 17.8344 11.519 17.8259 11.5059 17.8145L5.5059 12.5645C5.19435 12.2917 5.16291 11.8175 5.43559 11.5059C5.70835 11.1943 6.1825 11.1629 6.49418 11.4355L11.25 15.5967V5.25C11.25 4.83581 11.5859 4.50004 12 4.5Z"/>',
 left:'<path d="M14.6316 3.95344C14.9338 3.67014 15.4079 3.68543 15.6912 3.98762C15.9745 4.2898 15.9592 4.76389 15.657 5.04719L8.23999 12.0003L15.657 18.9534C15.9592 19.2367 15.9745 19.7108 15.6912 20.013C15.4079 20.3152 14.9338 20.3305 14.6316 20.0472L6.63159 12.5472C6.48035 12.4054 6.39429 12.2076 6.39429 12.0003C6.39429 11.793 6.48035 11.5952 6.63159 11.4534L14.6316 3.95344Z"/>',
 right:'<path d="M9.36985 3.95328C9.06767 3.66999 8.59358 3.68528 8.31028 3.98746C8.02698 4.28965 8.04228 4.76374 8.34446 5.04703L15.7615 12.0002L8.34446 18.9533C8.04228 19.2366 8.02698 19.7107 8.31028 20.0129C8.59358 20.315 9.06767 20.3303 9.36985 20.047L17.3699 12.547C17.5211 12.4052 17.6072 12.2075 17.6072 12.0002C17.6072 11.7929 17.5211 11.5951 17.3699 11.4533L9.36985 3.95328Z"/>',
 plus:'<path d="M11.2496 18.6011V12.7505H5.40002C4.98581 12.7505 4.65002 12.4147 4.65002 12.0005C4.65024 11.5865 4.98594 11.2505 5.40002 11.2505H11.2496V5.40088C11.2496 4.9868 11.5856 4.65109 11.9996 4.65088C12.4138 4.65088 12.7496 4.98667 12.7496 5.40088V11.2505H18.6002C19.0142 11.2506 19.35 11.5865 19.3502 12.0005C19.3502 12.4146 19.0143 12.7504 18.6002 12.7505H12.7496V18.6011C12.7495 19.0152 12.4138 19.3511 11.9996 19.3511C11.5857 19.3509 11.2497 19.0151 11.2496 18.6011Z"/>',
 wallet:'<path d="M20.8506 7.14996C21.2647 7.14996 21.6005 7.48586 21.6006 7.89996V17.8502C21.6004 18.8165 20.817 19.6002 19.8506 19.6002H6.30078C5.88668 19.6002 5.55097 19.2642 5.55078 18.8502C5.55091 18.4361 5.88665 18.1002 6.30078 18.1002H19.8506C19.9885 18.1002 20.1004 17.9881 20.1006 17.8502V7.89996C20.1007 7.48599 20.4366 7.15017 20.8506 7.14996Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M13.8438 7.5777C13.9669 7.27026 14.3155 7.12076 14.623 7.24371C14.9305 7.3668 15.0799 7.71546 14.957 8.02301L14.6055 8.90094H14.9004C15.2317 8.90094 15.5 9.16922 15.5 9.50055C15.4998 9.83172 15.2316 10.1002 14.9004 10.1002H14.126L12.957 13.023C12.8658 13.2506 12.6456 13.4 12.4004 13.4C12.1552 13.4 11.935 13.2506 11.8438 13.023L10.6748 10.1002H10.126L8.95703 13.023C8.86582 13.2506 8.6456 13.4 8.40039 13.4C8.15518 13.4 7.93496 13.2506 7.84375 13.023L6.6748 10.1002H5.90039C5.56916 10.1002 5.30101 9.83172 5.30078 9.50055C5.30083 9.16922 5.56905 8.90094 5.90039 8.90094H6.19531L5.84375 8.02301C5.72091 7.71546 5.87026 7.3668 6.17773 7.24371C6.48528 7.12076 6.83388 7.27026 6.95703 7.5777L7.48633 8.90094H9.31445L9.84375 7.5777L9.88379 7.49567C9.9905 7.31483 10.186 7.20074 10.4004 7.20074C10.6456 7.20074 10.8658 7.35006 10.957 7.5777L11.4863 8.90094H13.3145L13.8438 7.5777ZM8.40039 11.1861L8.83496 10.1002H7.96582L8.40039 11.1861ZM12.4004 11.1861L12.835 10.1002H11.9658L12.4004 11.1861Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M17.0996 3.64996C18.0115 3.65019 18.7508 4.38948 18.751 5.30133V15.0982C18.751 16.0102 18.0116 16.7493 17.0996 16.7496H3.70215C2.7901 16.7495 2.05078 16.0103 2.05078 15.0982V5.30133C2.05097 4.38941 2.79022 3.65008 3.70215 3.64996H17.0996ZM3.70215 5.14996C3.61864 5.15008 3.55097 5.21784 3.55078 5.30133V15.0982C3.55078 15.1819 3.61853 15.2495 3.70215 15.2496H17.0996C17.1831 15.2493 17.251 15.1818 17.251 15.0982V5.30133C17.2508 5.21791 17.183 5.15019 17.0996 5.14996H3.70215Z"/>',
 close:'<path d="M18.5277 5.46553C18.2348 5.17267 17.76 5.17265 17.4672 5.46553L11.9984 10.9343L6.53356 5.47042C6.24067 5.17752 5.76591 5.17752 5.47301 5.47042C5.18034 5.76333 5.18019 6.23814 5.47301 6.53096L10.9379 11.9948L5.46911 17.4636C5.17634 17.7565 5.17629 18.2313 5.46911 18.5241C5.76196 18.817 6.23675 18.8169 6.52965 18.5241L11.9984 13.0554L17.4711 18.529C17.7639 18.8217 18.2387 18.8217 18.5316 18.529C18.8245 18.2362 18.8244 17.7614 18.5316 17.4685L13.059 11.9948L18.5277 6.52608C18.8206 6.23319 18.8206 5.75843 18.5277 5.46553Z"/>',
 edit:'<path fill-rule="evenodd" clip-rule="evenodd" d="M14.8525 4.17614C15.536 3.49272 16.6447 3.49272 17.3281 4.17614L20.124 6.97204C20.8074 7.65546 20.8074 8.76423 20.124 9.44762L9.33496 20.2367C9.00678 20.5648 8.56078 20.7494 8.09668 20.7494H5.30078C4.33433 20.7494 3.55085 19.9658 3.55078 18.9994V16.2035C3.55078 15.7394 3.73533 15.2934 4.06348 14.9652L14.8525 4.17614ZM5.12402 16.0267C5.07731 16.0736 5.05078 16.1373 5.05078 16.2035V18.9994C5.05085 19.1374 5.16275 19.2494 5.30078 19.2494H8.09668C8.16285 19.2494 8.22658 19.2229 8.27344 19.1761L15.1123 12.3363L11.9629 9.1859L5.12402 16.0267ZM16.2666 5.23668C16.1689 5.13934 16.0106 5.13915 15.9131 5.23668L13.0234 8.12536L16.1738 11.2748L19.0635 8.38708C19.161 8.28956 19.1608 8.13122 19.0635 8.03356L16.2666 5.23668Z"/>'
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
const publicView=()=>Boolean(window.ledgerCloud?.readOnly);
function nav(){
 page=location.hash.slice(1); if(!Object.hasOwn(views,page))page="overview";
 if(publicView() && !["overview","matrix"].includes(page))page="overview";
 $("#nav").innerHTML=Object.entries(views).filter(([k])=>!publicView() || ["overview","matrix"].includes(k)).map(([k,v])=>'<a href="#'+k+'" class="navlink '+(page===k?"active":"")+'" '+(page===k?'aria-current="page"':'')+'>'+icon(k)+v+'</a>').join("");
 $("#crumb").textContent=views[page]; document.title=views[page]+" · 중빵귀 가계부";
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
const addButton = () => publicView() ? '<button class="btn primary" data-action="login">납부 입력</button>' : '<a class="btn primary" href="#entry">'+icon("plus")+'납부 입력</a>';
function overview(){
 const rows=state.items.map(item=>({item,...rowData(item.id,month)}));
 const sum=rows.reduce((s,r)=>s+r.total,0), counted=rows.filter(r=>r.has).length;
 const totals={};rows.forEach(r=>{totals[r.item.category]=(totals[r.item.category]||0)+r.total;});
 const cats=Object.entries(totals).sort((a,b)=>b[1]-a[1]);
 const bars=cats.filter(([,v])=>v>0).map(([k,v])=>'<span style="flex:'+v+';background:'+colors[k]+'"></span>').join("");
 const legend=cats.map(([k,v])=>'<div>'+dot(k)+esc(k)+'<b>'+ (sum?Math.round(v/sum*100):0)+'%</b></div>').join("");
 const body=rows.filter(r=>filter==="전체"||r.item.category===filter).map(r=>{
  if(publicView())return '<tr><td>'+tag(r.item.category)+'</td><td>'+label(r.item)+'</td><td class="tagline">'+(r.has?"월 합계":"미기록")+'</td><td class="num"><button class="amountlink" data-month-amount="'+r.item.id+'" title="로그인 후 편집">'+(r.has?money(r.total):'—')+'</button></td></tr>';
  const src=[r.legacy?"월 합계":"",r.pays.length?r.pays.length+"건 납부":""].filter(Boolean).join(" · ");
  return '<tr><td>'+tag(r.item.category)+'</td><td><button class="tablebtn" data-detail="'+r.item.id+'">'+label(r.item)+'</button></td><td class="tagline">'+(src||'<button class="tablebtn" data-detail="'+r.item.id+'">미기록</button>')+'</td><td class="num"><button class="amountlink" data-month-amount="'+r.item.id+'">'+(r.has?money(r.total):'<span class="dim">—</span>')+'</button></td></tr>';
 }).join("");
 return heading("월간 현황","한 달의 고정지출을 한눈에 살펴보세요.",monthControl()+addButton())+
 '<div class="dashgrid"><section class="card hero"><div class="art" aria-hidden="true"><i></i><i></i><i></i></div><div class="caption">'+icon("wallet")+'월 납부 합계</div><div><div class="monthline">'+monthName(month)+'</div><div class="figure">'+fmt.format(sum)+'<small>원</small></div></div><div class="herofoot"><span>기록한 항목 <b>'+counted+'개</b></span><span>전체 항목 <b>'+rows.length+'개</b></span></div></section><section class="card distribution"><h2>분류별 지출 비중</h2><div class="distbar" aria-hidden="true">'+bars+'</div><div class="legend">'+legend+'</div></section></div>'+
 '<section class="card"><div class="sectionHead"><div><h2>항목별 납부 현황</h2><p>'+(publicView()?"공개용 항목명과 월별 납부 합계를 표시해요.":"항목명으로 내역을 보고, 금액을 눌러 수정하세요.")+'</p></div><a href="#matrix" class="btn">월별 표 보기 '+icon("right")+'</a></div>'+filterRow(filter)+'<div class="scroll"><table class="overviewTable"><thead><tr><th>분류</th><th>항목명</th><th>기록 내역</th><th class="num">납부 금액</th></tr></thead><tbody>'+body+'</tbody></table></div></section>';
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
 return heading("월별 표","월별 금액을 비교하고 납부 내역을 확인하세요.",'<div class="monthnav"><button class="iconbtn" data-action="prev" aria-label="이전 연도">'+icon("left")+'</button><b class="year">'+year+'년</b><button class="iconbtn" data-action="next" aria-label="다음 연도">'+icon("right")+'</button></div>'+addButton())+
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
 if(el.dataset.action==="login")return window.ledgerCloud.signIn({page:"entry"});
 if(el.dataset.action==="backup"){
  const latest=await api("/api/state");
  const blob=new Blob([JSON.stringify({format:"chagok-ledger-v1",ledger:latest})],{type:"application/json"});
  const url=URL.createObjectURL(blob), link=document.createElement("a");
  link.href=url;link.download="중빵귀-가계부-"+today()+".json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  return;
 }
 if(el.dataset.action==="close")return dialog.close();
 if(el.dataset.action==="prev"||el.dataset.action==="next")return shift(el.dataset.action==="prev"?-1:1);
 if(el.dataset.filter){if(page==="matrix")matrixFilter=el.dataset.filter;else filter=el.dataset.filter;return render();}
 if(el.dataset.monthAmount && publicView())return window.ledgerCloud.signIn({page,item:Number(el.dataset.monthAmount),month:el.dataset.month||month});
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
 const current=today().slice(0,7);
 month=months.filter(m=>m<=current).sort().pop()||months.sort().pop()||current;year=Number(month.slice(0,4));
 const pending=window.ledgerCloud && !publicView() && sessionStorage.getItem("ledger-edit-intent");
 if(pending){
  sessionStorage.removeItem("ledger-edit-intent");
  const intent=JSON.parse(pending);
  if(Object.hasOwn(views,intent.page))history.replaceState(null,"","#"+intent.page);
  if(getItem(intent.item) && /^\d{4}-(0[1-9]|1[0-2])$/.test(intent.month)){
   month=intent.month;year=Number(month.slice(0,4));render();detail(intent.item,month,true);return;
  }
 }
 render();}
 catch(err){app.innerHTML='<p class="empty" role="alert">장부를 열지 못했어요. 서버 연결을 확인한 뒤 새로고침해 주세요.</p>';}
}
start();
