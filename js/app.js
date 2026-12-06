/* Baramouda MIS - single-page app. Data lives in the browser (localStorage), seeded from the Access sample data. */
(function(){
"use strict";
const KEY="bmis_db_v1", SKEY="bmis_session_v1";
const $app=document.getElementById("app");
let db, S;

/* ---------- storage ---------- */
function clone(o){return JSON.parse(JSON.stringify(o));}
function load(){
  try{db=JSON.parse(localStorage.getItem(KEY));}catch(e){db=null;}
  if(!db||!db.Vendor) db=clone(window.SEED);
  try{S=JSON.parse(localStorage.getItem(SKEY))||{};}catch(e){S={};}
  if(!S.lang) S.lang="en";
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));}catch(e){}}
function saveS(){try{localStorage.setItem(SKEY,JSON.stringify(S));}catch(e){}}
function resetDemo(){if(!confirm(t("resetQ")))return;db=clone(window.SEED);save();toast(t("resetDone"));render();}

/* ---------- helpers ---------- */
function t(k){return (I18N[S.lang]&&I18N[S.lang][k])||I18N.en[k]||k;}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function today(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function fmtD(s){if(!s)return"–";const d=new Date(s+"T00:00:00");return d.toLocaleDateString(S.lang==="ar"?"ar-EG":"en-GB",{day:"numeric",month:"short",year:"numeric"});}
function n0(v){return v==null||v===""?"–":Number(v).toLocaleString("en-US");}
function pct(v){return v==null||!isFinite(v)?"–":(v*100).toFixed(1)+"%";}
function nextId(tbl,key,prefix,w){let m=0;db[tbl].forEach(r=>{const x=parseInt(String(r[key]).replace(prefix,""),10);if(x>m)m=x;});return prefix+String(m+1).padStart(w,"0");}
const byId=(tbl,key,id)=>db[tbl].find(r=>r[key]===id);
const V=id=>byId("Vendor","VendorID",id)||{}, E=id=>byId("Employee","EmployeeID",id)||{}, WT=id=>byId("WasteType","WasteTypeID",id)||{};
const B=id=>byId("ProcessingBatch","BatchID",id)||{};
const linesOf=cid=>db.CollectionWaste.filter(l=>l.CollectionID_FK===cid);
function wtName(id){return S.lang==="ar"&&WT_AR[id]?WT_AR[id]:WT(id).WasteTypeName;}
function sum(a,f){return a.reduce((s,x)=>s+(Number(f(x))||0),0);}
function initials(n){return String(n).split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase();}
function chip(st){const cls={"Requested":"requested","Scheduled":"scheduled","Delivered":"delivered","Rejected - Request":"rejected","Rejected - On Site":"rejected","Pending":"pending","Accepted":"accepted","Partially Accepted":"partial","Rejected":"rejected","Completed":"completed","In Progress":"inprogress","Issue":"issue","Planned":"planned","Dispatched":"dispatched","In Storage":"instorage"}[st]||"";return `<span class="chip s-${cls}">${esc(t(st))}</span>`;}
function toast(m){document.querySelectorAll(".toast").forEach(x=>x.remove());const d=document.createElement("div");d.className="toast";d.textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),2200);}
function go(view,params){S.view=view;S.p=params||{};saveS();render();window.scrollTo(0,0);}
window.BM={go:go};

/* ---------- KPI engine (same definitions as the Access queries) ---------- */
function kpis(){
  const C=db.Collection, L=db.CollectionWaste.filter(l=>l.ActualQuantity!=null&&l.AcceptedQuantity!=null);
  const collected=sum(L,l=>l.ActualQuantity), accepted=sum(L,l=>l.AcceptedQuantity);
  const done=db.ProcessingBatch.filter(b=>b.ProcessingStatus==="Completed");
  const out=bid=>sum(db.RecycledProduct.filter(p=>p.BatchID_FK===bid),p=>p.QuantityProduced);
  const days=done.filter(b=>b.EndDate).map(b=>(new Date(b.EndDate)-new Date(b.StartDate))/864e5);
  const procDone=sum(done,b=>b.QuantityProcessed), outDone=sum(done,b=>out(b.BatchID));
  return {
    requests:C.length, delivered:C.filter(c=>c.CollectionStatus==="Delivered").length,
    rejectedReq:C.filter(c=>/^Rejected/.test(c.CollectionStatus)).length,
    open:C.filter(c=>c.CollectionStatus==="Requested").length,
    completion:C.length?C.filter(c=>c.CollectionStatus==="Delivered").length/C.length:null,
    collected, accepted, rejection:collected?1-accepted/collected:null,
    avgDays:days.length?days.reduce((a,b)=>a+b,0)/days.length:null,
    yield:procDone?outDone/procDone:null, produced:sum(db.RecycledProduct,p=>p.QuantityProduced),
    processed:sum(db.ProcessingBatch,b=>b.QuantityProcessed), batchesOpen:db.ProcessingBatch.filter(b=>b.ProcessingStatus!=="Completed").length,
    exceptions:exceptions().length
  };
}
const TARGET={rejection:0.05,completion:0.85,avgDays:15,yield:0.45};
function exceptions(){
  const x=[];
  db.Collection.filter(c=>/^Rejected/.test(c.CollectionStatus)).forEach(c=>x.push({type:"Collection rejected",id:c.CollectionID,src:V(c.VendorID_FK).VendorName,date:c.RequestDate,kg:null,status:c.CollectionStatus,reason:c.RejectionReason}));
  db.CollectionWaste.filter(l=>l.ActualQuantity!=null&&l.AcceptedQuantity!=null&&l.AcceptedQuantity<l.ActualQuantity).forEach(l=>{const c=byId("Collection","CollectionID",l.CollectionID_FK)||{};x.push({type:"Intake shortfall",id:l.CollectionWasteID,src:V(c.VendorID_FK).VendorName+" – "+WT(l.WasteTypeID_FK).WasteTypeName,date:c.CollectionDate,kg:l.ActualQuantity-l.AcceptedQuantity,status:l.IntakeStatus,reason:`Accepted ${l.AcceptedQuantity} of ${l.ActualQuantity} kg`});});
  db.ProcessingBatch.filter(b=>b.ProcessingIssue).forEach(b=>x.push({type:"Processing issue",id:b.BatchID,src:"Batch "+b.BatchID,date:b.StartDate,kg:b.QuantityProcessed,status:b.ProcessingStatus,reason:b.ProcessingIssue}));
  return x.sort((a,b)=>a.type.localeCompare(b.type)||String(a.date).localeCompare(String(b.date)));
}

/* ---------- shell ---------- */
const LOGO=`<svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29c0-9 4-15 12-20-1 9-5 16-12 20z" fill="#1D6046"/><path d="M16 29C16 21 12 15 4 11c1 9 5 15 12 18z" fill="#4F8C6B"/><circle cx="16" cy="8" r="4" fill="#D88A2A"/></svg>`;
function topbar(){
  const u=S.role?(S.role==="vendor"?V(S.uid).VendorName:E(S.uid).EmployeeName):"";
  const r=S.role?t({manager:"roleManager",vendor:"roleVendor",driver:"roleDriver",worker:"roleWorker"}[S.role]):"";
  return `<header class="topbar"><button class="brand" onclick="BM.home()"><span class="brand-mark">${LOGO}</span><span>${t("app")}<small>${t("appSub")}</small></span></button>
  <div class="spacer"></div>${u?`<div class="who"><b>${esc(u)}</b>${esc(r)}</div>`:""}
  <button class="tb-btn lang-btn" onclick="BM.lang()">${S.lang==="en"?"عربي":"English"}</button>
  ${S.role?`<button class="tb-btn" onclick="BM.logout()">${t("switchUser")}</button>`:""}</header>`;
}
window.BM.home=()=>{if(S.role)go(S.role+"Home");else go("start");};
window.BM.lang=()=>{S.lang=S.lang==="en"?"ar":"en";saveS();render();};
window.BM.logout=()=>{S.role=null;S.uid=null;go("start");};
window.BM.reset=resetDemo;

function render(){
  document.documentElement.lang=S.lang; document.documentElement.dir=S.lang==="ar"?"rtl":"ltr";
  document.title=t("app");
  const v=S.view||"start";
  if(S.role&&!v.startsWith(S.role)&&v!=="start"&&!v.startsWith("pick")) S.view=S.role+"Home";
  const fn=VIEWS[S.view||"start"]||VIEWS.start;
  $app.innerHTML=topbar()+fn(S.p||{});
  if(AFTER[S.view]) AFTER[S.view](S.p||{});
}
const VIEWS={}, AFTER={};

/* ---------- start / login ---------- */
VIEWS.start=()=>`<div class="wrap">
 <section class="hero"><span class="tag">${t("heroTag")}</span><h1>${t("heroTitle")}</h1><p>${t("heroText")}</p>
 <svg class="deco" width="260" height="260" viewBox="0 0 32 32"><path d="M16 29c0-9 4-15 12-20-1 9-5 16-12 20z" fill="#fff"/><path d="M16 29C16 21 12 15 4 11c1 9 5 15 12 18z" fill="#fff"/></svg></section>
 <h2>${t("whoAreYou")}</h2>
 <div class="roles">
  ${[["manager","📊","roleManager","roleManagerD"],["vendor","🧑‍🌾","roleVendor","roleVendorD"],["driver","🚛","roleDriver","roleDriverD"],["worker","🏭","roleWorker","roleWorkerD"]]
   .map(([r,ic,a,b])=>`<button class="role-card" onclick="BM.go('pick',{role:'${r}'})"><span class="ic">${ic}</span><b>${t(a)}</b><span>${t(b)}</span></button>`).join("")}
 </div>
 <div class="flow">${["flow1","flow2","flow3","flow4","flow5","flow6"].map((k,i)=>`<span class="st">${i+1}. ${t(k)}</span>${i<5?"→":""}`).join("")}</div>
 <p class="foot-note">MOIS2101 · Team 6 · Demo data matches the MS Access database (Baramouda_MIS.accdb). Vendor and staff names are sample data. · <a href="#" onclick="BM.reset();return false;">${t("resetDemo")}</a></p>
</div>`;
VIEWS.pick=p=>{
  const r=p.role; let list, title;
  if(r==="vendor"){title=t("pickVendor");list=db.Vendor.map(v=>({id:v.VendorID,n:v.VendorName,s:v.Location}));}
  else{const roles={driver:["Collection Employee / Driver"],worker:["Receiving Employee","Processing Employee"],manager:["Operations Manager","Collection Coordinator"]}[r];
    title=t(r==="driver"?"pickDriver":r==="worker"?"pickWorker":"pickManager");
    list=db.Employee.filter(e=>roles.includes(e.Role)).map(e=>({id:e.EmployeeID,n:e.EmployeeName,s:e.Role}));}
  return `<div class="narrow"><button class="back" onclick="BM.go('start')">${t("back")}</button><h1>${title}</h1>
  <div class="pick-list">${list.map(x=>`<button class="pick" onclick="BM.login('${r}','${x.id}')"><span class="avatar">${initials(x.n)}</span><span>${esc(x.n)}<small>${esc(x.s)}</small></span></button>`).join("")}</div></div>`;
};
window.BM.login=(r,id)=>{S.role=r;S.uid=id;go(r+"Home");};

/* =================================================================== VENDOR */
VIEWS.vendorHome=()=>{const mine=db.Collection.filter(c=>c.VendorID_FK===S.uid);const open=mine.filter(c=>c.CollectionStatus==="Requested"||c.CollectionStatus==="Scheduled").length;
 return `<div class="narrow"><h1>${t("hello")} 👋</h1><p class="sub">${esc(V(S.uid).VendorName)} · ${esc(V(S.uid).Location)}</p>
 <div class="tiles">
  <button class="tile primary" onclick="BM.go('vendorRequest',{sel:[]})"><span class="ic">🚛</span><span>${t("vReq")}<small>${t("vReqD")}</small></span></button>
  <button class="tile" onclick="BM.go('vendorMine')"><span class="ic">📋</span><span>${t("vMine")}<small>${t("vMineD")}</small></span>${open?`<span class="count">${open}</span>`:""}</button>
 </div></div>`;};
VIEWS.vendorRequest=p=>{const sel=p.sel||[];
 return `<div class="narrow"><button class="back" onclick="BM.go('vendorHome')">${t("back")}</button><h1>${t("vWhat")}</h1><p class="sub">${t("vWhatD")}</p>
 <div class="wt-grid">${db.WasteType.map(w=>`<button class="wt ${sel.includes(w.WasteTypeID)?"on":""}" onclick="BM.vToggle('${w.WasteTypeID}')"><span class="ic">${WT_IC[w.WasteTypeID]||"♻️"}</span>${esc(wtName(w.WasteTypeID))}${S.lang==="ar"?`<small>${esc(w.WasteTypeName)}</small>`:""}</button>`).join("")}</div>
 <button class="big-btn sticky-cta" ${sel.length?"":"disabled"} onclick="BM.vSend()">✅ ${t("vSend")} ${sel.length?`(${sel.length} ${t("vSelected")})`:""}</button></div>`;};
window.BM.vToggle=id=>{const s=S.p.sel||[];const i=s.indexOf(id);if(i>=0)s.splice(i,1);else s.push(id);S.p.sel=s;const y=window.scrollY;render();window.scrollTo(0,y);};
window.BM.vSend=()=>{const sel=S.p.sel||[];if(!sel.length)return;const cid=nextId("Collection","CollectionID","C",3);
 db.Collection.push({CollectionID:cid,VendorID_FK:S.uid,EmployeeID_FK:null,RequestDate:today(),CollectionDate:null,CollectionStatus:"Requested",RejectionReason:null});
 sel.forEach(w=>db.CollectionWaste.push({CollectionWasteID:nextId("CollectionWaste","CollectionWasteID","CW",3),CollectionID_FK:cid,WasteTypeID_FK:w,BatchID_FK:null,ActualQuantity:null,AcceptedQuantity:null,IntakeStatus:"Pending"}));
 save();go("vendorSent",{cid});};
VIEWS.vendorSent=p=>`<div class="narrow"><div class="done-box"><div class="ic">✅</div><h1>${t("vSent")}</h1><p>${t("vSentD")} <b style="font-size:24px;color:var(--green)">${esc(p.cid)}</b></p><p class="muted">${t("vSentD2")}</p></div>
 <button class="big-btn" onclick="BM.go('vendorMine')">📋 ${t("vMine")}</button><button class="big-btn ghost" onclick="BM.go('vendorHome')">${t("back")}</button></div>`;
function vTrack(c){const st=c.CollectionStatus;
 if(/^Rejected/.test(st)) return `<div class="track"><div class="step done"><div class="dot">✓</div>${t("stSent")}</div><div class="step bad"><div class="dot">✕</div>${t("stRejected")}</div></div>`;
 const lv={"Requested":1,"Scheduled":2,"Delivered":4}[st]||1;
 return `<div class="track">${[["📨","stSent"],["📅","stSched"],["🚛","stCollected"],["🏭","stDone"]].map(([ic,k],i)=>`<div class="step ${i<lv?"done":""}"><div class="dot">${i<lv?"✓":ic}</div>${t(k)}</div>`).join("")}</div>`;}
VIEWS.vendorMine=()=>{const mine=db.Collection.filter(c=>c.VendorID_FK===S.uid).sort((a,b)=>b.RequestDate.localeCompare(a.RequestDate));
 return `<div class="narrow"><button class="back" onclick="BM.go('vendorHome')">${t("back")}</button><h1>${t("vMine")}</h1>
 ${mine.length?mine.map(c=>{const L=linesOf(c.CollectionID);const acc=sum(L,l=>l.AcceptedQuantity);return `<div class="card big"><div class="card-h"><span class="id">${c.CollectionID}</span>${chip(c.CollectionStatus)}</div>
  <div class="kv"><span>${t("dateLbl")}: <b>${fmtD(c.RequestDate)}</b></span>${c.EmployeeID_FK?`<span>${t("driverLbl")}: <b>${esc(E(c.EmployeeID_FK).EmployeeName)}</b></span>`:""}</div>
  ${vTrack(c)}
  <ul class="lines">${L.map(l=>`<li><span>${WT_IC[l.WasteTypeID_FK]||""} ${esc(wtName(l.WasteTypeID_FK))}</span><b>${l.AcceptedQuantity!=null?n0(l.AcceptedQuantity)+" "+t("kg"):l.ActualQuantity!=null?n0(l.ActualQuantity)+" "+t("kg"):""}</b></li>`).join("")}</ul>
  ${c.CollectionStatus==="Delivered"&&acc?`<p class="muted" style="margin:8px 0 0">✅ <b>${n0(acc)}</b> ${t("kgReceived")}</p>`:""}
  ${c.RejectionReason?`<div class="reason">${esc(c.RejectionReason)}</div>`:""}</div>`;}).join(""):`<p class="muted">${t("vNone")}</p>`}</div>`;};

/* =================================================================== DRIVER */
VIEWS.driverHome=()=>{const mine=db.Collection.filter(c=>c.EmployeeID_FK===S.uid&&c.CollectionStatus==="Scheduled");
 const done=db.Collection.filter(c=>c.EmployeeID_FK===S.uid&&c.CollectionStatus!=="Scheduled").sort((a,b)=>String(b.CollectionDate||b.RequestDate).localeCompare(String(a.CollectionDate||a.RequestDate))).slice(0,8);
 return `<div class="narrow"><h1>${t("hello")} ${esc(E(S.uid).EmployeeName.split(" ")[0])} 👋</h1><p class="sub">🚛 ${t("dTodayD")}</p>
 <h2>${t("dToday")} (${mine.length})</h2>
 ${mine.length?mine.map(c=>{const v=V(c.VendorID_FK);return `<div class="card big"><div class="card-h"><span class="id">${c.CollectionID}</span>${chip(c.CollectionStatus)}</div>
   <h3 style="font-size:20px">${esc(v.VendorName)}</h3><div class="kv">📍 <b>${esc(v.Location)}</b> · 👤 ${esc(v.ContactName)}</div>
   <ul class="lines">${linesOf(c.CollectionID).map(l=>`<li><span>${WT_IC[l.WasteTypeID_FK]||""} ${esc(wtName(l.WasteTypeID_FK))}</span></li>`).join("")}</ul>
   <div class="btn-row"><a class="big-btn ghost" style="text-align:center;text-decoration:none" href="tel:${esc(v.Phone)}">📞 ${t("dCall")}</a><button class="big-btn red" onclick="BM.go('driverCant',{cid:'${c.CollectionID}'})">✕ ${t("dCant")}</button></div>
   <button class="big-btn" onclick="BM.go('driverKg',{cid:'${c.CollectionID}'})">✅ ${t("dPicked")}</button></div>`;}).join(""):`<div class="card big"><p style="font-size:18px;margin:0">🎉 ${t("dNone")}</p></div>`}
 <h2>${t("dHistory")}</h2>
 ${done.map(c=>`<div class="card"><div class="card-h"><span><span class="id">${c.CollectionID}</span> · ${esc(V(c.VendorID_FK).VendorName)}</span>${chip(c.CollectionStatus)}</div><div class="kv">${fmtD(c.CollectionDate||c.RequestDate)} · <b>${n0(sum(linesOf(c.CollectionID),l=>l.ActualQuantity))} ${t("kg")}</b></div></div>`).join("")}
 </div>`;};
function qtyBox(id,val){return `<div class="qty"><button onclick="BM.step('${id}',-50)">−</button><input id="${id}" inputmode="numeric" type="number" min="0" step="50" value="${val==null?"":val}" placeholder="0"><button onclick="BM.step('${id}',50)">+</button><span class="unit">${t("kg")}</span></div>`;}
window.BM.step=(id,d)=>{const i=document.getElementById(id);i.value=Math.max(0,(Number(i.value)||0)+d);};
VIEWS.driverKg=p=>{const c=byId("Collection","CollectionID",p.cid);const L=linesOf(p.cid);
 return `<div class="narrow"><button class="back" onclick="BM.go('driverHome')">${t("back")}</button><h1>⚖️ ${t("dEnterKg")}</h1><p class="sub">${c.CollectionID} · ${esc(V(c.VendorID_FK).VendorName)}</p>
 ${L.map(l=>`<div class="card big"><h3 style="font-size:19px">${WT_IC[l.WasteTypeID_FK]||""} ${esc(wtName(l.WasteTypeID_FK))}</h3>${qtyBox("q_"+l.CollectionWasteID,l.ActualQuantity)}</div>`).join("")}
 <button class="big-btn" onclick="BM.dDeliver('${p.cid}')">🏭 ${t("dDeliver")}</button></div>`;};
window.BM.dDeliver=cid=>{const L=linesOf(cid);let ok=true;
 L.forEach(l=>{const v=Number(document.getElementById("q_"+l.CollectionWasteID).value);if(!(v>0))ok=false;});
 if(!ok){toast("⚠️ "+t("dEnterKg"));return;}
 L.forEach(l=>{l.ActualQuantity=Number(document.getElementById("q_"+l.CollectionWasteID).value);l.IntakeStatus="Pending";l.AcceptedQuantity=null;});
 const c=byId("Collection","CollectionID",cid);c.CollectionStatus="Delivered";c.CollectionDate=today();save();toast("✅ "+t("dSaved"));go("driverHome");};
VIEWS.driverCant=p=>`<div class="narrow"><button class="back" onclick="BM.go('driverHome')">${t("back")}</button><h1>${t("dWhy")}</h1><p class="sub">${esc(p.cid)} · ${esc(V(byId("Collection","CollectionID",p.cid).VendorID_FK).VendorName)}</p>
 <div class="quick">${["r1","r2","r3","r4","r5"].map(k=>`<button class="${p.r===k?"on":""}" onclick="BM.go('driverCant',{cid:'${p.cid}',r:'${k}'})">${t(k)}</button>`).join("")}</div>
 <button class="big-btn red" ${p.r?"":"disabled"} onclick="BM.dReject('${p.cid}','${p.r||""}')">${t("dSave")}</button></div>`;
window.BM.dReject=(cid,r)=>{if(!r)return;const c=byId("Collection","CollectionID",cid);c.CollectionStatus="Rejected - On Site";c.RejectionReason=I18N.en[r];
 linesOf(cid).forEach(l=>{l.IntakeStatus="Rejected";});save();toast(t("dSaved"));go("driverHome");};

/* =================================================================== WORKER */
const pendingIntake=()=>db.CollectionWaste.filter(l=>l.IntakeStatus==="Pending"&&l.ActualQuantity!=null&&(byId("Collection","CollectionID",l.CollectionID_FK)||{}).CollectionStatus==="Delivered");
const readyLines=()=>db.CollectionWaste.filter(l=>l.AcceptedQuantity>0&&!l.BatchID_FK);
VIEWS.workerHome=()=>{const act=db.ProcessingBatch.filter(b=>b.ProcessingStatus!=="Completed").length;
 return `<div class="narrow"><h1>${t("hello")} ${esc(E(S.uid).EmployeeName.split(" ")[0])} 👋</h1><p class="sub">🏭 ${esc(E(S.uid).Role)}</p>
 <div class="tiles">
  <button class="tile primary" onclick="BM.go('workerReceive')"><span class="ic">📥</span><span>${t("wReceive")}<small>${t("wReceiveD")}</small></span>${pendingIntake().length?`<span class="count">${pendingIntake().length}</span>`:""}</button>
  <button class="tile amber" onclick="BM.go('workerBatches')"><span class="ic">⚙️</span><span>${t("wBatches")}<small>${t("wBatchesD")}</small></span>${act?`<span class="count">${act}</span>`:""}</button>
 </div></div>`;};
VIEWS.workerReceive=p=>{const P=pendingIntake();
 return `<div class="narrow"><button class="back" onclick="BM.go('workerHome')">${t("back")}</button><h1>📥 ${t("wReceive")}</h1>
 ${P.length?P.map(l=>{const c=byId("Collection","CollectionID",l.CollectionID_FK);return `<div class="card big"><div class="card-h"><span class="id">${l.CollectionWasteID}</span>${chip(l.IntakeStatus)}</div>
  <h3 style="font-size:20px">${WT_IC[l.WasteTypeID_FK]||""} ${esc(wtName(l.WasteTypeID_FK))}</h3><div class="kv">${esc(V(c.VendorID_FK).VendorName)} · ${t("wBrought")}: <b style="font-size:18px">${n0(l.ActualQuantity)} ${t("kg")}</b></div>
  ${p.part===l.CollectionWasteID?`<p style="font-weight:700;margin:14px 0 0">${t("wGoodKg")}</p>${qtyBox("g_"+l.CollectionWasteID,l.ActualQuantity)}<button class="big-btn amber" onclick="BM.wAccept('${l.CollectionWasteID}','part')">${t("dSave")}</button>`:
  `<button class="big-btn" onclick="BM.wAccept('${l.CollectionWasteID}','all')">✅ ${t("wAllGood")}</button><div class="btn-row"><button class="big-btn amber" onclick="BM.go('workerReceive',{part:'${l.CollectionWasteID}'})">⚠️ ${t("wPart")}</button><button class="big-btn red" onclick="BM.wAccept('${l.CollectionWasteID}','none')">✕ ${t("wReject")}</button></div>`}
 </div>`;}).join(""):`<div class="card big"><p style="font-size:18px;margin:0">👍 ${t("wNoneRecv")}</p></div>`}</div>`;};
window.BM.wAccept=(id,mode)=>{const l=byId("CollectionWaste","CollectionWasteID",id);
 if(mode==="all"){l.AcceptedQuantity=l.ActualQuantity;l.IntakeStatus="Accepted";}
 else if(mode==="none"){l.AcceptedQuantity=0;l.IntakeStatus="Rejected";}
 else{const v=Number(document.getElementById("g_"+id).value);if(!(v>=0)||v>l.ActualQuantity){toast("⚠️ 0 – "+l.ActualQuantity);return;}
  l.AcceptedQuantity=v;l.IntakeStatus=v===l.ActualQuantity?"Accepted":v===0?"Rejected":"Partially Accepted";}
 save();toast("✅ "+t("dSaved"));go("workerReceive");};
VIEWS.workerBatches=()=>{const act=db.ProcessingBatch.filter(b=>b.ProcessingStatus!=="Completed");
 return `<div class="narrow"><button class="back" onclick="BM.go('workerHome')">${t("back")}</button><h1>⚙️ ${t("wBatches")}</h1>
 <button class="tile primary" onclick="BM.go('workerNew',{sel:[]})"><span class="ic">➕</span><span>${t("wNewBatch")}<small>${readyLines().length} ✓</small></span></button>
 <h2>${t("wActive")}</h2>
 ${act.map(b=>{const L=db.CollectionWaste.filter(l=>l.BatchID_FK===b.BatchID);return `<div class="card big"><div class="card-h"><span class="id" style="font-size:20px">${b.BatchID}</span>${chip(b.ProcessingStatus)}</div>
  <div class="kv">${t("wStarted")}: <b>${fmtD(b.StartDate)}</b> · <b>${n0(b.QuantityProcessed)}</b> ${t("wInBatch")}</div>
  ${L.length?`<ul class="lines">${L.map(l=>`<li><span>${WT_IC[l.WasteTypeID_FK]||""} ${esc(wtName(l.WasteTypeID_FK))}</span><b>${n0(l.AcceptedQuantity)}</b></li>`).join("")}</ul>`:""}
  ${b.ProcessingIssue?`<div class="reason">⚠️ ${esc(b.ProcessingIssue)}</div>`:""}
  ${b.ProcessingStatus==="Planned"||!b.QuantityProcessed?`<button class="big-btn" onclick="BM.go('workerNew',{sel:[],bid:'${b.BatchID}'})">➕ ${t("wAddStart")}</button>`:
   `<button class="big-btn" onclick="BM.go('workerFinish',{bid:'${b.BatchID}',sel:{}})">✅ ${t("wFinish")}</button><button class="big-btn ghost" onclick="BM.go('workerProblem',{bid:'${b.BatchID}'})">⚠️ ${t("wProblem")}</button>`}
 </div>`;}).join("")}</div>`;};
VIEWS.workerNew=p=>{const R=readyLines();const sel=p.sel||[];const tot=sum(R.filter(l=>sel.includes(l.CollectionWasteID)),l=>l.AcceptedQuantity);
 return `<div class="narrow"><button class="back" onclick="BM.go('workerBatches')">${t("back")}</button><h1>${p.bid?p.bid+" – ":""}${t("wPickLines")}</h1>
 ${R.length?`<div class="wt-grid">${R.map(l=>`<button class="wt ${sel.includes(l.CollectionWasteID)?"on":""}" onclick="BM.wTog('${l.CollectionWasteID}')"><span class="ic">${WT_IC[l.WasteTypeID_FK]||"♻️"}</span>${esc(wtName(l.WasteTypeID_FK))}<small>${n0(l.AcceptedQuantity)} ${t("kg")} · ${l.CollectionWasteID}</small></button>`).join("")}</div>
 <button class="big-btn sticky-cta" ${sel.length?"":"disabled"} onclick="BM.wStart()">▶️ ${t("wStart")} ${sel.length?`(${n0(tot)} ${t("kg")})`:""}</button>`:`<p class="muted">${t("wNoReady")}</p>`}</div>`;};
window.BM.wTog=id=>{const s=S.p.sel||[];const i=s.indexOf(id);if(i>=0)s.splice(i,1);else s.push(id);S.p.sel=s;const y=window.scrollY;render();window.scrollTo(0,y);};
window.BM.wStart=()=>{const sel=S.p.sel||[];if(!sel.length)return;let b=S.p.bid?B(S.p.bid):null;
 if(!b||!b.BatchID){b={BatchID:nextId("ProcessingBatch","BatchID","B",3),StartDate:today(),EndDate:null,QuantityProcessed:0,ProcessingStatus:"In Progress",ProcessingIssue:null};db.ProcessingBatch.push(b);}
 else{b.StartDate=today();b.ProcessingStatus="In Progress";}
 sel.forEach(id=>{const l=byId("CollectionWaste","CollectionWasteID",id);l.BatchID_FK=b.BatchID;});
 b.QuantityProcessed=sum(db.CollectionWaste.filter(l=>l.BatchID_FK===b.BatchID),l=>l.AcceptedQuantity);save();toast("▶️ "+b.BatchID);go("workerBatches");};
VIEWS.workerFinish=p=>{const b=B(p.bid);const sel=p.sel||{};
 return `<div class="narrow"><button class="back" onclick="BM.go('workerBatches')">${t("back")}</button><h1>${b.BatchID} – ${t("wWhatMade")}</h1><p class="sub">${n0(b.QuantityProcessed)} ${t("wInBatch")}</p>
 <div class="wt-grid">${PRODUCTS.map(x=>`<button class="wt ${x.n in sel?"on":""}" onclick="BM.wProd('${x.n}')"><span class="ic">${x.ic}</span>${esc(x.n)}</button>`).join("")}</div>
 ${Object.keys(sel).map((n,i)=>`<div class="card big" style="margin-top:12px"><h3>${esc(n)} – ${t("wMadeKg")}</h3>${qtyBox("pk"+i,sel[n])}</div>`).join("")}
 <button class="big-btn sticky-cta" ${Object.keys(sel).length?"":"disabled"} onclick="BM.wFinish()">✅ ${t("wSaveFinish")}</button></div>`;};
function keepKg(){const sel=S.p.sel||{};Object.keys(sel).forEach((n,i)=>{const e=document.getElementById("pk"+i);if(e)sel[n]=e.value===""?null:Number(e.value);});}
window.BM.wProd=n=>{keepKg();const s=S.p.sel||{};if(n in s)delete s[n];else s[n]=null;S.p.sel=s;const y=window.scrollY;render();window.scrollTo(0,y);};
window.BM.wFinish=()=>{keepKg();const sel=S.p.sel||{};const b=B(S.p.bid);
 if(Object.values(sel).some(v=>!(v>0))){toast("⚠️ "+t("wMadeKg"));return;}
 Object.entries(sel).forEach(([n,kg])=>db.RecycledProduct.push({ProductID:nextId("RecycledProduct","ProductID","P",3),BatchID_FK:b.BatchID,ProductType:n,QuantityProduced:kg,ProductionDate:today(),ProductStatus:"In Storage"}));
 b.EndDate=today();b.ProcessingStatus="Completed";save();toast("✅ "+b.BatchID);go("workerBatches");};
VIEWS.workerProblem=p=>`<div class="narrow"><button class="back" onclick="BM.go('workerBatches')">${t("back")}</button><h1>⚠️ ${p.bid} – ${t("wProblem")}</h1>
 <div class="quick">${["p1","p2","p3","p4"].map(k=>`<button class="${p.r===k?"on":""}" onclick="BM.go('workerProblem',{bid:'${p.bid}',r:'${k}'})">${t(k)}</button>`).join("")}</div>
 <button class="big-btn red" ${p.r?"":"disabled"} onclick="BM.wIssue('${p.bid}','${p.r||""}')">${t("dSave")}</button></div>`;
window.BM.wIssue=(bid,r)=>{const b=B(bid);b.ProcessingIssue=I18N.en[r];b.ProcessingStatus="Issue";save();toast(t("dSaved"));go("workerBatches");};

/* =================================================================== MANAGER */
const MTABS=[["dash","📊","Dashboard"],["requests","📨","Requests"],["collections","🚛","Collections"],["processing","⚙️","Processing"],["products","🌱","Products"],["reports","📑","Reports"],["sec","","Master data"],["vendors","🧑‍🌾","Vendors"],["wastes","♻️","Waste types"],["employees","👥","Employees"]];
function mshell(tab,body){const open=db.Collection.filter(c=>c.CollectionStatus==="Requested").length;
 return `<div class="mgr"><nav class="side">${MTABS.map(([k,ic,l])=>k==="sec"?`<div class="sec">${l}</div>`:`<button class="${tab===k?"on":""}" onclick="BM.go('managerHome',{tab:'${k}'})">${ic} ${l}${k==="requests"&&open?`<span class="badge">${open}</span>`:""}</button>`).join("")}
 <div class="sec">Demo</div><button onclick="BM.reset()">↺ Reset demo data</button></nav><main class="main">${body}</main></div>`;}
VIEWS.managerHome=p=>{const tab=p.tab||"dash";return mshell(tab,(MV[tab]||MV.dash)(p));};
const MV={};
function kpiCard(l,v,target,ok){return `<div class="kpi ${ok===false?"flag":""}"><div class="l">${l}</div><div class="v">${v}</div>${target?`<div class="t ${ok?"ok":"bad"}">${ok?"✓ On target":"✕ Off target"} · ${target}</div>`:""}</div>`;}
function hbars(rows,color){const m=Math.max(1,...rows.map(r=>r[1]));return `<div class="bars">${rows.map(r=>`<div class="bar"><span>${esc(r[0])}</span><div class="track2"><div class="fill ${color||""}" style="width:${(r[1]/m*100).toFixed(1)}%"></div></div><span class="num">${n0(r[1])}</span></div>`).join("")}</div>`;}
function group(arr,kf,vf){const m={};arr.forEach(x=>{const k=kf(x);m[k]=(m[k]||0)+(Number(vf(x))||0);});return Object.entries(m);}
MV.dash=()=>{const k=kpis();
 const months=[...new Set(db.Collection.map(c=>c.RequestDate.slice(0,7)))].sort();
 const mc=months.map(m=>{const cs=db.Collection.filter(c=>c.RequestDate.slice(0,7)===m).map(c=>c.CollectionID);const L=db.CollectionWaste.filter(l=>cs.includes(l.CollectionID_FK));return [m,sum(L,l=>l.ActualQuantity),sum(L,l=>l.AcceptedQuantity)];});
 const mx=Math.max(1,...mc.map(r=>r[1]));
 const cat=group(db.CollectionWaste,l=>WT(l.WasteTypeID_FK).Category,l=>l.AcceptedQuantity).sort((a,b)=>b[1]-a[1]);
 const prod=group(db.RecycledProduct,p=>p.ProductType,p=>p.QuantityProduced).sort((a,b)=>b[1]-a[1]);
 const ven=group(db.CollectionWaste,l=>V((byId("Collection","CollectionID",l.CollectionID_FK)||{}).VendorID_FK).VendorName,l=>l.AcceptedQuantity).sort((a,b)=>b[1]-a[1]).slice(0,6);
 const ex=exceptions();
 return `<div class="row"><div class="grow"><h1>Operations dashboard</h1><p class="sub">Live KPIs from collection, receiving and processing records · compared with management targets (BP3)</p></div><button class="btn ghost no-print" onclick="window.print()">🖨 Print</button></div>
 <div class="kpis">
  ${kpiCard("Waste collected",n0(k.collected)+" kg")}
  ${kpiCard("Accepted at intake",n0(k.accepted)+" kg")}
  ${kpiCard("Intake rejection rate",pct(k.rejection),"target ≤ 5%",k.rejection<=TARGET.rejection)}
  ${kpiCard("Collection completion",pct(k.completion),"target ≥ 85%",k.completion>=TARGET.completion)}
  ${kpiCard("Avg processing time",k.avgDays==null?"–":k.avgDays.toFixed(1)+" days","target ≤ 15",k.avgDays<=TARGET.avgDays)}
  ${kpiCard("Recycling yield",pct(k.yield),"target ≥ 45%",k.yield>=TARGET.yield)}
  ${kpiCard("Product produced",n0(k.produced)+" kg")}
  ${kpiCard("Open requests / batches",k.open+" / "+k.batchesOpen)}
 </div>
 <div class="grid2">
  <div class="panel"><h3>Waste collected per month <span class="legend"><span><i style="background:var(--green)"></i>Collected</span><span><i style="background:var(--amber)"></i>Accepted</span></span></h3>
   <div class="cols">${mc.map(r=>`<div class="c"><span class="n">${(r[1]/1000).toFixed(1)}t</span><div style="display:flex;gap:3px;width:100%;justify-content:center;align-items:flex-end;height:100%"><div class="b" style="height:${(r[1]/mx*100).toFixed(1)}%"></div><div class="b2" style="height:${(r[2]/mx*100).toFixed(1)}%"></div></div></div>`).join("")}</div>
   <div class="cols-l">${mc.map(r=>`<span>${r[0]}</span>`).join("")}</div></div>
  <div class="panel"><h3>Accepted waste by category (kg)</h3>${hbars(cat)}</div>
  <div class="panel"><h3>Output by Baramouda product (kg)</h3>${hbars(prod,"amber")}</div>
  <div class="panel"><h3>Top vendors by accepted kg</h3>${hbars(ven)}</div>
 </div>
 <div class="panel" style="margin-top:14px"><h3>Exceptions needing action <span class="chip s-rejected">${ex.length}</span></h3>
  ${ex.slice(-8).reverse().map(x=>`<div class="exc"><span class="ty">${x.type}</span><span class="grow"><b>${esc(x.id)}</b> · ${esc(x.src)} · ${fmtD(x.date)}<br><span class="muted">${esc(x.reason)}</span></span>${x.kg?`<b>${n0(x.kg)} kg</b>`:""}</div>`).join("")}
  <button class="btn ghost sm" style="margin-top:8px" onclick="BM.go('managerHome',{tab:'reports',rep:'exceptions'})">Open full exceptions report →</button></div>`;};
MV.requests=p=>{const R=db.Collection.filter(c=>c.CollectionStatus==="Requested");const drivers=db.Employee.filter(e=>e.Role==="Collection Employee / Driver");
 const sch=db.Collection.filter(c=>c.CollectionStatus==="Scheduled");
 return `<h1>Collection requests</h1><p class="sub">Review vendor requests: approve and assign a driver, or reject with a reason.</p>
 ${R.length?R.map(c=>{const v=V(c.VendorID_FK);return `<div class="card"><div class="card-h"><span><span class="id">${c.CollectionID}</span> · <b>${esc(v.VendorName)}</b> · ${esc(v.Location)}</span>${chip(c.CollectionStatus)}</div>
  <div class="kv">Requested ${fmtD(c.RequestDate)} · Contact ${esc(v.ContactName)} ${esc(v.Phone)}</div>
  <div class="kv" style="margin-top:6px">${linesOf(c.CollectionID).map(l=>`<span class="chip">${WT_IC[l.WasteTypeID_FK]||""} ${esc(WT(l.WasteTypeID_FK).WasteTypeName)}</span>`).join(" ")}</div>
  <div class="row" style="margin-top:12px"><select class="in" id="drv_${c.CollectionID}" style="max-width:260px">${drivers.map(d=>`<option value="${d.EmployeeID}">${esc(d.EmployeeName)} (${db.Collection.filter(x=>x.EmployeeID_FK===d.EmployeeID&&x.CollectionStatus==="Scheduled").length} open)</option>`).join("")}</select>
  <button class="btn" onclick="BM.mApprove('${c.CollectionID}')">✓ Approve &amp; schedule</button>
  <select class="in" id="rej_${c.CollectionID}" style="max-width:280px"><option value="">Reject reason…</option><option>Below minimum pickup quantity (500 kg)</option><option>No truck available for the region this week</option><option>Waste type not accepted</option><option>Waste mixed with plastic and chemical containers</option></select>
  <button class="btn red" onclick="BM.mReject('${c.CollectionID}')">✕ Reject</button></div></div>`;}).join(""):`<div class="card">No new requests. ✔</div>`}
 <h2>Scheduled pickups (${sch.length})</h2>${table(["ID","Vendor","Driver","Requested","Waste"],sch.map(c=>[c.CollectionID,V(c.VendorID_FK).VendorName,E(c.EmployeeID_FK).EmployeeName,fmtD(c.RequestDate),linesOf(c.CollectionID).map(l=>WT(l.WasteTypeID_FK).WasteTypeName).join(", ")]))}`;};
window.BM.mApprove=cid=>{const c=byId("Collection","CollectionID",cid);c.EmployeeID_FK=document.getElementById("drv_"+cid).value;c.CollectionStatus="Scheduled";save();toast("Scheduled "+cid+" → "+E(c.EmployeeID_FK).EmployeeName);render();};
window.BM.mReject=cid=>{const r=document.getElementById("rej_"+cid).value;if(!r){toast("Choose a reject reason first");return;}const c=byId("Collection","CollectionID",cid);c.CollectionStatus="Rejected - Request";c.RejectionReason=r;linesOf(cid).forEach(l=>l.IntakeStatus="Rejected");save();toast("Rejected "+cid);render();};
function table(h,rows,foot,numCols){numCols=numCols||[];const isN=i=>numCols.includes(i);
 return `<div class="tbl"><table class="t"><thead><tr>${h.map((x,i)=>`<th class="${isN(i)?"n":""}">${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((x,i)=>`<td class="${isN(i)?"n":""}">${typeof x==="object"&&x&&x.html?x.html:esc(x)}</td>`).join("")}</tr>`).join("")}</tbody>${foot?`<tfoot><tr>${foot.map((x,i)=>`<td class="${isN(i)?"n":""}">${esc(x)}</td>`).join("")}</tr></tfoot>`:""}</table></div>`;}
const H=s=>({html:s});
MV.collections=p=>{const f=p.f||"All";const sts=["All","Requested","Scheduled","Delivered","Rejected"];
 const C=db.Collection.filter(c=>f==="All"||c.CollectionStatus.startsWith(f)).slice().sort((a,b)=>b.CollectionID.localeCompare(a.CollectionID));
 return `<h1>Collections</h1><p class="sub">Every vendor request and its waste lines (Collection + CollectionWaste tables).</p>
 <div class="filters">${sts.map(s=>`<button class="${f===s?"on":""}" onclick="BM.go('managerHome',{tab:'collections',f:'${s}'})">${s}</button>`).join("")}</div>
 ${table(["ID","Vendor","Driver","Requested","Collected","Status","Waste lines","Collected kg","Accepted kg"],C.map(c=>{const L=linesOf(c.CollectionID);return [c.CollectionID,V(c.VendorID_FK).VendorName,c.EmployeeID_FK?E(c.EmployeeID_FK).EmployeeName:"–",fmtD(c.RequestDate),fmtD(c.CollectionDate),H(chip(c.CollectionStatus)),L.map(l=>WT(l.WasteTypeID_FK).WasteTypeName).join(", "),n0(sum(L,l=>l.ActualQuantity)||null),n0(sum(L,l=>l.AcceptedQuantity)||null)];}),null,[7,8])}`;};
MV.processing=()=>{const out=bid=>sum(db.RecycledProduct.filter(x=>x.BatchID_FK===bid),x=>x.QuantityProduced);
 return `<h1>Processing batches</h1><p class="sub">Batch inputs (accepted waste lines) and outputs (recycled products).</p>
 ${table(["Batch","Start","End","Days","Input kg","Output kg","Yield","Status","Issue"],db.ProcessingBatch.slice().reverse().map(b=>{const o=out(b.BatchID);const d=b.EndDate?(new Date(b.EndDate)-new Date(b.StartDate))/864e5:null;return [b.BatchID,fmtD(b.StartDate),fmtD(b.EndDate),d==null?"–":d,n0(b.QuantityProcessed),n0(o||null),b.ProcessingStatus==="Completed"&&b.QuantityProcessed?pct(o/b.QuantityProcessed):"–",H(chip(b.ProcessingStatus)),b.ProcessingIssue||""];}),null,[3,4,5,6])}`;};
MV.products=()=>`<h1>Recycled products</h1><p class="sub">Baramouda products made from each batch.</p>
 ${table(["Product ID","Batch","Product","kg","Date","Status"],db.RecycledProduct.slice().reverse().map(x=>[x.ProductID,x.BatchID_FK,x.ProductType,n0(x.QuantityProduced),fmtD(x.ProductionDate),H(chip(x.ProductStatus))]),["Total","","",n0(sum(db.RecycledProduct,x=>x.QuantityProduced)),"",""],[3])}`;
MV.vendors=p=>`<div class="row"><div class="grow"><h1>Vendors</h1><p class="sub">Farms, factories and collection points that supply organic waste.</p></div><button class="btn amber" onclick="BM.mVendorForm()">＋ Add vendor</button></div>
 ${table(["ID","Vendor","Location","Contact","Phone","Email","Requests"],db.Vendor.map(v=>[v.VendorID,v.VendorName,v.Location,v.ContactName,v.Phone,v.Email,db.Collection.filter(c=>c.VendorID_FK===v.VendorID).length]),null,[6])}`;
window.BM.mVendorForm=()=>{const m=document.createElement("div");m.className="modal-bg";m.innerHTML=`<div class="modal"><h2 style="margin-top:0">Add vendor</h2><div class="form">
 <label>Vendor name<input class="in" id="nv_n"></label><label>Location<input class="in" id="nv_l" placeholder="City, Governorate"></label>
 <label>Contact name<input class="in" id="nv_c"></label><label>Phone<input class="in" id="nv_p"></label><label style="grid-column:1/-1">Email<input class="in" id="nv_e"></label></div>
 <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn ghost" id="nv_x">Cancel</button><button class="btn" id="nv_s">Save vendor</button></div></div>`;document.body.appendChild(m);
 m.querySelector("#nv_x").onclick=()=>m.remove();
 m.querySelector("#nv_s").onclick=()=>{const g=i=>m.querySelector(i).value.trim();if(!g("#nv_n")){toast("Vendor name is required");return;}
  const id=nextId("Vendor","VendorID","V",3);db.Vendor.push({VendorID:id,VendorName:g("#nv_n"),Location:g("#nv_l"),ContactName:g("#nv_c"),Phone:g("#nv_p"),Email:g("#nv_e")});save();m.remove();toast("Added "+id);render();};};
MV.wastes=()=>`<h1>Waste types</h1><p class="sub">Organic inputs Baramouda accepts, grouped by category.</p>
 ${table(["ID","","Waste type","Arabic name","Category","Description","Unit"],db.WasteType.map(w=>[w.WasteTypeID,WT_IC[w.WasteTypeID]||"",w.WasteTypeName,WT_AR[w.WasteTypeID]||"",w.Category,w.Description,w.UnitOfMeasure]))}`;
MV.employees=()=>`<h1>Employees</h1><p class="sub">Staff and their roles in the waste lifecycle.</p>
 ${table(["ID","Name","Role","Phone","Collections assigned"],db.Employee.map(e=>[e.EmployeeID,e.EmployeeName,e.Role,e.Phone,db.Collection.filter(c=>c.EmployeeID_FK===e.EmployeeID).length||""]),null,[4])}`;

/* ---------- reports (same 9 as MS Access) ---------- */
function collKg(cid){const L=linesOf(cid);return {c:sum(L,l=>l.ActualQuantity),a:sum(L,l=>l.AcceptedQuantity),has:L.some(l=>l.ActualQuantity!=null)};}
const REPORTS={
 collection:{t:"Collection Performance",d:"Each collection with vendor, employee, dates, status and kg.",run(){const C=db.Collection;const k=kpis();
  return {h:["CollectionID","Vendor","Employee","Requested","Collected","Status","Collected kg","Accepted kg","Rejection reason"],n:[6,7],
   r:C.map(c=>{const q=collKg(c.CollectionID);return [c.CollectionID,V(c.VendorID_FK).VendorName,E(c.EmployeeID_FK).EmployeeName||"",c.RequestDate,c.CollectionDate||"",c.CollectionStatus,q.has?n0(q.c):"",q.has?n0(q.a):"",c.RejectionReason||""];}),
   f:["TOTAL / KPI","","","","","Completed: "+pct(k.completion),n0(k.collected),n0(k.accepted),"Rejected: "+k.rejectedReq+" of "+k.requests]};}},
 intake:{t:"Intake & Rejection by Waste Type",d:"kg collected vs accepted per waste type.",run(){const rows=db.WasteType.map(w=>{const L=db.CollectionWaste.filter(l=>l.WasteTypeID_FK===w.WasteTypeID);const c=sum(L,l=>l.ActualQuantity),a=sum(L,l=>l.AcceptedQuantity);return [w.Category,w.WasteTypeName,L.length,c?n0(c):"",c?n0(a):"",c?n0(c-a):"",c?pct(1-a/c):""];}).sort((x,y)=>x[0].localeCompare(y[0])||x[1].localeCompare(y[1]));const k=kpis();
  return {h:["Category","Waste type","Lines","Collected kg","Accepted kg","Rejected kg","Rejection"],n:[2,3,4,5,6],r:rows,f:["TOTAL / KPI","",db.CollectionWaste.length,n0(k.collected),n0(k.accepted),n0(k.collected-k.accepted),pct(k.rejection)]};}},
 vendor:{t:"Vendor Performance",d:"Requests, deliveries, rejections and kg per vendor.",run(){let T=[0,0,0,0,0];const rows=db.Vendor.map(v=>{const C=db.Collection.filter(c=>c.VendorID_FK===v.VendorID);const L=db.CollectionWaste.filter(l=>C.some(c=>c.CollectionID===l.CollectionID_FK));const r=[C.length,C.filter(c=>c.CollectionStatus==="Delivered").length,C.filter(c=>/^Rejected/.test(c.CollectionStatus)).length,sum(L,l=>l.ActualQuantity),sum(L,l=>l.AcceptedQuantity)];r.forEach((x,i)=>T[i]+=x);return [v.VendorID,v.VendorName,v.Location,r[0],r[1],r[2],n0(r[3]||null),n0(r[4]||null)];});
  return {h:["VendorID","Vendor","Location","Requests","Delivered","Rejected","Collected kg","Accepted kg"],n:[3,4,5,6,7],r:rows,f:["TOTAL / KPI","","",T[0],T[1],T[2],n0(T[3]),n0(T[4])]};}},
 batch:{t:"Batch Processing & Yield",d:"Days, input, output and yield per batch.",run(){const k=kpis();return {h:["BatchID","Start","End","Days","Processed kg","Produced kg","Yield","Status","Issue"],n:[3,4,5,6],
  r:db.ProcessingBatch.map(b=>{const o=sum(db.RecycledProduct.filter(p=>p.BatchID_FK===b.BatchID),p=>p.QuantityProduced);const d=b.EndDate?(new Date(b.EndDate)-new Date(b.StartDate))/864e5:"";return [b.BatchID,b.StartDate,b.EndDate||"",d,n0(b.QuantityProcessed),o?n0(o):"",b.ProcessingStatus==="Completed"&&b.QuantityProcessed?pct(o/b.QuantityProcessed):"",b.ProcessingStatus,b.ProcessingIssue||""];}),
  f:["TOTAL / KPI","","",k.avgDays==null?"":k.avgDays.toFixed(1),n0(k.processed),n0(k.produced),pct(k.yield),"",""]};}},
 product:{t:"Recycled Product Output",d:"Output by month and Baramouda product.",run(){const g={};db.RecycledProduct.forEach(p=>{const key=p.ProductionDate.slice(0,7)+"|"+p.ProductType;g[key]=g[key]||[0,0];g[key][0]++;g[key][1]+=p.QuantityProduced;});
  return {h:["Month","Product","Lots","Produced kg"],n:[2,3],r:Object.keys(g).sort().map(k=>{const [m,p]=k.split("|");return [m,p,g[k][0],n0(g[k][1])];}),f:["TOTAL / KPI","",db.RecycledProduct.length,n0(kpis().produced)]};}},
 employee:{t:"Employee Workload",d:"Collections assigned per employee and kg handled.",run(){const T=[0,0,0,0,0];const rows=db.Employee.filter(e=>db.Collection.some(c=>c.EmployeeID_FK===e.EmployeeID)).map(e=>{const C=db.Collection.filter(c=>c.EmployeeID_FK===e.EmployeeID);const L=db.CollectionWaste.filter(l=>C.some(c=>c.CollectionID===l.CollectionID_FK));const r=[C.length,C.filter(c=>c.CollectionStatus==="Delivered").length,C.filter(c=>/^Rejected/.test(c.CollectionStatus)).length,sum(L,l=>l.ActualQuantity),sum(L,l=>l.AcceptedQuantity)];r.forEach((x,i)=>T[i]+=x);return [e.EmployeeID,e.EmployeeName,e.Role,r[0],r[1],r[2],n0(r[3]||null),n0(r[4]||null)];});
  return {h:["EmployeeID","Employee","Role","Assigned","Delivered","Rejected","Collected kg","Accepted kg"],n:[3,4,5,6,7],r:rows,f:["TOTAL / KPI","","",T[0],T[1],T[2],n0(T[3]),n0(T[4])]};}},
 exceptions:{t:"Rejections & Exceptions",d:"Rejected requests, intake shortfalls and processing issues.",run(){const x=exceptions();return {h:["Type","Record","Source","Date","kg","Status","Reason"],n:[4],r:x.map(e=>[e.type,e.id,e.src,e.date||"",e.kg==null?"":n0(e.kg),e.status,e.reason]),f:["Total exceptions: "+x.length,"","","","","",""]};}},
 monthly:{t:"Monthly Collection Trend",d:"Requests, deliveries, rejections and kg per month.",run(){const ms=[...new Set(db.Collection.map(c=>c.RequestDate.slice(0,7)))].sort();const k=kpis();
  return {h:["Month","Requests","Delivered","Rejected","Collected kg","Accepted kg"],n:[1,2,3,4,5],r:ms.map(m=>{const C=db.Collection.filter(c=>c.RequestDate.slice(0,7)===m);const L=db.CollectionWaste.filter(l=>C.some(c=>c.CollectionID===l.CollectionID_FK));return [m,C.length,C.filter(c=>c.CollectionStatus==="Delivered").length,C.filter(c=>/^Rejected/.test(c.CollectionStatus)).length,n0(sum(L,l=>l.ActualQuantity)||null),n0(sum(L,l=>l.AcceptedQuantity)||null)];}),
   f:["TOTAL / KPI",k.requests,k.delivered,k.rejectedReq,n0(k.collected),n0(k.accepted)]};}},
 trace:{t:"Vendor → Product Traceability",d:"Follows each vendor waste line through its batch to the products made.",run(){const r=[];db.CollectionWaste.filter(l=>l.BatchID_FK).forEach(l=>{const c=byId("Collection","CollectionID",l.CollectionID_FK);const b=B(l.BatchID_FK);const P=db.RecycledProduct.filter(p=>p.BatchID_FK===b.BatchID);(P.length?P:[null]).forEach(p=>r.push([V(c.VendorID_FK).VendorName,c.CollectionID,WT(l.WasteTypeID_FK).WasteTypeName,n0(l.AcceptedQuantity),b.BatchID,b.ProcessingStatus,p?p.ProductID:"",p?p.ProductType:"",p?n0(p.QuantityProduced):""]));});
  r.sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1])||a[6].localeCompare(b[6]));
  return {h:["Vendor","Collection","Waste type","Line accepted kg","Batch","Batch status","Product ID","Product","Batch product kg"],n:[3,8],r,f:["Trace lines: "+r.length,"","","","","","","",""]};}}
};
MV.reports=p=>{if(p.rep&&REPORTS[p.rep]){const R=REPORTS[p.rep],x=R.run();
  return `<div class="row no-print"><button class="btn ghost" onclick="BM.go('managerHome',{tab:'reports'})">← All reports</button><span class="grow"></span><button class="btn ghost" onclick="BM.csv('${p.rep}')">⬇ Export CSV</button><button class="btn" onclick="window.print()">🖨 Print / PDF</button></div>
  <h1 style="margin-top:14px">Baramouda MIS – ${esc(R.t)} Report</h1><p class="sub">${esc(R.d)} · Printed ${fmtD(today())}</p>${table(x.h,x.r,x.f,x.n)}`;}
 return `<h1>Reports</h1><p class="sub">The same 9 reports as the MS Access database, calculated live from the current data.</p>
 <div class="rep-list">${Object.entries(REPORTS).map(([k,R])=>`<button class="rep-btn" onclick="BM.go('managerHome',{tab:'reports',rep:'${k}'})"><b>📑 ${esc(R.t)}</b><span>${esc(R.d)}</span></button>`).join("")}</div>`;};
window.BM.csv=k=>{const x=REPORTS[k].run();const q=v=>'"'+String(v==null?"":v).replace(/"/g,'""')+'"';
 const s=[x.h,...x.r,x.f].map(r=>r.map(q).join(",")).join("\r\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["﻿"+s],{type:"text/csv"}));a.download="Baramouda_"+k+"_report.csv";a.click();};

/* ---------- boot ---------- */
load();
if(!S.view||(S.view!=="start"&&S.view!=="pick"&&!S.role)) S.view="start";
render();
})();
