/* Baramouda Operations - single-page app. Data lives in the browser (localStorage), seeded from the MS Access sample data. */
(function(){
"use strict";
const KEY="bmis_db_v1", SKEY="bmis_session_v2";
const LOGO_FULL="assets/baramouda-logo.png";
const LOGO_MARK="assets/baramouda-mark.png";
const $app=document.getElementById("app");
let db,S;

/* ---------------- storage ---------------- */
const clone=o=>JSON.parse(JSON.stringify(o));
function load(){try{db=JSON.parse(localStorage.getItem(KEY));}catch(e){db=null;}if(!db||!db.Vendor)db=clone(window.SEED);
 try{S=JSON.parse(sessionStorage.getItem(SKEY)||localStorage.getItem(SKEY))||{};}catch(e){S={};}if(!S.lang)S.lang="en";}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));}catch(e){}}
function saveS(){const j=JSON.stringify(S);try{sessionStorage.setItem(SKEY,j);}catch(e){}try{localStorage.setItem(SKEY,j);}catch(e){}}

/* ---------------- helpers ---------------- */
const t=k=>(I18N[S.lang]&&I18N[S.lang][k])||I18N.en[k]||k;
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function today(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function fmtD(s){if(!s)return"–";const d=new Date(s+"T00:00:00");return d.toLocaleDateString(S.lang==="ar"&&S.role!=="manager"?"ar-EG":"en-GB",{day:"numeric",month:"short",year:"numeric"});}
const n0=v=>v==null||v===""||isNaN(v)?"–":Number(v).toLocaleString("en-US");
const pct=v=>v==null||!isFinite(v)?"–":(v*100).toFixed(1)+"%";
const sum=(a,f)=>a.reduce((s,x)=>s+(Number(f(x))||0),0);
function nextId(tbl,key,prefix,w){let m=0;db[tbl].forEach(r=>{const x=parseInt(String(r[key]).replace(prefix,""),10);if(x>m)m=x;});return prefix+String(m+1).padStart(w,"0");}
const byId=(tbl,key,id)=>db[tbl].find(r=>r[key]===id);
const V=id=>byId("Vendor","VendorID",id)||{}, E=id=>byId("Employee","EmployeeID",id)||{}, WT=id=>byId("WasteType","WasteTypeID",id)||{};
const B=id=>byId("ProcessingBatch","BatchID",id)||{}, C=id=>byId("Collection","CollectionID",id)||{};
const linesOf=cid=>db.CollectionWaste.filter(l=>l.CollectionID_FK===cid);
const wtName=id=>S.lang==="ar"&&S.role!=="manager"&&WT_AR[id]?WT_AR[id]:WT(id).WasteTypeName;
const initials=n=>String(n||"?").split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase();
const outOf=bid=>sum(db.RecycledProduct.filter(p=>p.BatchID_FK===bid),p=>p.QuantityProduced);
const daysOf=b=>b.EndDate?(new Date(b.EndDate)-new Date(b.StartDate))/864e5:null;
const TONE={"Requested":"blue","Scheduled":"amber","Collected":"blue","Delivered":"green","Rejected - Request":"red","Rejected - On Site":"red","Pending":"blue","Accepted":"green","Partially Accepted":"amber","Rejected":"red","Completed":"green","In Progress":"amber","Issue":"red","Planned":"blue","Dispatched":"green","In Storage":"amber"};
const st=s=>`<span class="st ${TONE[s]||""}">${esc(S.role==="manager"?s:t(s))}</span>`;
function toast(m){document.querySelectorAll(".toast").forEach(x=>x.remove());const d=document.createElement("div");d.className="toast";d.innerHTML=ic("circle-check",16)+"<span></span>";d.querySelector("span").textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),2400);}
function go(view,p){S.view=view;S.p=p||{};saveS();render();window.scrollTo(0,0);}
const BM=window.BM={go};
const mark=(cls)=>`<span class="mark ${cls||""}"><img src="${LOGO_MARK}" alt="Baramouda" onerror="this.replaceWith(document.createTextNode('B'))"></span>`;
const NOTE=`<span class="note">Built by MOIS2101 Team 6 for Baramouda · AUC course project</span>`;

/* ---------------- KPI engine (same definitions as the Access queries) ---------------- */
function kpis(){
 const Cs=db.Collection,L=db.CollectionWaste.filter(l=>l.ActualQuantity!=null&&l.AcceptedQuantity!=null);
 const collected=sum(L,l=>l.ActualQuantity),accepted=sum(L,l=>l.AcceptedQuantity);
 const done=db.ProcessingBatch.filter(b=>b.ProcessingStatus==="Completed");
 const days=done.map(daysOf).filter(d=>d!=null);
 const pIn=sum(done,b=>b.QuantityProcessed),pOut=sum(done,b=>outOf(b.BatchID));
 const del=Cs.filter(c=>c.CollectionStatus==="Delivered").length;
 return {requests:Cs.length,delivered:del,rejectedReq:Cs.filter(c=>/^Rejected/.test(c.CollectionStatus)).length,
  open:Cs.filter(c=>c.CollectionStatus==="Requested").length,scheduled:Cs.filter(c=>c.CollectionStatus==="Scheduled").length,
  completion:Cs.length?del/Cs.length:null,collected,accepted,rejection:collected?1-accepted/collected:null,
  avgDays:days.length?days.reduce((a,b)=>a+b,0)/days.length:null,yield:pIn?pOut/pIn:null,
  produced:sum(db.RecycledProduct,p=>p.QuantityProduced),processed:sum(db.ProcessingBatch,b=>b.QuantityProcessed),
  batchesOpen:db.ProcessingBatch.filter(b=>b.ProcessingStatus!=="Completed").length,pendingIntake:pendingIntake().length,
  vendors:db.Vendor.length};
}
const TARGET_DEFAULT={rejection:.05,completion:.85,avgDays:15,yield:.45};
const TKEY="bmis_targets_v1";
let TARGET=(()=>{try{return Object.assign({},TARGET_DEFAULT,JSON.parse(localStorage.getItem(TKEY))||{});}catch(e){return Object.assign({},TARGET_DEFAULT);}})();
const tP=v=>Math.round(v*1000)/10+"%";
const TG={rejection:()=>"≤ "+tP(TARGET.rejection),completion:()=>"≥ "+tP(TARGET.completion),avgDays:()=>"≤ "+TARGET.avgDays+" days",yield:()=>"≥ "+tP(TARGET.yield)};
function exceptions(){const x=[];
 db.Collection.filter(c=>/^Rejected/.test(c.CollectionStatus)).forEach(c=>x.push({type:"Collection rejected",id:c.CollectionID,src:V(c.VendorID_FK).VendorName,date:c.RequestDate,kg:null,status:c.CollectionStatus,reason:c.RejectionReason}));
 db.CollectionWaste.filter(l=>l.ActualQuantity!=null&&l.AcceptedQuantity!=null&&l.AcceptedQuantity<l.ActualQuantity).forEach(l=>{const c=C(l.CollectionID_FK);x.push({type:"Intake shortfall",id:l.CollectionWasteID,src:V(c.VendorID_FK).VendorName+" – "+WT(l.WasteTypeID_FK).WasteTypeName,date:c.CollectionDate,kg:l.ActualQuantity-l.AcceptedQuantity,status:l.IntakeStatus,reason:`Accepted ${l.AcceptedQuantity} of ${l.ActualQuantity} kg`});});
 db.ProcessingBatch.filter(b=>b.ProcessingIssue).forEach(b=>x.push({type:"Processing issue",id:b.BatchID,src:"Batch "+b.BatchID,date:b.StartDate,kg:b.QuantityProcessed,status:b.ProcessingStatus,reason:b.ProcessingIssue}));
 return x.sort((a,b)=>a.type.localeCompare(b.type)||String(a.date).localeCompare(String(b.date)));}
const arriving=()=>db.Collection.filter(c=>c.CollectionStatus==="Collected");
function addDays(d,n){const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+n);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");}
const pendingIntake=()=>db.CollectionWaste.filter(l=>C(l.CollectionID_FK).CollectionStatus==="Collected");
const readyLines=()=>db.CollectionWaste.filter(l=>l.AcceptedQuantity>0&&!l.BatchID_FK);

/* ---------------- router ---------------- */
const VIEWS={};
function render(){
 const fieldAr=S.lang==="ar"&&S.role!=="manager";
 document.documentElement.lang=fieldAr||(!S.role&&S.lang==="ar")?"ar":"en";
 document.documentElement.dir=fieldAr||(!S.role&&S.lang==="ar")?"rtl":"ltr";
 let v=S.view||"signin";
 if(!S.role&&v!=="signin"&&v!=="vendorRegister")v="signin";
 if(S.role&&!v.startsWith(S.role))v=S.role+"Home";
 S.view=v;document.title=S.role==="manager"?"Baramouda Operations":"Baramouda";
 $app.innerHTML=(VIEWS[v]||VIEWS.signin)(S.p||{});
}
BM.lang=()=>{S.lang=S.lang==="en"?"ar":"en";saveS();render();};
BM.logout=()=>{S.role=null;S.uid=null;S.p={};go("signin",{});};
BM.reset=()=>{const m=modal(`<h3>Restore sample data?</h3><p class="mut" style="margin:0">All changes made in this browser will be replaced by the original sample data (same as the MS Access database).</p><div class="mact"><button class="btn sec" data-x>Cancel</button><button class="btn" data-ok>Reset data</button></div>`);
 m.querySelector("[data-ok]").onclick=()=>{db=clone(window.SEED);save();saveActs([]);TARGET=Object.assign({},TARGET_DEFAULT);try{localStorage.removeItem(TKEY);}catch(e){}m.remove();toast("Demo data reset");render();};};
/* Performance review & corrective actions (system feature, kept outside the ERD/Access tables) */
const AKEY="bmis_actions_v1";
function acts(){try{return JSON.parse(localStorage.getItem(AKEY))||[];}catch(e){return [];}}
function saveActs(a){try{localStorage.setItem(AKEY,JSON.stringify(a));}catch(e){}}
const KPIDEF=[["rejection","Intake rejection rate",k=>pct(k.rejection),TG.rejection,k=>k.rejection<=TARGET.rejection,["Remind vendors of sorting rules before pickup","Driver checks waste on site before loading","Review vendors with the most rejected kg"]],
 ["completion","Collection completion rate",k=>pct(k.completion),TG.completion,k=>k.completion>=TARGET.completion,["Add a driver for the busiest region","Confirm pickups with vendors one day before","Follow up on requests waiting for approval"]],
 ["avgDays","Avg. processing time",k=>k.avgDays==null?"–":k.avgDays.toFixed(1)+" days",TG.avgDays,k=>k.avgDays<=TARGET.avgDays,["Turn and check piles every 3 days","Fix batch issues within 48 hours","Plan batch sizes to fit plant capacity"]],
 ["yield","Recycling yield",k=>pct(k.yield),TG.yield,k=>k.yield>=TARGET.yield,["Check moisture and mix ratio at batch start","Review batches with the lowest yield","Train processing staff on the recipe"]]];
function perfCard(k){const A=acts();const emp=id=>E(id).EmployeeName||id;const offK=KPIDEF.filter(d=>!d[4](k));
 return `<div class="card c8"><div class="card-h"><h3>Corrective actions</h3><span class="sp"></span><span class="mut" style="font-size:12px">${A.filter(a=>a.status==="Open").length} open</span></div>
 ${offK.map(([id,n,val,tg])=>`<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;padding:12px 18px;border-bottom:1px solid var(--line)">${st("Issue").replace("Issue","Off target")}<span style="flex:1;min-width:220px"><b>${n}</b> <span class="mut">is ${val(k)} · target ${tg()}</span></span><button class="btn sm" onclick="BM.assign('${id}')">${ic("flag",14)} Assign action</button></div>`).join("")}
 ${A.length?`<div class="tscroll"><table class="t"><thead><tr><th>Corrective action</th><th>KPI</th><th>Assigned to</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>
 ${A.slice().reverse().map(a=>`<tr><td>${esc(a.action)}</td><td>${esc((KPIDEF.find(x=>x[0]===a.kpi)||[])[1]||a.kpi)}</td><td>${esc(emp(a.emp))}</td><td>${fmtD(a.due)}</td><td>${st(a.status==="Open"?"In Progress":"Completed").replace(/In [Pp]rogress|Completed/,a.status)}</td>
  <td style="text-align:end">${a.status==="Open"?`<button class="btn sec sm" onclick="BM.actDone('${a.id}')">${ic("check",14)} Done</button>`:""}</td></tr>`).join("")}</tbody></table></div>`
 :`<p class="mut" style="padding:14px 18px;margin:0;font-size:13px">${offK.length?"No actions assigned yet. Assign one to the KPI above.":"All KPIs are on target. No action needed."}</p>`}</div>`;}
BM.assign=id=>{const d=KPIDEF.find(x=>x[0]===id),k=kpis();const staff=db.Employee.filter(e=>e.Role!=="Operations Manager");
 const m=modal(`<h3>Assign corrective action</h3><p class="mut" style="margin:0 0 12px">${d[1]} is ${d[2](k)} (target ${d[3]()}).</p>
 <label class="lbl">Performance problem</label><input class="in" id="ca_p" value="${d[1]} is ${d[2](k)} against a target of ${d[3]()}" style="width:100%;margin-bottom:10px">
 <label class="lbl">Corrective action</label><select class="in" id="ca_s" style="width:100%;margin-bottom:6px" onchange="document.getElementById('ca_a').value=this.value"><option value="">Choose a suggested action…</option>${d[5].map(x=>`<option>${esc(x)}</option>`).join("")}</select>
 <textarea class="in" id="ca_a" rows="2" placeholder="Or write the action" style="width:100%;margin-bottom:10px;height:auto;padding:8px 10px"></textarea>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="lbl">Assign to</label><select class="in" id="ca_e" style="width:100%">${staff.map(e=>`<option value="${e.EmployeeID}">${esc(e.EmployeeName)} · ${esc(e.Role)}</option>`).join("")}</select></div>
 <div><label class="lbl">Due date</label><input class="in" type="date" id="ca_d" value="${addDays(today(),7)}" style="width:100%"></div></div>
 <div class="mact"><button class="btn sec" data-x>Cancel</button><button class="btn" data-ok>Assign</button></div>`);
 m.querySelector("[data-ok]").onclick=()=>{const g=i=>m.querySelector("#"+i).value.trim();if(!g("ca_a")){toast("Write or choose a corrective action");return;}
  const A=acts();A.push({id:"A"+String(A.length+1).padStart(3,"0"),kpi:id,problem:g("ca_p"),action:g("ca_a"),emp:g("ca_e"),due:g("ca_d"),assigned:today(),status:"Open"});saveActs(A);m.remove();toast("Corrective action assigned to "+E(g("ca_e")).EmployeeName);render();};};
BM.actDone=id=>{const A=acts();const a=A.find(x=>x.id===id);if(a){a.status="Done";a.done=today();saveActs(A);}toast("Action marked done");render();};
BM.editTargets=()=>{const f=(id,l,v,u,step)=>`<div><label class="lbl" for="${id}">${l}</label><div style="display:flex;align-items:center;gap:8px"><input class="in" type="number" id="${id}" value="${v}" step="${step}" min="0" style="width:100%"><span class="mut">${u}</span></div></div>`;
 const m=modal(`<h3>KPI targets</h3><p class="mut" style="margin:0 0 14px">Set the management targets the dashboard and reports compare against.</p>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
 ${f("t_rej","Max intake rejection",Math.round(TARGET.rejection*1000)/10,"%",0.5)}${f("t_com","Min collection completion",Math.round(TARGET.completion*1000)/10,"%",1)}
 ${f("t_day","Max processing time",TARGET.avgDays,"days",1)}${f("t_yld","Min recycling yield",Math.round(TARGET.yield*1000)/10,"%",1)}</div>
 <div class="mact"><button class="btn sec" data-reset>Restore defaults</button><span style="flex:1"></span><button class="btn sec" data-x>Cancel</button><button class="btn" data-ok>Save targets</button></div>`);
 m.querySelector("[data-reset]").onclick=()=>{TARGET=Object.assign({},TARGET_DEFAULT);try{localStorage.removeItem(TKEY);}catch(e){}m.remove();toast("Targets restored");render();};
 m.querySelector("[data-ok]").onclick=()=>{const g=id=>Number(m.querySelector("#"+id).value);const n={rejection:g("t_rej")/100,completion:g("t_com")/100,avgDays:g("t_day"),yield:g("t_yld")/100};
  if(Object.values(n).some(v=>!(v>0))||n.rejection>=1||n.completion>1||n.yield>1){toast("Enter valid targets");return;}
  TARGET=n;try{localStorage.setItem(TKEY,JSON.stringify(n));}catch(e){}m.remove();toast("KPI targets updated");render();};};
function modal(html){const m=document.createElement("div");m.className="modal-bg";m.innerHTML=`<div class="modal">${html}</div>`;document.body.appendChild(m);
 m.addEventListener("click",e=>{if(e.target===m||e.target.closest("[data-x]"))m.remove();});return m;}

/* ================================================================ SIGN-IN */
const ROLES=[["manager","layout-dashboard","Office","Operations Manager or Collection Coordinator"],["vendor","tractor","Vendor","Farm, factory or market"],["driver","truck","Collection","Pickup drivers"],["worker","factory","Plant","Receiving & processing staff"]];
const RTXT={manager:["roleManager","roleManagerD"],vendor:["roleVendor","roleVendorD"],driver:["roleDriver","roleDriverD"],worker:["roleWorker","roleWorkerD"]};
function accounts(r){if(r==="vendor")return db.Vendor.map(v=>[v.VendorID,v.VendorName+" — "+v.Location]);
 const roles={driver:["Collection Employee / Driver"],worker:["Receiving Employee","Processing Employee"],manager:["Operations Manager","Collection Coordinator"]}[r];
 return db.Employee.filter(e=>roles.includes(e.Role)).map(e=>[e.EmployeeID,e.EmployeeName+" — "+e.Role]);}
VIEWS.signin=p=>{const r=p.role||"manager";
 return `<div class="signin">
 <section class="si-form">
  <div class="si-top"><button class="btn sec sm" onclick="BM.lang()">${ic("languages",15)} ${S.lang==="en"?"العربية":"English"}</button></div>
  <div class="si-card">
   <img class="logo-img" src="${LOGO_FULL}" alt="Baramouda – For Sustainable Solutions" onerror="this.style.display='none'">
   <h2>${t("signIn")}</h2>
   <div class="lbl">${t("workspace")}</div>
   <div class="ws">${ROLES.map(([id,i])=>`<button class="${r===id?"on":""}" onclick="BM.go('signin',{role:'${id}'})"><span class="ib">${ic(i,19)}</span><span><b>${t(RTXT[id][0])}</b><span>${t(RTXT[id][1])}</span></span></button>`).join("")}</div>
   <label class="lbl" for="acc">${t("account")}</label>
   <select class="in" id="acc"><option value="">${t("chooseAcc")}</option>${accounts(r).map(([id,n])=>`<option value="${id}">${esc(n)}</option>`).join("")}</select>
   <button class="btn" onclick="BM.login('${r}')">${t("cont")} ${ic("arrow-right",17).replace('class="i"','class="i flip"')}</button>
   <div class="si-reg"><span>${t("regQ")}</span><button class="btn sec" onclick="BM.go('vendorRegister',{})">${ic("tractor",16)} ${t("regBtn")}</button></div>
  </div>
 </section></div>`;};
BM.login=r=>{const v=document.getElementById("acc").value;if(!v){toast(t("chooseAcc"));return;}S.role=r;S.uid=v;go(r+"Home",{});};

VIEWS.vendorRegister=p=>{const sel=p.sel||[];const a=x=>esc((p.f||{})[x]||"");
 return `<div class="signin"><section class="si-form"><div class="si-top"><button class="btn sec sm" onclick="BM.go('signin',{role:'vendor'})">${ic("arrow-left",15).replace('class="i"','class="i flip"')} ${t("back")}</button><span class="sp"></span><button class="btn sec sm" onclick="BM.lang()">${ic("languages",15)} ${S.lang==="en"?"العربية":"English"}</button></div>
 <div class="si-card reg"><img class="logo-img" src="${LOGO_FULL}" alt="Baramouda" onerror="this.style.display='none'">
 <h2>${t("regTitle")}</h2><p class="mut" style="margin:-6px 0 6px">${t("regSub")}</p>
 <label class="lbl">${t("regName")} *</label><input class="in" id="rg_n" value="${a("n")}" placeholder="${t("regNameP")}">
 <label class="lbl">${t("regLoc")} *</label><input class="in" id="rg_l" value="${a("l")}" placeholder="${t("regLocP")}">
 <label class="lbl">${t("regContact")} *</label><input class="in" id="rg_c" value="${a("c")}">
 <label class="lbl">${t("regPhone")} *</label><input class="in" id="rg_p" type="tel" inputmode="tel" value="${a("p")}" placeholder="01xxxxxxxxx">
 <label class="lbl">${t("regEmail")}</label><input class="in" id="rg_e" type="email" value="${a("e")}">
 <label class="lbl">${t("regWaste")}</label>
 <div class="pics sm">${db.WasteType.map(w=>`<button class="pic-t ${sel.includes(w.WasteTypeID)?"on":""}" onclick="BM.rgTog('${w.WasteTypeID}')">${pic(w.WasteTypeID)}${esc(wtName(w.WasteTypeID))}</button>`).join("")}</div>
 <button class="btn" onclick="BM.register()">${ic("check",17)} ${t("regBtnGo")}</button></div></section></div>`;};
BM.rgKeep=()=>{S.p.f={n:rgv("n"),l:rgv("l"),c:rgv("c"),p:rgv("p"),e:rgv("e")};};
const rgv=k=>{const el=document.getElementById("rg_"+k);return el?el.value.trim():"";};
BM.rgTog=id=>{BM.rgKeep();keepY(()=>{const s=S.p.sel=S.p.sel||[];const i=s.indexOf(id);i>=0?s.splice(i,1):s.push(id);});};
BM.register=()=>{BM.rgKeep();const f=S.p.f;
 if(!f.n||!f.l||!f.c||!f.p){toast(t("regNeed"));return;}
 if(!/^0?1[0125]\d{8}$/.test(f.p.replace(/\s|-/g,""))){toast(t("regBadPhone"));return;}
 if(db.Vendor.some(v=>v.Phone.replace(/\s|-/g,"")===f.p.replace(/\s|-/g,""))){toast(t("regExists"));return;}
 const vid=nextId("Vendor","VendorID","V",3);
 db.Vendor.push({VendorID:vid,VendorName:f.n,Location:f.l,ContactName:f.c,Phone:f.p,Email:f.e||"",RegisteredDate:today(),WasteTypesOffered:(S.p.sel||[]).slice()});
 save();S.role="vendor";S.uid=vid;go("vendorHome",{});toast(t("regDone")+" · "+vid);};

/* ================================================================ FIELD APP SHELL */
function fshell(tabs,active,body){
 const name=S.role==="vendor"?V(S.uid).VendorName:E(S.uid).EmployeeName;
 const sub=S.role==="vendor"?V(S.uid).Location:E(S.uid).Role;
 return `<div class="fapp"><div class="fcol">
 <header class="fhead"><div class="row"><span class="logo">${mark()}<span><b>Baramouda</b></span></span><span class="sp"></span>
  <button class="hb2" onclick="BM.lang()">${ic("languages",15)} ${S.lang==="en"?"عربي":"EN"}</button>
  <button class="hb2" onclick="BM.logout()" aria-label="${t("signOut")}">${ic("log-out",15)}</button></div>
  <div class="fhello"><span class="av lg">${initials(name)}</span><span><b>${esc(name)}</b><span>${esc(sub)}</span></span></div></header>
 <main class="fbody">${body}</main>
 <nav class="tabbar">${tabs.map(([v,i,l])=>`<button class="${active===v?"on":""}" onclick="BM.go('${v}',{})">${ic(i,22)}${t(l)}</button>`).join("")}</nav>
 </div></div>`;}
const back=v=>`<button class="back" onclick="BM.go('${v}',{})" aria-label="${t("back")}">${ic("arrow-left",20).replace('class="i"','class="i flip"')}</button>`;
const pic=id=>`<span class="pic">${WT_IC[id]||"♻️"}</span>`;
function qty(id,val){return `<div class="qty"><button onclick="BM.step('${id}',-50)" aria-label="minus 50">−</button><input id="${id}" type="number" inputmode="numeric" min="0" step="50" value="${val==null?"":val}" placeholder="0"><button onclick="BM.step('${id}',50)" aria-label="plus 50">+</button></div><div class="unit">${t("kg")}</div>`;}
BM.step=(id,d)=>{const i=document.getElementById(id);i.value=Math.max(0,(Number(i.value)||0)+d);};
function keepY(fn){const y=window.scrollY;fn();render();window.scrollTo(0,y);}

/* ---------------- VENDOR ---------------- */
const VT=[["vendorHome","house","tHome"],["vendorRequest","plus","tNew"],["vendorMine","clipboard-list","tMine"],["vendorDash","chart-column","tDash"]];
VIEWS.vendorHome=()=>{const mine=db.Collection.filter(c=>c.VendorID_FK===S.uid);
 const open=mine.filter(c=>["Requested","Scheduled","Collected"].includes(c.CollectionStatus)).length;
 const kg=sum(db.CollectionWaste.filter(l=>mine.some(c=>c.CollectionID===l.CollectionID_FK)),l=>l.AcceptedQuantity);
 const last=mine.slice().sort((a,b)=>b.RequestDate.localeCompare(a.RequestDate))[0];
 return fshell(VT,"vendorHome",`
 <div class="stats3"><div><b>${open}</b><span>${t("open")}</span></div><div><b>${mine.filter(c=>c.CollectionStatus==="Delivered").length}</b><span>${t("received")}</span></div><div><b>${(kg/1000).toFixed(1)}t</b><span>${t("kgTotal")}</span></div></div>
 <button class="act main" onclick="BM.go('vendorRequest',{sel:[]})"><span class="ib">${ic("truck",30)}</span><span><b>${t("vReq")}</b><span>${t("vReqD")}</span></span></button>
 <button class="act" onclick="BM.go('vendorMine',{})"><span class="ib">${ic("clipboard-list",28)}</span><span><b>${t("vMine")}</b><span>${t("vMineD")}</span></span>${open?`<span class="cnt">${open}</span>`:`<span class="chev">${ic("chevron-right",20).replace('class="i"','class="i flip"')}</span>`}</button>
 ${last?`<div class="sec-h">${t("vMine")}</div>${vCard(last)}`:""}`);};
VIEWS.vendorRequest=p=>{const sel=p.sel||[];
 return fshell(VT,"vendorRequest",`<div class="ftitle">${back("vendorHome")}<h2>${t("vWhat")}</h2></div><p class="fsub">${t("vWhatD")}</p>
 <div class="pics">${db.WasteType.map(w=>`<button class="pic-t ${sel.includes(w.WasteTypeID)?"on":""}" onclick="BM.vTog('${w.WasteTypeID}')">${pic(w.WasteTypeID)}${esc(wtName(w.WasteTypeID))}${S.lang==="ar"?`<small>${esc(w.WasteTypeName)}</small>`:""}</button>`).join("")}</div>
 <button class="fbtn sticky" ${sel.length?"":"disabled"} onclick="BM.go('vendorDetails',{sel:${JSON.stringify(sel).replace(/"/g,"'")}})">${t("vNext")}${sel.length?` (${sel.length})`:""} ${ic("arrow-right",20).replace('class="i"','class="i flip"')}</button>`);};
VIEWS.vendorDetails=p=>{const sel=p.sel||[];if(!sel.length)return VIEWS.vendorRequest({});const est=p.est||{};const d=p.date||addDays(today(),2);
 const chips=[[1,t("vTomorrow")],[3,t("vIn3")],[7,t("vNextWeek")]];
 return fshell(VT,"vendorRequest",`<div class="ftitle"><button class="back" onclick="BM.go('vendorRequest',{sel:${JSON.stringify(sel).replace(/"/g,"'")}})" aria-label="${t("back")}">${ic("arrow-left",20).replace('class="i"','class="i flip"')}</button><h2>${t("vDetails")}</h2></div><p class="fsub">${t("vDetailsD")}</p>
 <div class="fc"><p style="font-weight:700;margin:0 0 10px">${ic("calendar",18)} ${t("vDate")}</p>
  <div class="f3" style="margin-bottom:10px">${chips.map(([n,l])=>`<button class="fbtn ${d===addDays(today(),n)?"":"sec"}" onclick="BM.vDate(${n})">${l}</button>`).join("")}</div>
  <input class="in big-in" type="date" id="vdate" min="${addDays(today(),1)}" value="${d}" onchange="BM.vKeep()"></div>
 ${sel.map(w=>`<div class="fc"><ul class="wl" style="margin:0"><li style="border:0;padding-top:0">${pic(w)}<b style="margin:0;font-size:17px">${esc(wtName(w))}</b></li></ul>
  <p style="font-weight:700;margin:6px 0 0">${t("vEst")}</p>${qty("est_"+w,est[w]==null?null:est[w])}</div>`).join("")}
 <button class="fbtn sticky" onclick="BM.vSend()">${ic("check",22)} ${t("vSend")}</button>`);};
BM.vKeep=()=>{const p=S.p;p.est=p.est||{};(p.sel||[]).forEach(w=>{const el=document.getElementById("est_"+w);if(el&&el.value!=="")p.est[w]=Number(el.value);});const dv=document.getElementById("vdate");if(dv)p.date=dv.value;};
BM.vDate=n=>{BM.vKeep();S.p.date=addDays(today(),n);keepY(()=>{});};
BM.vTog=id=>keepY(()=>{const s=S.p.sel=S.p.sel||[];const i=s.indexOf(id);i>=0?s.splice(i,1):s.push(id);});
BM.vSend=()=>{const sel=S.p.sel||[];if(!sel.length)return;BM.vKeep();const est=S.p.est||{},d=S.p.date;
 if(sel.some(w=>!(est[w]>0))){toast(t("vNeedKg"));return;}
 if(!d||d<addDays(today(),1)){toast(t("vNeedDate"));return;}
 const cid=nextId("Collection","CollectionID","C",3);
 db.Collection.push({CollectionID:cid,VendorID_FK:S.uid,EmployeeID_FK:null,RequestDate:today(),CollectionDate:null,CollectionStatus:"Requested",RejectionReason:null,PreferredDate:d});
 sel.forEach(w=>db.CollectionWaste.push({CollectionWasteID:nextId("CollectionWaste","CollectionWasteID","CW",3),CollectionID_FK:cid,WasteTypeID_FK:w,BatchID_FK:null,ActualQuantity:null,AcceptedQuantity:null,IntakeStatus:"Pending",EstimatedQuantity:est[w]}));
 save();go("vendorSent",{cid});};
VIEWS.vendorSent=p=>fshell(VT,"vendorRequest",`<div class="done"><div class="big">${ic("circle-check",44)}</div><h2>${t("vSent")}</h2><p class="mut">${t("vSentD")}</p><div class="ref">${esc(p.cid)}</div><p class="mut">${t("vSentD2")}</p></div>
 <button class="fbtn" onclick="BM.go('vendorMine',{})">${ic("clipboard-list",20)} ${t("vMine")}</button><button class="fbtn sec" onclick="BM.go('vendorHome',{})">${t("tHome")}</button>`);
function vSteps(c){const s=c.CollectionStatus;
 if(/^Rejected/.test(s))return `<div class="steps two"><div class="on"><div class="d">${ic("check",15)}</div>${t("stSent")}</div><div class="bad"><div class="d">${ic("x",15)}</div>${t("stRejected")}</div></div>`;
 const lv={"Requested":1,"Scheduled":2,"Collected":3,"Delivered":4}[s]||1;
 return `<div class="steps">${[["inbox","stSent"],["calendar","stSched"],["truck","stCollected"],["factory","stDone"]].map(([i,k],n)=>`<div class="${n<lv?"on":""}"><div class="d">${n<lv?ic("check",15):ic(i,15)}</div>${t(k)}</div>`).join("")}</div>`;}
function vCard(c){const L=linesOf(c.CollectionID);const acc=sum(L,l=>l.AcceptedQuantity);
 return `<div class="fc"><div class="fc-h"><span class="id">${c.CollectionID}</span>${st(c.CollectionStatus)}</div>
 <div class="meta"><span>${ic("calendar",14)} ${fmtD(c.RequestDate)}</span>${c.CollectionStatus==="Requested"&&c.PreferredDate?`<span>${ic("calendar",14)} ${t("wantedOn")} ${fmtD(c.PreferredDate)}</span>`:""}${c.CollectionStatus==="Scheduled"&&c.CollectionDate?`<span>${ic("truck",14)} ${t("pickupOn")} ${fmtD(c.CollectionDate)}</span>`:""}${c.EmployeeID_FK?`<span>${ic("truck",14)} ${esc(E(c.EmployeeID_FK).EmployeeName)}</span>`:""}</div>
 ${vSteps(c)}<ul class="wl">${L.map(l=>`<li>${pic(l.WasteTypeID_FK)}<span>${esc(wtName(l.WasteTypeID_FK))}</span><b>${l.AcceptedQuantity!=null?n0(l.AcceptedQuantity)+" "+t("kg"):l.ActualQuantity!=null?n0(l.ActualQuantity)+" "+t("kg"):l.EstimatedQuantity?"~"+n0(l.EstimatedQuantity)+" "+t("kg"):""}</b></li>`).join("")}</ul>
 ${c.CollectionStatus==="Delivered"&&acc?`<div class="okline">${ic("circle-check",17)} ${n0(acc)} ${t("kgReceived")}</div>`:""}
 ${c.RejectionReason?`<div class="reason">${ic("circle-x",17)} ${esc(c.RejectionReason)}</div>`:""}</div>`;}
VIEWS.vendorMine=()=>{const mine=db.Collection.filter(c=>c.VendorID_FK===S.uid).sort((a,b)=>b.RequestDate.localeCompare(a.RequestDate));
 return fshell(VT,"vendorMine",`<div class="ftitle"><h2>${t("vMine")}</h2></div>${mine.length?mine.map(vCard).join(""):`<p class="mut">${t("vNone")}</p>`}`);};

/* ---------------- DRIVER ---------------- */
const DT=[["driverHome","truck","tPickups"],["driverHistory","clipboard-list","tHistory"],["driverDash","chart-column","tDash"]];
VIEWS.driverHome=()=>{const mine=db.Collection.filter(c=>c.EmployeeID_FK===S.uid&&c.CollectionStatus==="Scheduled");
 const all=db.Collection.filter(c=>c.EmployeeID_FK===S.uid);
 return fshell(DT,"driverHome",`<div class="stats3"><div><b>${mine.length}</b><span>${t("today")}</span></div><div><b>${all.filter(c=>["Collected","Delivered"].includes(c.CollectionStatus)).length}</b><span>${t("done")}</span></div><div><b>${(sum(db.CollectionWaste.filter(l=>all.some(c=>c.CollectionID===l.CollectionID_FK)),l=>l.ActualQuantity)/1000).toFixed(1)}t</b><span>${t("kgTotal")}</span></div></div>
 <div class="ftitle"><h2>${t("dToday")}</h2></div>
 ${mine.length?mine.map(c=>{const v=V(c.VendorID_FK);return `<div class="fc"><div class="fc-h"><span class="id">${c.CollectionID}</span>${st(c.CollectionStatus)}</div>
  <h3>${esc(v.VendorName)}</h3><div class="meta"><span>${ic("map-pin",14)} ${esc(v.Location)}</span><span>${ic("user",14)} ${esc(v.ContactName)}</span><span>${ic("phone",14)} ${esc(v.Phone)}</span>${c.CollectionDate?`<span>${ic("calendar",14)} ${t("pickupOn")} ${fmtD(c.CollectionDate)}</span>`:""}</div>
  <ul class="wl">${linesOf(c.CollectionID).map(l=>`<li>${pic(l.WasteTypeID_FK)}<span>${esc(wtName(l.WasteTypeID_FK))}</span>${l.EstimatedQuantity?`<b>~${n0(l.EstimatedQuantity)} ${t("kg")}</b>`:""}</li>`).join("")}</ul>
  <button class="fbtn" onclick="BM.dCollect('${c.CollectionID}')">${ic("truck",22)} ${t("dPicked")}</button>
  <div class="f2"><a class="fbtn sec" href="tel:${esc(v.Phone)}">${ic("phone",20)} ${t("dCall")}</a><button class="fbtn dan" onclick="BM.go('driverCant',{cid:'${c.CollectionID}'})">${ic("x",20)} ${t("dCant")}</button></div></div>`;}).join("")
 :`<div class="fc" style="text-align:center;padding:28px">${ic("badge-check",40)}<p style="font-size:17px;font-weight:600;margin:10px 0 0">${t("dNone")}</p></div>`}`);};
VIEWS.driverHistory=()=>{const done=db.Collection.filter(c=>c.EmployeeID_FK===S.uid&&c.CollectionStatus!=="Scheduled").sort((a,b)=>String(b.CollectionDate||b.RequestDate).localeCompare(String(a.CollectionDate||a.RequestDate)));
 return fshell(DT,"driverHistory",`<div class="ftitle"><h2>${t("dHistory")}</h2></div>${done.map(c=>`<div class="fc"><div class="fc-h"><span class="id">${c.CollectionID}</span>${st(c.CollectionStatus)}</div><h3>${esc(V(c.VendorID_FK).VendorName)}</h3><div class="meta"><span>${ic("calendar",14)} ${fmtD(c.CollectionDate||c.RequestDate)}</span><span>${ic("weight",14)} ${n0(sum(linesOf(c.CollectionID),l=>l.ActualQuantity)||null)} ${t("kg")}</span></div></div>`).join("")}`);};
BM.dCollect=cid=>{const c=C(cid);c.CollectionStatus="Collected";c.CollectionDate=today();save();toast(t("dOnWay"));go("driverHome",{});};
VIEWS.driverKg=p=>{const c=C(p.cid);
 return fshell(DT,"driverHome",`<div class="ftitle">${back("driverHome")}<h2>${t("dEnterKg")}</h2></div><p class="fsub">${c.CollectionID} · ${esc(V(c.VendorID_FK).VendorName)}</p>
 ${linesOf(p.cid).map(l=>`<div class="fc"><ul class="wl" style="margin:0"><li style="border:0;padding-top:0">${pic(l.WasteTypeID_FK)}<b style="margin:0;font-size:17px">${esc(wtName(l.WasteTypeID_FK))}</b></li></ul>${qty("q_"+l.CollectionWasteID,l.ActualQuantity)}</div>`).join("")}
 <button class="fbtn" onclick="BM.dDeliver('${p.cid}')">${ic("factory",22)} ${t("dDeliver")}</button>`);};
BM.dDeliver=cid=>{const L=linesOf(cid);if(L.some(l=>!(Number(document.getElementById("q_"+l.CollectionWasteID).value)>0))){toast(t("dEnterKg"));return;}
 L.forEach(l=>{l.ActualQuantity=Number(document.getElementById("q_"+l.CollectionWasteID).value);l.IntakeStatus="Pending";l.AcceptedQuantity=null;});
 const c=C(cid);c.CollectionStatus="Delivered";c.CollectionDate=today();save();toast(t("dSaved"));go("driverHome",{});};
VIEWS.driverCant=p=>fshell(DT,"driverHome",`<div class="ftitle">${back("driverHome")}<h2>${t("dWhy")}</h2></div><p class="fsub">${esc(p.cid)} · ${esc(V(C(p.cid).VendorID_FK).VendorName)}</p>
 <div class="picks">${["r1","r2","r3","r4","r5"].map(k=>`<button class="${p.r===k?"on":""}" onclick="BM.go('driverCant',{cid:'${p.cid}',r:'${k}'})"><span class="rb"></span>${t(k)}</button>`).join("")}</div>
 <button class="fbtn" style="background:var(--r)" ${p.r?"":"disabled"} onclick="BM.dReject('${p.cid}','${p.r||""}')">${t("dSave")}</button>`);
BM.dReject=(cid,r)=>{if(!r)return;const c=C(cid);c.CollectionStatus="Rejected - On Site";c.RejectionReason=I18N.en[r];linesOf(cid).forEach(l=>l.IntakeStatus="Rejected");save();toast(t("dSaved"));go("driverHome",{});};

/* ---------------- PLANT WORKER ---------------- */
const isProc=()=>{const e=byId("Employee","EmployeeID",S.uid);return !!e&&e.Role==="Processing Employee";};
const wtb=()=>isProc()?[["workerHome","house","tHome"],["workerBatches","boxes","tBatches"],["workerDash","chart-column","tDash"]]:[["workerHome","house","tHome"],["workerReceive","inbox","tIntake"],["workerDash","chart-column","tDash"]];
VIEWS.workerHome=()=>{const act=db.ProcessingBatch.filter(b=>b.ProcessingStatus!=="Completed");const P=pendingIntake().length,R=readyLines();
 if(!isProc()){const td=db.CollectionWaste.filter(l=>l.IntakeStatus!=="Pending"&&l.AcceptedQuantity!=null);
  return fshell(wtb(),"workerHome",`<div class="stats3"><div><b>${P}</b><span>${t("waiting")}</span></div><div><b>${R.length}</b><span>${t("ready")}</span></div><div><b>${n0(Math.round(sum(R,l=>l.AcceptedQuantity)))}</b><span>${t("kg")}</span></div></div>
 <button class="act main" onclick="BM.go('workerReceive',{})"><span class="ib">${ic("inbox",30)}</span><span><b>${t("wReceive")}</b><span>${t("wReceiveD")}</span></span>${P?`<span class="cnt">${P}</span>`:""}</button>`);}
 const iss=act.filter(b=>b.ProcessingStatus==="Issue").length;
 return fshell(wtb(),"workerHome",`<div class="stats3"><div><b>${R.length}</b><span>${t("ready")}</span></div><div><b>${act.length}</b><span>${t("running")}</span></div><div><b>${iss}</b><span>${t("wIssues")}</span></div></div>
 <button class="act main" onclick="BM.go('workerNew',{sel:[]})"><span class="ib">${ic("play",28)}</span><span><b>${t("wNewBatch")}</b><span>${R.length} ${t("readyD")}</span></span>${R.length?`<span class="cnt">${R.length}</span>`:""}</button>
 <button class="act amber" onclick="BM.go('workerBatches',{})"><span class="ib">${ic("boxes",28)}</span><span><b>${t("wBatches")}</b><span>${t("wBatchesD")}</span></span>${act.length?`<span class="cnt">${act.length}</span>`:""}</button>`);};
VIEWS.workerReceive=p=>{const A=arriving();
 if(p.cid)return VIEWS.workerCheck(p);
 return fshell(wtb(),"workerReceive",`<div class="ftitle"><h2>${t("wArriving")}</h2></div>
 ${A.length?A.map(c=>{const v=V(c.VendorID_FK);return `<div class="fc"><div class="fc-h"><span class="id">${c.CollectionID}</span>${st(c.CollectionStatus)}</div>
  <h3>${esc(v.VendorName)}</h3><div class="meta"><span>${ic("truck",14)} ${esc(E(c.EmployeeID_FK).EmployeeName)}</span><span>${ic("calendar",14)} ${fmtD(c.CollectionDate)}</span></div>
  <ul class="wl">${linesOf(c.CollectionID).map(l=>`<li>${pic(l.WasteTypeID_FK)}<span>${esc(wtName(l.WasteTypeID_FK))}</span></li>`).join("")}</ul>
  <button class="fbtn" onclick="BM.go('workerReceive',{cid:'${c.CollectionID}',m:{}})">${ic("check",22)} ${t("wConfirm")}</button></div>`;}).join("")
 :`<div class="fc" style="text-align:center;padding:28px">${ic("badge-check",40)}<p style="font-size:17px;font-weight:600;margin:10px 0 0">${t("wNoneRecv")}</p></div>`}`);};
VIEWS.workerCheck=p=>{const c=C(p.cid),m=p.m||{};const L=linesOf(p.cid);
 return fshell(wtb(),"workerReceive",`<div class="ftitle">${back("workerReceive")}<h2>${t("wWeighCheck")}</h2></div><p class="fsub">${c.CollectionID} · ${esc(V(c.VendorID_FK).VendorName)}</p>
 ${L.map(l=>{const k=l.CollectionWasteID,md=m[k]||"";return `<div class="fc"><ul class="wl" style="margin:0"><li style="border:0;padding-top:0">${pic(l.WasteTypeID_FK)}<b style="margin:0;font-size:17px">${esc(wtName(l.WasteTypeID_FK))}</b></li></ul>
  <p style="font-weight:700;margin:6px 0 0">1 · ${t("wWeigh")}${l.EstimatedQuantity?` <span class="mut" style="font-weight:500">(${t("vendorSaid")} ~${n0(l.EstimatedQuantity)} ${t("kg")})</span>`:""}</p>${qty("w_"+k,null)}
  <p style="font-weight:700;margin:12px 0 6px">2 · ${t("wInspect")}</p>
  <div class="f3">${[["all","check","",t("wAllGood")],["part","triangle-alert","warn",t("wPart")],["none","x","dan",t("wReject")]].map(([v,i,cl,lb])=>`<button class="fbtn ${md===v?cl||"":"sec"}" onclick="BM.wMode('${k}','${v}')">${ic(i,18)} ${lb}</button>`).join("")}</div>
  ${md==="part"?`<p style="font-weight:700;margin:12px 0 0">${t("wGoodKg")}</p>${qty("g_"+k,null)}`:""}</div>`;}).join("")}
 <button class="fbtn sticky" onclick="BM.wSaveIntake('${p.cid}')">${ic("factory",22)} ${t("wSendProc")}</button>`);};
function keepW(){document.querySelectorAll("input[id^='w_'],input[id^='g_']").forEach(e=>{S.p.v=S.p.v||{};S.p.v[e.id]=e.value;});}
BM.wMode=(k,v)=>{keepW();keepY(()=>{S.p.m=S.p.m||{};S.p.m[k]=v;});setTimeout(()=>{const V2=S.p.v||{};Object.keys(V2).forEach(id=>{const e=document.getElementById(id);if(e)e.value=V2[id];});},0);};
BM.wSaveIntake=cid=>{const L=linesOf(cid),m=S.p.m||{};const out=[];
 for(const l of L){const k=l.CollectionWasteID,w=Number((document.getElementById("w_"+k)||{}).value);
  if(!(w>0)){toast(t("wNeedKg"));return;} if(!m[k]){toast(t("wNeedCheck"));return;}
  let a=m[k]==="all"?w:m[k]==="none"?0:Number((document.getElementById("g_"+k)||{}).value);
  if(m[k]==="part"&&!(a>0&&a<w)){toast("1 – "+(w-1)+" "+t("kg"));return;} out.push([l,w,a]);}
 out.forEach(([l,w,a])=>{l.ActualQuantity=w;l.AcceptedQuantity=a;l.IntakeStatus=a===w?"Accepted":a===0?"Rejected":"Partially Accepted";});
 C(cid).CollectionStatus="Delivered";save();toast(t("wSentProc"));go("workerReceive",{});};
VIEWS.workerBatches=()=>{const act=db.ProcessingBatch.filter(b=>b.ProcessingStatus!=="Completed");
 return fshell(wtb(),"workerBatches",`<div class="ftitle"><h2>${t("wActive")}</h2></div>
 ${act.map(b=>{const L=db.CollectionWaste.filter(l=>l.BatchID_FK===b.BatchID);return `<div class="fc"><div class="fc-h"><span class="id" style="font-size:17px">${b.BatchID}</span>${st(b.ProcessingStatus)}</div>
  <div class="meta"><span>${ic("calendar",14)} ${t(b.ProcessingStatus==="Planned"?"wPlannedFor":"wStarted")} ${fmtD(b.StartDate)}</span>${b.QuantityProcessed?`<span>${ic("weight",14)} ${n0(b.QuantityProcessed)} ${t("wInBatch")}</span>`:""}</div>
  ${L.length?`<ul class="wl">${L.map(l=>`<li>${pic(l.WasteTypeID_FK)}<span>${esc(wtName(l.WasteTypeID_FK))}</span><b>${n0(l.AcceptedQuantity)}</b></li>`).join("")}</ul>`:""}
  ${b.ProcessingIssue?(b.ProcessingStatus==="Issue"?`<div class="reason">${ic("triangle-alert",17)} ${esc(b.ProcessingIssue)}</div>`:`<p class="mut" style="font-size:13px;margin:10px 0 0">${ic("circle-check",14)} ${t("wFixedNote")}: ${esc(b.ProcessingIssue)}</p>`):""}
  ${!b.QuantityProcessed?`<button class="fbtn" onclick="BM.go('workerNew',{sel:[],bid:'${b.BatchID}'})">${ic("play",20)} ${t("wAddStart")}</button>`
  :b.ProcessingStatus==="Issue"?`<button class="fbtn" onclick="BM.wResume('${b.BatchID}')">${ic("play",20)} ${t("wFixed")}</button>`:`<button class="fbtn" onclick="BM.go('workerFinish',{bid:'${b.BatchID}',sel:{}})">${ic("circle-check",22)} ${t("wFinish")}</button><button class="fbtn sec" onclick="BM.go('workerProblem',{bid:'${b.BatchID}'})">${ic("triangle-alert",20)} ${t("wProblem")}</button>`}</div>`;}).join("")}
 <button class="fbtn sec" onclick="BM.go('workerNew',{sel:[]})">${ic("plus",20)} ${t("wNewBatch")}</button>`);};
VIEWS.workerNew=p=>{const R=readyLines(),sel=p.sel||[];const tot=sum(R.filter(l=>sel.includes(l.CollectionWasteID)),l=>l.AcceptedQuantity);
 return fshell(wtb(),"workerBatches",`<div class="ftitle">${back("workerBatches")}<h2>${p.bid?p.bid+" · ":""}${t("wPickLines")}</h2></div>
 ${R.length?`<div class="pics">${R.map(l=>`<button class="pic-t ${sel.includes(l.CollectionWasteID)?"on":""}" onclick="BM.wTog('${l.CollectionWasteID}')">${pic(l.WasteTypeID_FK)}${esc(wtName(l.WasteTypeID_FK))}<small>${n0(l.AcceptedQuantity)} ${t("kg")} · ${esc(V(C(l.CollectionID_FK).VendorID_FK).VendorName)}</small></button>`).join("")}</div>
 <button class="fbtn sticky" ${sel.length?"":"disabled"} onclick="BM.wStart()">${ic("play",20)} ${t("wStart")}${sel.length?` (${n0(tot)} ${t("kg")})`:""}</button>`:`<p class="mut">${t("wNoReady")}</p>`}`);};
BM.wTog=id=>keepY(()=>{const s=S.p.sel=S.p.sel||[];const i=s.indexOf(id);i>=0?s.splice(i,1):s.push(id);});
BM.wStart=()=>{const sel=S.p.sel||[];if(!sel.length)return;let b=S.p.bid?B(S.p.bid):null;
 if(!b||!b.BatchID){b={BatchID:nextId("ProcessingBatch","BatchID","B",3),StartDate:today(),EndDate:null,QuantityProcessed:0,ProcessingStatus:"In Progress",ProcessingIssue:null};db.ProcessingBatch.push(b);}
 else{b.StartDate=today();b.ProcessingStatus="In Progress";}
 sel.forEach(id=>{byId("CollectionWaste","CollectionWasteID",id).BatchID_FK=b.BatchID;});
 b.QuantityProcessed=sum(db.CollectionWaste.filter(l=>l.BatchID_FK===b.BatchID),l=>l.AcceptedQuantity);save();toast(b.BatchID);go("workerBatches",{});};
VIEWS.workerFinish=p=>{const b=B(p.bid),sel=p.sel||{};
 return fshell(wtb(),"workerBatches",`<div class="ftitle">${back("workerBatches")}<h2>${b.BatchID} · ${t("wWhatMade")}</h2></div><p class="fsub">${n0(b.QuantityProcessed)} ${t("wInBatch")}</p>
 <div class="pics">${PRODUCTS.map(x=>`<button class="pic-t ${x.n in sel?"on":""}" onclick="BM.wProd('${x.n}')"><span class="pic">${x.ic}</span>${esc(x.n)}</button>`).join("")}</div>
 ${Object.keys(sel).map((n,i)=>`<div class="fc" style="margin-top:12px"><b>${esc(n)}</b> · ${t("wMadeKg")}${qty("pk"+i,sel[n])}</div>`).join("")}
 <button class="fbtn sticky" ${Object.keys(sel).length?"":"disabled"} onclick="BM.wFinish()">${ic("circle-check",22)} ${t("wSaveFinish")}</button>`);};
function keepKg(){const sel=S.p.sel||{};Object.keys(sel).forEach((n,i)=>{const e=document.getElementById("pk"+i);if(e)sel[n]=e.value===""?null:Number(e.value);});}
BM.wProd=n=>{keepKg();keepY(()=>{const s=S.p.sel=S.p.sel||{};n in s?delete s[n]:s[n]=null;});};
BM.wFinish=()=>{keepKg();const sel=S.p.sel||{},b=B(S.p.bid);if(Object.values(sel).some(v=>!(v>0))){toast(t("wMadeKg"));return;}
 const outKg=Object.values(sel).reduce((a,v)=>a+v,0);if(outKg>b.QuantityProcessed){toast(t("wTooMuch")+" "+n0(b.QuantityProcessed)+" "+t("kg"));return;}
 Object.entries(sel).forEach(([n,kg])=>db.RecycledProduct.push({ProductID:nextId("RecycledProduct","ProductID","P",3),BatchID_FK:b.BatchID,ProductType:n,QuantityProduced:kg,ProductionDate:today(),ProductStatus:"In Storage"}));
 b.EndDate=today();b.ProcessingStatus="Completed";save();toast(b.BatchID+" ✓");go("workerBatches",{});};
VIEWS.workerProblem=p=>fshell(wtb(),"workerBatches",`<div class="ftitle">${back("workerBatches")}<h2>${p.bid} · ${t("wProblem")}</h2></div>
 <div class="picks">${["p1","p2","p3","p4"].map(k=>`<button class="${p.r===k?"on":""}" onclick="BM.go('workerProblem',{bid:'${p.bid}',r:'${k}'})"><span class="rb"></span>${t(k)}</button>`).join("")}</div>
 <button class="fbtn" style="background:var(--r)" ${p.r?"":"disabled"} onclick="BM.wIssue('${p.bid}','${p.r||""}')">${t("dSave")}</button>`);
BM.wResume=bid=>{const b=B(bid);b.ProcessingStatus="In Progress";save();toast(t("dSaved"));go("workerBatches",{});};
BM.wIssue=(bid,r)=>{const b=B(bid);b.ProcessingIssue=I18N.en[r];b.ProcessingStatus="Issue";save();toast(t("dSaved"));go("workerBatches",{});};

/* ================================================================ MANAGER */
const NAV=[["Operations",[["dash","layout-dashboard","Overview"],["requests","inbox","Approvals"],["collections","truck","Collections"],["processing","factory","Processing"],["products","package","Products"]]],
 ["Analytics",[["reports","chart-column","Reports"]]],["Master data",[["vendors","contact","Vendors"],["wastes","recycle","Waste types"],["employees","users","Employees"]]]];
const isCoord=()=>E(S.uid).Role==="Collection Coordinator";
const CNAV=[["Collection desk",[["cdash","layout-dashboard","My desk"],["requests","inbox","Approvals"],["collections","truck","Collections"]]],
 ["Analytics",[["reports","chart-column","Reports"]]],["Master data",[["vendors","contact","Vendors"],["wastes","recycle","Waste types"],["employees","users","Drivers & staff"]]]];
const MNAV=NAV.map(([sec,items])=>[sec,items.filter(x=>x[0]!=="requests")]);
const COORD_REPS=["collection","vendor","employee","monthly","rfm","exceptions"];
const TITLES={cdash:["Collection desk","My desk"],dash:["Operations","Overview"],requests:["Operations","Approvals"],collections:["Operations","Collections"],processing:["Operations","Processing batches"],products:["Operations","Recycled products"],reports:["Analytics","Reports"],vendors:["Master data","Vendors"],wastes:["Master data","Waste types"],employees:["Master data","Employees"]};
VIEWS.managerHome=p=>{const coord=isCoord(),nav=coord?CNAV:MNAV,allowed=nav.flatMap(x=>x[1]).map(x=>x[0]);
 let tab=p.tab||(coord?"cdash":"dash");if(!allowed.includes(tab))tab=allowed[0];if(coord&&tab==="reports"&&p.rep&&!COORD_REPS.includes(p.rep))p={tab:"reports"};
 const me=E(S.uid);const k=kpis();const ex=exceptions().length;
 return `<div class="shell"><aside class="rail">
 <div class="logo">${mark()}<span><b>Baramouda</b><small>Operations</small></span></div>
 <button class="nav-toggle" onclick="this.parentNode.classList.toggle('open')" aria-label="Menu">${ic((nav.flatMap(x=>x[1]).find(x=>x[0]===tab)||[])[1]||"menu",17)}<span>${TITLES[tab][1]}</span>${ic("chevron-down",17)}</button>
 <div class="navlist">${nav.map(([sec,items])=>`<div class="nav-sec">${sec.toUpperCase()}</div>${items.map(([id,i,l])=>`<button class="nav ${tab===id?"on":""}" onclick="BM.go('managerHome',{tab:'${id}'})">${ic(i,18)}<span>${l}</span>${id==="requests"&&k.open?`<span class="cnt">${k.open}</span>`:""}</button>`).join("")}`).join("")}
 ${coord?"":`<button class="nav" onclick="BM.reset()" style="margin-top:8px">${ic("rotate-ccw",18)}<span>Restore sample data</span></button>`}</div>
 <div class="rail-foot"><span class="av">${initials(me.EmployeeName)}</span><span><b>${esc(me.EmployeeName)}</b><span>${esc(me.Role)}</span></span><button class="icon-btn" title="Sign out" onclick="BM.logout()">${ic("log-out",16)}</button></div>
 ${NOTE}
 </aside><div>
 <header class="top"><div><div class="crumb">${TITLES[tab][0]}</div><h1>${TITLES[tab][1]}</h1></div><span class="sp"></span>
  <label class="search">${ic("search",16)}<input class="in" id="gsearch" placeholder="Search collections, vendors…" onkeydown="if(event.key==='Enter')BM.go('managerHome',{tab:'collections',q:this.value})"></label>
  <button class="icon-btn" title="Exceptions" onclick="BM.go('managerHome',{tab:'reports',rep:'exceptions'})">${ic("bell",18)}${ex?`<span class="dot-badge">${ex}</span>`:""}</button>
 </header>
 <main class="page">${(MV[tab]||MV.dash)(p)}</main></div></div>`;};
/* ---------------- PERSONAL DASHBOARDS (field roles) ---------------- */
const MN={en:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],ar:["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"]};
const tons=v=>v>=1000?(v/1000).toFixed(1)+"t":n0(Math.round(v));
function dMeter(icn,title,sub,v,target,higher=true,fmt){const ok=v==null?null:(higher?v>=target:v<=target);const f=fmt||(x=>(x*100).toFixed(0)+"%");
 const w=v==null?0:Math.max(2,Math.min(100,(fmt?Math.min(1,v/(target*2)):v)*100)),tp=fmt?50:target*100;
 return `<div class="fc dm"><div class="dm-h"><span class="ib">${ic(icn,18)}</span><div><b>${title}</b><small>${sub}</small></div></div>
 <div class="dm-v">${v==null?"–":f(v)}${ok!=null?`<span class="st ${ok?"green":"red"}">${t(ok?"dbOk":"dbLow")}</span>`:""}</div>
 <div class="dm-bar"><i class="${ok===false?"bad":""}" style="width:${w.toFixed(0)}%"></i><em style="inset-inline-start:${tp}%"></em></div>
 <div class="dm-t">${t("dbTarget")}: ${f(target)}</div></div>`;}
function dMonths(rows,unit){if(!rows.length)return `<p class="mut">${t("dbNone")}</p>`;const m=Math.max(1,...rows.map(r=>r[1]));
 return `<div class="mb">${rows.map(([k,v])=>`<div><b>${unit==="kg"?tons(v):n0(v)}</b><span style="height:${Math.max(3,v/m*100).toFixed(0)}%"></span><small>${MN[S.lang==="ar"?"ar":"en"][+k.slice(5,7)-1]}</small></div>`).join("")}</div>`;}
function dPbars(rows,cls){const m=Math.max(1,...rows.map(r=>r[1]));return `<div class="hb">${rows.map(r=>`<div class="r"><span>${esc(r[0])}</span><span class="tr"><i class="${cls||""}" style="width:${(r[1]/m*100).toFixed(1)}%"></i></span><b>${r[2]||n0(Math.round(r[1]))}</b></div>`).join("")}</div>`;}
const dSec=(title,body,sub)=>`<div class="fc"><div class="sec-h" style="margin:0 0 ${sub?2:12}px">${title}</div>${sub?`<p class="mut" style="margin:0 0 12px;font-size:13px">${sub}</p>`:""}${body}</div>`;
const byMonth=(arr,df,vf)=>group(arr.filter(x=>df(x)),x=>df(x).slice(0,7),vf).sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);

VIEWS.vendorDash=()=>{const mine=db.Collection.filter(c=>c.VendorID_FK===S.uid),ids=mine.map(c=>c.CollectionID);
 const L=db.CollectionWaste.filter(l=>ids.includes(l.CollectionID_FK)),W=L.filter(l=>l.ActualQuantity!=null);
 const sent=sum(W,l=>l.ActualQuantity),acc=sum(W,l=>l.AcceptedQuantity);
 const bids=[...new Set(L.map(l=>l.BatchID_FK).filter(Boolean))];const prods=[...new Set(db.RecycledProduct.filter(p=>bids.includes(p.BatchID_FK)).map(p=>p.ProductType))];
 const mon=byMonth(W,l=>(C(l.CollectionID_FK).CollectionDate||C(l.CollectionID_FK).RequestDate),l=>l.AcceptedQuantity);
 return fshell(VT,"vendorDash",`<div class="ftitle"><h2>${t("dbVendor")}</h2></div>
 <div class="stats3"><div><b>${tons(sent)}</b><span>${t("dbSent")}</span></div><div><b>${tons(acc)}</b><span>${t("dbAcc")}</span></div><div><b>${mine.length}</b><span>${t("dbReqs")}</span></div></div>
 ${dMeter("badge-check",t("dbQuality"),t("dbQualityD"),sent?acc/sent:null,1-TARGET.rejection)}
 ${dSec(t("dbMonth"),dMonths(mon,"kg"))}
 ${dSec(t("dbByType"),W.length?dPbars(group(W,l=>wtName(l.WasteTypeID_FK),l=>l.AcceptedQuantity).sort((a,b)=>b[1]-a[1])):`<p class="mut">${t("dbNone")}</p>`)}
 ${dSec(t("dbMadeInto"),prods.length?`<div class="chips">${prods.map(p=>`<span>${ic("package",16)} ${esc(p)}</span>`).join("")}</div>`:`<p class="mut">${t("dbNone")}</p>`,t("dbMadeIntoD"))}`);};

VIEWS.driverDash=()=>{const all=db.Collection.filter(c=>c.EmployeeID_FK===S.uid);
 const done=all.filter(c=>["Collected","Delivered"].includes(c.CollectionStatus)),cant=all.filter(c=>c.CollectionStatus==="Rejected - On Site");
 const kg=sum(db.CollectionWaste.filter(l=>done.some(c=>c.CollectionID===l.CollectionID_FK)),l=>l.ActualQuantity);
 const nx=all.filter(c=>c.CollectionStatus==="Scheduled").sort((a,b)=>String(a.CollectionDate).localeCompare(String(b.CollectionDate)))[0];
 const tries=done.length+cant.length;
 return fshell(DT,"driverDash",`<div class="ftitle"><h2>${t("dbDriver")}</h2></div>
 <div class="stats3"><div><b>${done.length}</b><span>${t("dbDone")}</span></div><div><b>${tons(kg)}</b><span>${t("dbKgCol")}</span></div><div><b>${cant.length}</b><span>${t("dbCant")}</span></div></div>
 ${dMeter("truck",t("dbSuccess"),t("dbSuccessD"),tries?done.length/tries:null,.9)}
 <div class="fc"><div class="sec-h" style="margin:0 0 8px">${t("dbNext")}</div>${nx?`<h3 style="margin:0">${esc(V(nx.VendorID_FK).VendorName)}</h3><div class="meta"><span>${ic("calendar",14)} ${fmtD(nx.CollectionDate)}</span><span>${ic("map-pin",14)} ${esc(V(nx.VendorID_FK).Location)}</span></div>`:`<p class="mut" style="margin:0">${t("dbNoNext")}</p>`}</div>
 ${dSec(t("dbPerMonth"),dMonths(byMonth(done,c=>c.CollectionDate||c.RequestDate,()=>1)))}
 ${dSec(t("dbTopV"),done.length?dPbars(group(done,c=>V(c.VendorID_FK).VendorName,()=>1).sort((a,b)=>b[1]-a[1]).slice(0,5)):`<p class="mut">${t("dbNone")}</p>`)}`);};

VIEWS.workerDash=()=>{
 if(!isProc()){const W=db.CollectionWaste.filter(l=>l.ActualQuantity!=null&&l.AcceptedQuantity!=null);
  const wt=sum(W,l=>l.ActualQuantity),ac=sum(W,l=>l.AcceptedQuantity);const loads=new Set(W.map(l=>l.CollectionID_FK)).size;
  const rej=group(W,l=>wtName(l.WasteTypeID_FK),l=>l.ActualQuantity-l.AcceptedQuantity).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const mon=byMonth(W,l=>C(l.CollectionID_FK).CollectionDate,l=>l.ActualQuantity);
  return fshell(wtb(),"workerDash",`<div class="ftitle"><h2>${t("dbRecv")}</h2></div>
 <div class="stats3"><div><b>${loads}</b><span>${t("dbLoads")}</span></div><div><b>${tons(wt)}</b><span>${t("dbWeighed")}</span></div><div><b>${arriving().length}</b><span>${t("dbWaiting")}</span></div></div>
 ${dMeter("scale",t("dbAccRate"),t("dbAccRateD"),wt?ac/wt:null,1-TARGET.rejection)}
 ${dSec(t("dbMonth"),dMonths(mon,"kg"))}
 ${dSec(t("dbRejType"),rej.length?dPbars(rej,"bad"):`<p class="mut">${t("dbNone")}</p>`)}`);}
 const B=db.ProcessingBatch,done=B.filter(b=>b.ProcessingStatus==="Completed"),run=B.filter(b=>b.ProcessingStatus!=="Completed");
 const pin=sum(done,b=>b.QuantityProcessed),pout=sum(done,b=>outOf(b.BatchID));const ds=done.map(daysOf).filter(d=>d!=null);
 const avgD=ds.length?ds.reduce((a,b)=>a+b,0)/ds.length:null;
 const rec=done.slice().sort((a,b)=>String(b.EndDate).localeCompare(String(a.EndDate))).slice(0,6).map(b=>{const y=b.QuantityProcessed?outOf(b.BatchID)/b.QuantityProcessed:0;return [b.BatchID,y,(y*100).toFixed(0)+"%"];});
 return fshell(wtb(),"workerDash",`<div class="ftitle"><h2>${t("dbProc")}</h2></div>
 <div class="stats3"><div><b>${run.length}</b><span>${t("dbRunning")}</span></div><div><b>${done.length}</b><span>${t("dbFinished")}</span></div><div><b>${tons(sum(db.RecycledProduct,p=>p.QuantityProduced))}</b><span>${t("dbProduced")}</span></div></div>
 ${dMeter("recycle",t("dbYield"),t("dbYieldD"),pin?pout/pin:null,TARGET.yield)}
 ${dMeter("clock",t("dbDays"),t("dbDaysD"),avgD,TARGET.avgDays,false,x=>x.toFixed(1)+" "+t("days"))}
 ${dSec(t("dbBatchY"),rec.length?dPbars(rec,"a"):`<p class="mut">${t("dbNone")}</p>`)}
 ${dSec(t("dbByProd"),dPbars(group(db.RecycledProduct,p=>p.ProductType,p=>p.QuantityProduced).sort((a,b)=>b[1]-a[1]).slice(0,6)))}`);};

const MV={};
function kTile(icn,label,val,unit,target,ok,ratio,foot){return `<div class="k"><div class="h"><span class="ib">${ic(icn,16)}</span>${label}</div>
 <div class="v">${val}${unit?`<small>${unit}</small>`:""}</div>${ratio!=null?`<div class="meter"><i class="${ok===false?"bad":""}" style="width:${Math.max(2,Math.min(100,ratio*100)).toFixed(0)}%"></i></div>`:""}
 <div class="foot"><span>${foot||""}</span>${target?st(ok?"On target":"Off target").replace('class="st','class="st '+(ok?"green":"red")):""}</div></div>`;}
function hbars(rows,cls){const m=Math.max(1,...rows.map(r=>r[1]));return `<div class="hb">${rows.map(r=>`<div class="r"><span title="${esc(r[0])}">${esc(r[0])}</span><span class="tr"><i class="${cls||""}" style="width:${(r[1]/m*100).toFixed(1)}%"></i></span><b>${n0(r[1])}</b></div>`).join("")}</div>`;}
function group(arr,kf,vf){const m={};arr.forEach(x=>{const k=kf(x);m[k]=(m[k]||0)+(Number(vf(x))||0);});return Object.entries(m);}
function monthChart(){const ms=[...new Set(db.Collection.map(c=>c.RequestDate.slice(0,7)))].sort();
 const d=ms.map(m=>{const ids=db.Collection.filter(c=>c.RequestDate.slice(0,7)===m).map(c=>c.CollectionID);const L=db.CollectionWaste.filter(l=>ids.includes(l.CollectionID_FK));return [m,sum(L,l=>l.ActualQuantity),sum(L,l=>l.AcceptedQuantity)];});
 const W=640,H=250,pl=44,pb=28,pt=12,mx=Math.ceil(Math.max(1,...d.map(x=>x[1]))/10000)*10000,cw=(W-pl-10)/d.length,bw=Math.min(26,cw/3.2);
 const y=v=>pt+(H-pt-pb)*(1-v/mx);const mn=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
 let g="";for(let i=0;i<=4;i++){const v=mx*i/4;g+=`<line x1="${pl}" x2="${W-6}" y1="${y(v)}" y2="${y(v)}" stroke="#EDF1EE"/><text x="${pl-8}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="#67756E">${v/1000}t</text>`;}
 d.forEach((x,i)=>{const cx=pl+cw*i+cw/2;g+=`<rect x="${cx-bw-2}" y="${y(x[1])}" width="${bw}" height="${H-pb-y(x[1])}" rx="4" fill="#2A532B"/><rect x="${cx+2}" y="${y(x[2])}" width="${bw}" height="${H-pb-y(x[2])}" rx="4" fill="#22B24C"/><text x="${cx}" y="${H-8}" text-anchor="middle" font-size="12" fill="#67756E">${mn[+x[0].slice(5)-1]} ${x[0].slice(2,4)}</text>`;});
 return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Waste collected and accepted per month">${g}</svg>`;}
MV.dash=()=>{const k=kpis();const me=E(S.uid);const hr=new Date().getHours();
 const prod=group(db.RecycledProduct,p=>p.ProductType,p=>p.QuantityProduced).sort((a,b)=>b[1]-a[1]);
 const byType=group(db.CollectionWaste,l=>WT(l.WasteTypeID_FK).WasteTypeName,l=>l.AcceptedQuantity).sort((a,b)=>b[1]-a[1]).slice(0,6);
 const byVen=group(db.CollectionWaste,l=>V(C(l.CollectionID_FK).VendorID_FK).VendorName,l=>l.AcceptedQuantity).sort((a,b)=>b[1]-a[1]).slice(0,6);
 const issues=db.ProcessingBatch.filter(b=>b.ProcessingStatus==="Issue").length;
 const openActs=acts().filter(a=>a.status==="Open").length;
 const okR=k.rejection<=TARGET.rejection,okC=k.completion>=TARGET.completion,okD=k.avgDays<=TARGET.avgDays,okY=k.yield>=TARGET.yield;
 const off=[!okR,!okC,!okD,!okY].filter(Boolean).length;
 const att=[
  k.open?["collections","inbox","b",`${k.open} request${k.open===1?"":"s"} waiting`,"With the collection coordinator"]:null,
  k.pendingIntake?["processing","scale","a",`${k.pendingIntake} load${k.pendingIntake===1?"":"s"} arriving at the plant`,"Waiting for weighing &amp; inspection"]:null,
  issues?["processing","triangle-alert","r",`${issues} batch${issues===1?"":"es"} with a problem`,"Waiting to be fixed"]:null,
  off?["dash","trending-down","r",`${off} KPI${off===1?"":"s"} off target`,openActs?`${openActs} corrective action${openActs===1?"":"s"} open`:"Assign a corrective action below"]:null
 ].filter(Boolean);
 return `<div class="ph"><div><h2>Good ${hr<12?"morning":hr<17?"afternoon":"evening"}, ${esc(me.EmployeeName.split(" ")[0])}</h2><p>KPIs against management targets · Jul – Dec 2026</p></div><span class="sp"></span>
  <button class="btn sec no-print" onclick="BM.editTargets()">${ic("trending-up",16)} Edit KPI targets</button><button class="btn no-print" onclick="BM.go('managerHome',{tab:'reports'})">${ic("file-text",16)} Reports</button></div>
 <div class="kgrid">
  ${kTile("circle-x","Intake rejection",pct(k.rejection),"",true,okR,k.rejection/0.1,"Target "+TG.rejection())}
  ${kTile("truck","Collection completion",pct(k.completion),"",true,okC,k.completion,"Target "+TG.completion())}
  ${kTile("clock","Avg. processing time",k.avgDays==null?"–":k.avgDays.toFixed(1),"days",true,okD,k.avgDays/30,"Target "+TG.avgDays())}
  ${kTile("recycle","Recycling yield",pct(k.yield),"",true,okY,k.yield,"Target "+TG.yield())}
 </div>
 <div class="k2">
  <div class="mini"><span class="ib">${ic("weight",18)}</span><span><b>${n0(k.collected)} kg</b><span>Waste collected · ${n0(k.accepted)} kg accepted</span></span></div>
  <div class="mini"><span class="ib">${ic("factory",18)}</span><span><b>${n0(sum(db.ProcessingBatch.filter(b=>b.ProcessingStatus!=="Planned"),b=>b.QuantityProcessed))} kg</b><span>Waste processed</span></span></div>
  <div class="mini"><span class="ib">${ic("package",18)}</span><span><b>${n0(k.produced)} kg</b><span>Product produced</span></span></div>
  <div class="mini"><span class="ib">${ic("boxes",18)}</span><span><b>${k.batchesOpen}</b><span>Batches running</span></span></div>
 </div>
 <div class="cards">
  <div class="card c8"><div class="card-h"><h3>Waste collected vs accepted</h3><span class="sp"></span><span class="legend"><span><i style="background:#2A532B"></i>Collected</span><span><i style="background:#22B24C"></i>Accepted</span></span></div><div class="card-b chart">${monthChart()}</div></div>
  <div class="card c4"><div class="card-h"><h3>Needs attention</h3></div><div class="card-b att">
   ${att.length?att.map(([tab,i,c,t,d])=>`<a href="#" onclick="BM.go('managerHome',{tab:'${tab}'});return false"><span class="ib ${c}">${ic(i,18)}</span><span><b>${t}</b><span>${d}</span></span><span class="go">${ic("chevron-right",18)}</span></a>`).join(""):`<div class="empty" style="border:0">${ic("badge-check",28)}<div><b>All clear.</b> Nothing needs your action.</div></div>`}
  </div></div>
  ${perfCard(k)}
  <div class="card c4"><div class="card-h"><h3>Output by product</h3><span class="sp"></span><span class="mut" style="font-size:12px">kg</span></div><div class="card-b">${hbars(prod,"a")}</div></div>
  <div class="card c6"><div class="card-h"><h3>Accepted waste by type</h3><span class="sp"></span><span class="mut" style="font-size:12px">top 6 · kg</span></div><div class="card-b">${hbars(byType)}</div></div>
  <div class="card c6"><div class="card-h"><h3>Waste by vendor</h3><span class="sp"></span><span class="mut" style="font-size:12px">top 6 · accepted kg</span></div><div class="card-b">${hbars(byVen)}</div></div>
 </div>`;};

/* generic table */
function tbl(h,rows,o){o=o||{};const num=o.num||[];
 return `<div class="tscroll"><table class="t"><thead><tr>${h.map((x,i)=>`<th class="${num.includes(i)?"n":""}">${esc(x)}</th>`).join("")}</tr></thead>
 <tbody>${rows.length?rows.map((r,ri)=>`<tr${o.click?` class="click" onclick="${o.click(ri)}"`:""}>${r.map((x,i)=>{const cls=num.includes(i)?"n":"";if(x&&typeof x==="object"){if(x.id!=null)return `<td class="id">${esc(x.id)}</td>`;if(x.html!=null)return `<td class="${cls}">${x.html}</td>`;}return `<td class="${cls}">${esc(x)}</td>`;}).join("")}</tr>`).join(""):`<tr><td colspan="${h.length}" class="mut" style="text-align:center;padding:28px">No records match.</td></tr>`}</tbody>
 ${o.foot?`<tfoot><tr>${o.foot.map((x,i)=>`<td class="${num.includes(i)?"n":""}">${esc(x)}</td>`).join("")}</tr></tfoot>`:""}</table></div>`;}
const H=html=>({html});
function segs(tab,cur,opts,extra){return `<div class="seg">${opts.map(([v,l,c])=>`<button class="${cur===v?"on":""}" onclick="BM.go('managerHome',Object.assign({tab:'${tab}',f:'${v}'},${JSON.stringify(extra||{}).replace(/"/g,"'")}))">${l}<span class="c">${c}</span></button>`).join("")}</div>`;}

MV.cdash=()=>{const k=kpis(),me=E(S.uid),C=db.Collection,by=s=>C.filter(c=>c.CollectionStatus===s);const td=today();
 const sched=by("Scheduled").sort((a,b)=>String(a.CollectionDate).localeCompare(String(b.CollectionDate)));
 const mine=acts().filter(a=>a.emp===S.uid);const hr=new Date().getHours();
 const rej=group(C.filter(c=>c.RejectionReason),c=>c.RejectionReason,()=>1).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const drv=db.Employee.filter(e=>e.Role==="Collection Employee / Driver").map(e=>[e.EmployeeName,C.filter(c=>c.EmployeeID_FK===e.EmployeeID&&["Scheduled","Collected"].includes(c.CollectionStatus)).length]).sort((a,b)=>b[1]-a[1]);
 const ok=k.completion>=TARGET.completion;
 return `<div class="ph"><div><h2>Good ${hr<12?"morning":hr<18?"afternoon":"evening"}, ${esc(me.EmployeeName.split(" ")[0])}</h2><p>Your collection desk: requests to approve, pickups, drivers and your KPI.</p></div><span class="sp"></span>
 <button class="btn" onclick="BM.go('managerHome',{tab:'requests'})">${ic("inbox",16)} Approvals${k.open?` (${k.open})`:""}</button></div>
 <div class="kgrid">${kTile("inbox","Waiting for approval",String(by("Requested").length),"",false,null,null,"New vendor requests")}
 ${kTile("calendar","Pickups scheduled",String(sched.length),"",false,null,null,"Driver assigned")}
 ${kTile("truck","On the way",String(by("Collected").length),"",false,null,null,"Going to the plant")}
 ${kTile("truck","Collection completion",pct(k.completion),"",true,ok,k.completion,"Target "+TG.completion())}</div>
 <div class="cards">
 <div class="card c8"><div class="card-h"><h3>Upcoming pickups</h3><span class="sp"></span><span class="mut" style="font-size:12px">${sched.length}</span></div>
 ${sched.length?tbl(["Collection","Vendor","Driver","Pickup date"],sched.map(c=>[{id:c.CollectionID},V(c.VendorID_FK).VendorName,E(c.EmployeeID_FK).EmployeeName||"–",c.CollectionDate?fmtD(c.CollectionDate):"–"])):`<div class="empty" style="border:0">No pickups scheduled</div>`}</div>
 <div class="card c4"><div class="card-h"><h3>Driver workload</h3></div><div style="padding:14px 18px">${hbars(drv.slice(0,6))}</div></div>
 <div class="card c6"><div class="card-h"><h3>Actions assigned to me</h3><span class="sp"></span><span class="mut" style="font-size:12px">${mine.filter(a=>a.status==="Open").length} open</span></div>
 ${mine.length?tbl(["Corrective action","Due","Status",""],mine.map(a=>[a.action,a.due?fmtD(a.due):"–",H(st(a.status==="Open"?"Requested":"Delivered").replace(/>[^<]*</,">"+a.status+"<")),H(a.status==="Open"?`<button class="btn sec sm" onclick="BM.actDone('${a.id}')">${ic("check",14)} Done</button>`:"")])):`<div class="empty" style="border:0">No actions assigned to you</div>`}</div>
 <div class="card c6"><div class="card-h"><h3>Top rejection reasons</h3></div><div style="padding:14px 18px">${rej.length?hbars(rej):`<p class="mut">None</p>`}</div></div>
 </div>`;};

MV.requests=()=>{const R=db.Collection.filter(c=>c.CollectionStatus==="Requested");const drivers=db.Employee.filter(e=>e.Role==="Collection Employee / Driver");
 const sch=db.Collection.filter(c=>c.CollectionStatus==="Scheduled");
 return `<div class="ph"><div><h2>Approvals</h2><p>Review vendor pickup requests: schedule a pickup date and assign a driver, or reject with a reason (the vendor is notified).</p></div></div>
 <div class="appr">${R.length?R.map(c=>{const v=V(c.VendorID_FK);return `<div class="ap">
  <div class="who"><span class="av">${initials(v.VendorName)}</span><div class="cell2"><b>${esc(v.VendorName)} <span class="mut" style="font-weight:500">· ${c.CollectionID}</span></b><span>${ic("map-pin",13)} ${esc(v.Location)} · requested ${fmtD(c.RequestDate)} · ${esc(v.ContactName)} ${esc(v.Phone)}</span></div></div>
  <div class="tags">${linesOf(c.CollectionID).map(l=>`<span class="tag">${WT_IC[l.WasteTypeID_FK]||""} ${esc(WT(l.WasteTypeID_FK).WasteTypeName)}${l.EstimatedQuantity?` · ~${n0(l.EstimatedQuantity)} kg`:""}</span>`).join("")}${c.PreferredDate?`<span class="tag" style="background:#FDF4E7;color:#8A5A12">${ic("calendar",13)} Wants ${fmtD(c.PreferredDate)}</span>`:""}</div>
  <div class="acts"><input class="in" type="date" id="pd_${c.CollectionID}" value="${c.PreferredDate&&c.PreferredDate>=today()?c.PreferredDate:addDays(today(),2)}" title="Pickup date"><select class="in" id="drv_${c.CollectionID}">${drivers.map(d=>`<option value="${d.EmployeeID}">${esc(d.EmployeeName)} · ${db.Collection.filter(x=>x.EmployeeID_FK===d.EmployeeID&&x.CollectionStatus==="Scheduled").length} open</option>`).join("")}</select>
   <button class="btn sm" onclick="BM.mApprove('${c.CollectionID}')">${ic("check",15)} Approve</button>
   <select class="in" id="rej_${c.CollectionID}"><option value="">Reject reason…</option><option>Below minimum pickup quantity (500 kg)</option><option>No truck available for the region this week</option><option>Waste type not accepted</option><option>Waste mixed with plastic and chemical containers</option></select>
   <button class="btn dan sm" onclick="BM.mReject('${c.CollectionID}')">${ic("x",15)} Reject</button></div></div>`;}).join("")
 :`<div class="empty">${ic("badge-check",32)}<div><b>You're all caught up.</b> No pickup requests are waiting for approval.</div></div>`}</div>
 <div class="tw" style="margin-top:22px"><div class="tbar"><b>Scheduled pickups</b><span class="mut">${sch.length}</span></div>
 ${tbl(["Collection","Vendor","Driver","Requested","Pickup date","Waste"],sch.map(c=>[{id:c.CollectionID},V(c.VendorID_FK).VendorName,E(c.EmployeeID_FK).EmployeeName,fmtD(c.RequestDate),fmtD(c.CollectionDate),linesOf(c.CollectionID).map(l=>WT(l.WasteTypeID_FK).WasteTypeName).join(", ")]),{click:i=>`BM.drawC('${sch[i].CollectionID}')`})}</div>`;};
BM.mApprove=cid=>{const c=C(cid);const d=document.getElementById("pd_"+cid).value;if(!d){toast("Choose a pickup date");return;}c.EmployeeID_FK=document.getElementById("drv_"+cid).value;c.CollectionDate=d;c.CollectionStatus="Scheduled";save();toast(cid+" scheduled · "+E(c.EmployeeID_FK).EmployeeName);render();};
BM.mReject=cid=>{const r=document.getElementById("rej_"+cid).value;if(!r){toast("Choose a reject reason first");return;}const c=C(cid);c.CollectionStatus="Rejected - Request";c.RejectionReason=r;linesOf(cid).forEach(l=>l.IntakeStatus="Rejected");save();toast(cid+" rejected");render();};

MV.collections=p=>{const f=p.f||"All",q=(p.q||"").toLowerCase();
 const cnt=s=>db.Collection.filter(c=>s==="All"||c.CollectionStatus.startsWith(s)).length;
 const Cs=db.Collection.filter(c=>(f==="All"||c.CollectionStatus.startsWith(f))&&(!q||(c.CollectionID+" "+V(c.VendorID_FK).VendorName+" "+V(c.VendorID_FK).Location+" "+(E(c.EmployeeID_FK).EmployeeName||"")).toLowerCase().includes(q))).sort((a,b)=>b.CollectionID.localeCompare(a.CollectionID));
 return `<div class="ph"><div><h2>Collections</h2><p>Every vendor request with its waste lines. Select a row for details.</p></div></div>
 <div class="tw"><div class="tbar"><label class="search">${ic("search",16)}<input class="in" value="${esc(p.q||"")}" placeholder="Search ID, vendor, driver…" onkeydown="if(event.key==='Enter')BM.go('managerHome',{tab:'collections',f:'${f}',q:this.value})"></label>
  ${segs("collections",f,["All","Requested","Scheduled","Collected","Delivered","Rejected"].map(s=>[s,s,cnt(s)]),{q:p.q||""})}<span class="sp"></span><span class="mut" style="font-size:13px">${Cs.length} records</span></div>
 ${tbl(["Collection","Vendor","Driver","Requested","Collected","Status","Collected kg","Accepted kg"],Cs.map(c=>{const L=linesOf(c.CollectionID);return [{id:c.CollectionID},H(`<div class="cell2"><b>${esc(V(c.VendorID_FK).VendorName)}</b><span>${esc(V(c.VendorID_FK).Location)}</span></div>`),E(c.EmployeeID_FK).EmployeeName||"–",fmtD(c.RequestDate),fmtD(c.CollectionDate),H(st(c.CollectionStatus)),n0(sum(L,l=>l.ActualQuantity)||null),n0(sum(L,l=>l.AcceptedQuantity)||null)];}),{num:[6,7],click:i=>`BM.drawC('${Cs[i].CollectionID}')`})}</div>`;};
function drawer(title,badge,body){document.querySelectorAll(".ovl,.drawer").forEach(x=>x.remove());const o=document.createElement("div");o.className="ovl";const d=document.createElement("aside");d.className="drawer";
 d.innerHTML=`<div class="dh"><h3>${title}</h3>${badge||""}<span style="flex:1"></span><button class="icon-btn" data-x aria-label="Close">${ic("x",18)}</button></div><div class="db">${body}</div>`;
 const close=()=>{o.remove();d.remove();};o.onclick=close;d.querySelector("[data-x]").onclick=close;document.body.append(o,d);}
BM.drawC=cid=>{const c=C(cid),v=V(c.VendorID_FK),L=linesOf(cid);const s=c.CollectionStatus;const rej=/^Rejected/.test(s);
 const steps=[["Requested by vendor",c.RequestDate,true],["Scheduled · "+(E(c.EmployeeID_FK).EmployeeName||"no driver"),null,!!c.EmployeeID_FK],["Collected by driver",c.CollectionDate,s==="Collected"||s==="Delivered"],["Arrival confirmed · weighed & inspected",null,L.length&&L.every(l=>l.IntakeStatus!=="Pending")&&s==="Delivered"]];
 drawer(`Collection ${cid}`,st(s),`<dl class="dl"><dt>Vendor</dt><dd>${esc(v.VendorName)}</dd><dt>Location</dt><dd>${esc(v.Location)}</dd><dt>Contact</dt><dd>${esc(v.ContactName)} · ${esc(v.Phone)}</dd><dt>Driver</dt><dd>${esc(E(c.EmployeeID_FK).EmployeeName||"–")}</dd></dl>
 <div class="sec-t">TIMELINE</div><ul class="tl">${steps.map(([l,d,on],i)=>`<li><span class="d ${rej&&i===1?"bad":on?"on":""}">${ic(rej&&i===1?"x":on?"check":"clock",13)}</span><div><b>${rej&&i===1?"Rejected":l}</b><span>${rej&&i===1?esc(c.RejectionReason):d?fmtD(d):on?"Done":"Pending"}</span></div></li>`).join("")}</ul>
 <div class="sec-t">WASTE LINES</div><div class="tw">${tbl(["Line","Waste type","Collected","Accepted","Intake","Batch"],L.map(l=>[{id:l.CollectionWasteID},WT(l.WasteTypeID_FK).WasteTypeName,n0(l.ActualQuantity),n0(l.AcceptedQuantity),H(st(l.IntakeStatus)),l.BatchID_FK||"–"]),{num:[2,3]})}</div>`);};
BM.drawB=bid=>{const b=B(bid),L=db.CollectionWaste.filter(l=>l.BatchID_FK===bid),P=db.RecycledProduct.filter(p=>p.BatchID_FK===bid),o=outOf(bid);
 drawer(`Batch ${bid}`,st(b.ProcessingStatus),`<dl class="dl"><dt>Started</dt><dd>${fmtD(b.StartDate)}</dd><dt>Finished</dt><dd>${fmtD(b.EndDate)}</dd><dt>Processing time</dt><dd>${daysOf(b)==null?"–":daysOf(b)+" days"}</dd><dt>Input</dt><dd>${n0(b.QuantityProcessed)} kg</dd><dt>Output</dt><dd>${n0(o||null)} kg</dd><dt>Yield</dt><dd>${b.ProcessingStatus==="Completed"&&b.QuantityProcessed?pct(o/b.QuantityProcessed):"–"}</dd>${b.ProcessingIssue?`<dt>Issue</dt><dd style="color:var(--r)">${esc(b.ProcessingIssue)}</dd>`:""}</dl>
 <div class="sec-t">INPUTS (ACCEPTED WASTE)</div><div class="tw" style="margin-bottom:16px">${tbl(["Line","Vendor","Waste type","kg"],L.map(l=>[{id:l.CollectionWasteID},V(C(l.CollectionID_FK).VendorID_FK).VendorName,WT(l.WasteTypeID_FK).WasteTypeName,n0(l.AcceptedQuantity)]),{num:[3]})}</div>
 <div class="sec-t">OUTPUTS (BARAMOUDA PRODUCTS)</div><div class="tw">${tbl(["Product","Type","kg","Status"],P.map(x=>[{id:x.ProductID},x.ProductType,n0(x.QuantityProduced),H(st(x.ProductStatus))]),{num:[2]})}</div>`);};
MV.processing=p=>{const f=p.f||"All";const cnt=s=>db.ProcessingBatch.filter(b=>s==="All"||b.ProcessingStatus===s).length;
 const Bs=db.ProcessingBatch.filter(b=>f==="All"||b.ProcessingStatus===f).slice().reverse();
 const P=pendingIntake();
 return `<div class="ph"><div><h2>Processing batches</h2><p>Inputs are accepted waste lines; outputs are Baramouda products. Select a batch for details.</p></div></div>
 ${P.length?`<div class="tw" style="margin-bottom:16px"><div class="tbar"><b>On the way to the plant · awaiting arrival, weighing &amp; inspection</b>${st("Pending").replace("Pending",P.length+" lines")}</div>${tbl(["Line","Collection","Vendor","Waste type","Driver"],P.map(l=>[{id:l.CollectionWasteID},l.CollectionID_FK,V(C(l.CollectionID_FK).VendorID_FK).VendorName,WT(l.WasteTypeID_FK).WasteTypeName,E(C(l.CollectionID_FK).EmployeeID_FK).EmployeeName]))}</div>`:""}
 <div class="tw"><div class="tbar">${segs("processing",f,["All","In Progress","Issue","Planned","Completed"].map(s=>[s,s,cnt(s)]))}</div>
 ${tbl(["Batch","Start","End","Days","Input kg","Output kg","Yield","Status","Issue"],Bs.map(b=>{const o=outOf(b.BatchID);return [{id:b.BatchID},fmtD(b.StartDate),fmtD(b.EndDate),daysOf(b)==null?"–":daysOf(b),n0(b.QuantityProcessed),n0(o||null),b.ProcessingStatus==="Completed"&&b.QuantityProcessed?pct(o/b.QuantityProcessed):"–",H(st(b.ProcessingStatus)),b.ProcessingIssue||""];}),{num:[3,4,5,6],click:i=>`BM.drawB('${Bs[i].BatchID}')`})}</div>`;};
MV.products=()=>{const P=db.RecycledProduct.slice().reverse();return `<div class="ph"><div><h2>Recycled products</h2><p>Baramouda products made from each processing batch. Click a row for its traceability.</p></div><span class="sp"></span><span class="mut" style="font-size:13px">${n0(sum(P.filter(x=>x.ProductStatus==="In Storage"),x=>x.QuantityProduced))} kg in storage</span></div>
 <div class="tw">${tbl(["Product ID","Batch","Product","kg","Production date","Status",""],P.map(x=>[{id:x.ProductID},x.BatchID_FK,x.ProductType,n0(x.QuantityProduced),fmtD(x.ProductionDate),H(st(x.ProductStatus)),H(x.ProductStatus==="In Storage"?`<button class="btn sec sm" onclick="event.stopPropagation();BM.dispatch('${x.ProductID}')">${ic("truck",14)} Mark dispatched</button>`:"")]),{num:[3],foot:["Total","","",n0(sum(P,x=>x.QuantityProduced)),"","",""],click:i=>`BM.drawB('${P[i].BatchID_FK}')`})}</div>`;};
BM.dispatch=pid=>{const p=db.RecycledProduct.find(x=>x.ProductID===pid);p.ProductStatus="Dispatched";save();toast(pid+" marked dispatched");render();};
MV.vendors=p=>{const q=(p.q||"").toLowerCase();const Vs=db.Vendor.filter(v=>!q||(v.VendorName+" "+v.Location+" "+v.ContactName).toLowerCase().includes(q));
 return `<div class="ph"><div><h2>Vendors</h2><p>Farms, factories and collection points that supply organic waste.</p></div><span class="sp"></span><button class="btn" onclick="BM.addVendor()">${ic("plus",16)} Add vendor</button></div>
 <div class="tw"><div class="tbar"><label class="search">${ic("search",16)}<input class="in" value="${esc(p.q||"")}" placeholder="Search vendors…" onkeydown="if(event.key==='Enter')BM.go('managerHome',{tab:'vendors',q:this.value})"></label><span class="sp"></span><span class="mut" style="font-size:13px">${Vs.length} vendors · click a row to edit</span></div>
 ${tbl(["ID","Vendor","Location","Contact","Phone","Email","Waste types supplied","Requests","Accepted kg"],Vs.map(v=>{const cs=db.Collection.filter(c=>c.VendorID_FK===v.VendorID);const ls=db.CollectionWaste.filter(l=>cs.some(c=>c.CollectionID===l.CollectionID_FK));const wt=[...new Set(ls.map(l=>WT(l.WasteTypeID_FK).WasteTypeName).concat((v.WasteTypesOffered||[]).map(w=>WT(w).WasteTypeName)))].join(", ");return [{id:v.VendorID},v.RegisteredDate?H(esc(v.VendorName)+` <span class="st amber" title="Registered ${fmtD(v.RegisteredDate)}">New</span>`):v.VendorName,v.Location,v.ContactName,v.Phone,v.Email,wt||"–",cs.length,n0(sum(ls,l=>l.AcceptedQuantity)||null)];}),{num:[7,8],click:i=>`BM.addVendor('${Vs[i].VendorID}')`})}</div>`;};
BM.addVendor=vid=>{const v=vid?V(vid):{};const a=x=>esc(x||"");const m=modal(`<h3>${vid?"Edit vendor "+vid:"Add vendor"}</h3><div class="fgrid"><label class="field">Vendor name<input class="in" id="nv_n" value="${a(v.VendorName)}"></label><label class="field">Location<input class="in" id="nv_l" placeholder="City, Governorate" value="${a(v.Location)}"></label><label class="field">Contact name<input class="in" id="nv_c" value="${a(v.ContactName)}"></label><label class="field">Phone<input class="in" id="nv_p" value="${a(v.Phone)}"></label><label class="field" style="grid-column:1/-1">Email<input class="in" id="nv_e" value="${a(v.Email)}"></label></div><div class="mact"><button class="btn sec" data-x>Cancel</button><button class="btn" data-ok>Save vendor</button></div>`);
 m.querySelector("[data-ok]").onclick=()=>{const g=i=>m.querySelector(i).value.trim();if(!g("#nv_n")){toast("Vendor name is required");return;}const rec={VendorName:g("#nv_n"),Location:g("#nv_l"),ContactName:g("#nv_c"),Phone:g("#nv_p"),Email:g("#nv_e")};
  if(vid){Object.assign(V(vid),rec);save();m.remove();toast("Vendor "+vid+" updated");render();return;}
  const id=nextId("Vendor","VendorID","V",3);db.Vendor.push(Object.assign({VendorID:id},rec));save();m.remove();toast("Vendor "+id+" added");render();};};
MV.wastes=()=>`<div class="ph"><div><h2>Waste types</h2><p>Organic inputs Baramouda accepts, grouped by category. Click a row to edit.</p></div><span class="sp"></span><button class="btn" onclick="BM.editWaste()">${ic("plus",16)} Add waste type</button></div>
 <div class="tw">${tbl(["ID","Waste type","Arabic name","Category","Description / processing notes","Unit","Accepted kg"],db.WasteType.map(w=>[{id:w.WasteTypeID},H(`${WT_IC[w.WasteTypeID]||""} ${esc(w.WasteTypeName)}`),WT_AR[w.WasteTypeID]||"",w.Category,w.Description,w.UnitOfMeasure,n0(sum(db.CollectionWaste.filter(l=>l.WasteTypeID_FK===w.WasteTypeID),l=>l.AcceptedQuantity)||null)]),{num:[6],click:i=>`BM.editWaste('${db.WasteType[i].WasteTypeID}')`})}</div>`;
BM.editWaste=wid=>{const w=wid?WT(wid):{};const a=x=>esc(x||"");const cats=[...new Set(db.WasteType.map(x=>x.Category))];
 const m=modal(`<h3>${wid?"Edit waste type "+wid:"Add waste type"}</h3><div class="fgrid"><label class="field">Waste type name<input class="in" id="nw_n" value="${a(w.WasteTypeName)}"></label><label class="field">Category<input class="in" id="nw_c" list="nw_cats" value="${a(w.Category)}"><datalist id="nw_cats">${cats.map(c=>`<option value="${esc(c)}">`).join("")}</datalist></label><label class="field" style="grid-column:1/-1">Description / processing notes<input class="in" id="nw_d" value="${a(w.Description)}"></label><label class="field">Unit of measure<select class="in" id="nw_u">${["kg","tonne","m³"].map(u=>`<option ${u===(w.UnitOfMeasure||"kg")?"selected":""}>${u}</option>`).join("")}</select></label></div><div class="mact"><button class="btn sec" data-x>Cancel</button><button class="btn" data-ok>Save waste type</button></div>`);
 m.querySelector("[data-ok]").onclick=()=>{const g=i=>m.querySelector(i).value.trim();if(!g("#nw_n")||!g("#nw_c")){toast("Name and category are required");return;}
  const rec={WasteTypeName:g("#nw_n"),Category:g("#nw_c"),Description:g("#nw_d"),UnitOfMeasure:g("#nw_u")};
  if(wid){Object.assign(WT(wid),rec);save();m.remove();toast("Waste type "+wid+" updated");render();return;}
  const id=nextId("WasteType","WasteTypeID","WT",2);db.WasteType.push(Object.assign({WasteTypeID:id},rec));save();m.remove();toast("Waste type "+id+" added");render();};};
MV.employees=()=>`<div class="ph"><div><h2>Employees</h2><p>Staff and their roles in the waste lifecycle.</p></div></div>
 <div class="tw">${tbl(["ID","Name","Role","Phone","Collections assigned"],db.Employee.map(e=>[{id:e.EmployeeID},H(`<div class="who" style="display:flex;gap:10px;align-items:center"><span class="av" style="width:28px;height:28px;font-size:11px">${initials(e.EmployeeName)}</span>${esc(e.EmployeeName)}</div>`),e.Role,e.Phone,db.Collection.filter(c=>c.EmployeeID_FK===e.EmployeeID).length||""]),{num:[4]})}</div>`;

/* ---------------- reports (same 10 as MS Access) ---------------- */
const REPORTS={
 collection:{t:"Collection Performance",i:"truck",d:"Each collection with vendor, employee, dates, status and kg.",run(){const k=kpis();
  return {s:[["Requests",k.requests],["Delivered",k.delivered],["Completion",pct(k.completion)],["Collected kg",n0(k.collected)]],h:["Collection","Vendor","Employee","Requested","Collected","Status","Collected kg","Accepted kg","Rejection reason"],n:[6,7],
   r:db.Collection.map(c=>{const L=linesOf(c.CollectionID);const has=L.some(l=>l.ActualQuantity!=null);return [c.CollectionID,V(c.VendorID_FK).VendorName,E(c.EmployeeID_FK).EmployeeName||"",c.RequestDate,c.CollectionDate||"",c.CollectionStatus,has?n0(sum(L,l=>l.ActualQuantity)):"",has?n0(sum(L,l=>l.AcceptedQuantity)):"",c.RejectionReason||""];}),
   f:["TOTAL / KPI","","","","","Completed: "+pct(k.completion),n0(k.collected),n0(k.accepted),"Rejected: "+k.rejectedReq+" of "+k.requests]};}},
 intake:{t:"Intake & Rejection by Waste Type",i:"scale",d:"kg collected vs accepted per waste type.",run(){const k=kpis();const rows=db.WasteType.map(w=>{const L=db.CollectionWaste.filter(l=>l.WasteTypeID_FK===w.WasteTypeID);const c=sum(L,l=>l.ActualQuantity),a=sum(L,l=>l.AcceptedQuantity);return [w.Category,w.WasteTypeName,L.length,c?n0(c):"",c?n0(a):"",c?n0(c-a):"",c?pct(1-a/c):""];}).sort((x,y)=>x[0].localeCompare(y[0])||x[1].localeCompare(y[1]));
  return {s:[["Collected kg",n0(k.collected)],["Accepted kg",n0(k.accepted)],["Rejected kg",n0(k.collected-k.accepted)],["Rejection rate",pct(k.rejection)]],h:["Category","Waste type","Lines","Collected kg","Accepted kg","Rejected kg","Rejection"],n:[2,3,4,5,6],r:rows,f:["TOTAL / KPI","",db.CollectionWaste.length,n0(k.collected),n0(k.accepted),n0(k.collected-k.accepted),pct(k.rejection)]};}},
 vendor:{t:"Vendor Performance",i:"contact",d:"Requests, deliveries, rejections and kg per vendor.",run(){const T=[0,0,0,0,0];const rows=db.Vendor.map(v=>{const cs=db.Collection.filter(c=>c.VendorID_FK===v.VendorID);const L=db.CollectionWaste.filter(l=>cs.some(c=>c.CollectionID===l.CollectionID_FK));const r=[cs.length,cs.filter(c=>c.CollectionStatus==="Delivered").length,cs.filter(c=>/^Rejected/.test(c.CollectionStatus)).length,sum(L,l=>l.ActualQuantity),sum(L,l=>l.AcceptedQuantity)];r.forEach((x,i)=>T[i]+=x);return [v.VendorID,v.VendorName,v.Location,r[0],r[1],r[2],n0(r[3]||null),n0(r[4]||null)];});
  return {s:[["Vendors",db.Vendor.length],["Requests",T[0]],["Delivered",T[1]],["Accepted kg",n0(T[4])]],h:["Vendor ID","Vendor","Location","Requests","Delivered","Rejected","Collected kg","Accepted kg"],n:[3,4,5,6,7],r:rows,f:["TOTAL / KPI","","",T[0],T[1],T[2],n0(T[3]),n0(T[4])]};}},
 batch:{t:"Batch Processing & Yield",i:"factory",d:"Days, input, output and yield per batch.",run(){const k=kpis();return {s:[["Avg days",k.avgDays==null?"–":k.avgDays.toFixed(1)],["Processed kg",n0(k.processed)],["Produced kg",n0(k.produced)],["Yield",pct(k.yield)]],h:["Batch","Start","End","Days","Processed kg","Produced kg","Yield","Status","Issue"],n:[3,4,5,6],
  r:db.ProcessingBatch.map(b=>{const o=outOf(b.BatchID);return [b.BatchID,b.StartDate,b.EndDate||"",daysOf(b)==null?"":daysOf(b),n0(b.QuantityProcessed),o?n0(o):"",b.ProcessingStatus==="Completed"&&b.QuantityProcessed?pct(o/b.QuantityProcessed):"",b.ProcessingStatus,b.ProcessingIssue||""];}),
  f:["TOTAL / KPI","","",k.avgDays==null?"":k.avgDays.toFixed(1),n0(k.processed),n0(k.produced),pct(k.yield),"",""]};}},
 product:{t:"Recycled Product Output",i:"package",d:"Output by month and Baramouda product.",run(){const g={};db.RecycledProduct.forEach(p=>{const key=p.ProductionDate.slice(0,7)+"|"+p.ProductType;g[key]=g[key]||[0,0];g[key][0]++;g[key][1]+=p.QuantityProduced;});const k=kpis();
  return {s:[["Lots",db.RecycledProduct.length],["Produced kg",n0(k.produced)],["Products",new Set(db.RecycledProduct.map(p=>p.ProductType)).size]],h:["Month","Product","Lots","Produced kg"],n:[2,3],r:Object.keys(g).sort().map(x=>{const [m,p]=x.split("|");return [m,p,g[x][0],n0(g[x][1])];}),f:["TOTAL / KPI","",db.RecycledProduct.length,n0(k.produced)]};}},
 employee:{t:"Employee Workload",i:"users",d:"Collections assigned per employee and kg handled.",run(){const T=[0,0,0,0,0];const rows=db.Employee.filter(e=>db.Collection.some(c=>c.EmployeeID_FK===e.EmployeeID)).map(e=>{const cs=db.Collection.filter(c=>c.EmployeeID_FK===e.EmployeeID);const L=db.CollectionWaste.filter(l=>cs.some(c=>c.CollectionID===l.CollectionID_FK));const r=[cs.length,cs.filter(c=>c.CollectionStatus==="Delivered").length,cs.filter(c=>/^Rejected/.test(c.CollectionStatus)).length,sum(L,l=>l.ActualQuantity),sum(L,l=>l.AcceptedQuantity)];r.forEach((x,i)=>T[i]+=x);return [e.EmployeeID,e.EmployeeName,e.Role,r[0],r[1],r[2],n0(r[3]||null),n0(r[4]||null)];});
  return {s:[["Employees",rows.length],["Assigned",T[0]],["Delivered",T[1]],["Collected kg",n0(T[3])]],h:["Employee ID","Employee","Role","Assigned","Delivered","Rejected","Collected kg","Accepted kg"],n:[3,4,5,6,7],r:rows,f:["TOTAL / KPI","","",T[0],T[1],T[2],n0(T[3]),n0(T[4])]};}},
 exceptions:{t:"Rejections & Exceptions",i:"triangle-alert",d:"Rejected requests, intake shortfalls and processing issues.",run(){const x=exceptions();const c=ty=>x.filter(e=>e.type===ty).length;return {s:[["Total",x.length],["Collections rejected",c("Collection rejected")],["Intake shortfalls",c("Intake shortfall")],["Processing issues",c("Processing issue")]],h:["Type","Record","Source","Date","kg","Status","Reason"],n:[4],r:x.map(e=>[e.type,e.id,e.src,e.date||"",e.kg==null?"":n0(e.kg),e.status,e.reason]),f:["Total exceptions: "+x.length,"","","","","",""]};}},
 monthly:{t:"Monthly Collection Trend",i:"calendar",d:"Requests, deliveries, rejections and kg per month.",run(){const ms=[...new Set(db.Collection.map(c=>c.RequestDate.slice(0,7)))].sort();const k=kpis();
  return {s:[["Months",ms.length],["Requests",k.requests],["Collected kg",n0(k.collected)]],h:["Month","Requests","Delivered","Rejected","Collected kg","Accepted kg"],n:[1,2,3,4,5],r:ms.map(m=>{const cs=db.Collection.filter(c=>c.RequestDate.slice(0,7)===m);const L=db.CollectionWaste.filter(l=>cs.some(c=>c.CollectionID===l.CollectionID_FK));return [m,cs.length,cs.filter(c=>c.CollectionStatus==="Delivered").length,cs.filter(c=>/^Rejected/.test(c.CollectionStatus)).length,n0(sum(L,l=>l.ActualQuantity)||null),n0(sum(L,l=>l.AcceptedQuantity)||null)];}),
   f:["TOTAL / KPI",k.requests,k.delivered,k.rejectedReq,n0(k.collected),n0(k.accepted)]};}},
 rfm:{t:"Vendor RFM Analysis",i:"badge-check",d:"Recency, frequency and accepted kg per vendor, grouped into supplier segments.",run(){const td=today(),dd=a=>Math.round((new Date(td)-new Date(a))/864e5);
  const base=db.Vendor.map(v=>{const cs=db.Collection.filter(c=>c.VendorID_FK===v.VendorID&&c.CollectionStatus==="Delivered");const last=cs.map(c=>c.CollectionDate).filter(Boolean).sort().pop();
   const m=sum(db.CollectionWaste.filter(l=>cs.some(c=>c.CollectionID===l.CollectionID_FK)),l=>l.AcceptedQuantity);return {v,f:cs.length,r:last?dd(last):null,m};});
  const seg=b=>b.f===0?"No delivery yet":b.r>90?"At risk":base.filter(x=>x.m>b.m).length<5?"Top supplier":"Regular";
  const order={"Top supplier":0,"Regular":1,"At risk":2,"No delivery yet":3};const rows=base.map(b=>[seg(b),b.v.VendorID,b.v.VendorName,b.v.Location,b.r==null?"":b.r,b.f,b.f?n0(b.m):"",b]).sort((a,b)=>order[a[0]]-order[b[0]]||b[7].m-a[7].m).map(r=>r.slice(0,7));
  const tot=sum(base,b=>b.m),cnt=s=>rows.filter(r=>r[0]===s).length,top=sum(base.filter(b=>seg(b)==="Top supplier"),b=>b.m);
  return {s:[["Top suppliers",cnt("Top supplier")+" · "+pct(tot?top/tot:0)+" of kg"],["Regular",cnt("Regular")],["At risk (90+ days)",cnt("At risk")],["No delivery yet",cnt("No delivery yet")]],h:["Segment","Vendor ID","Vendor","Location","R: days since last delivery","F: deliveries","M: accepted kg"],n:[4,5,6],r:rows,
   f:["TOTAL","",db.Vendor.length+" vendors","","",sum(base,b=>b.f),n0(tot)]};}},
 trace:{t:"Vendor → Product Traceability",i:"recycle",d:"Follows each vendor waste line through its batch to the products made.",run(){const r=[];db.CollectionWaste.filter(l=>l.BatchID_FK).forEach(l=>{const c=C(l.CollectionID_FK),b=B(l.BatchID_FK);const P=db.RecycledProduct.filter(p=>p.BatchID_FK===b.BatchID);(P.length?P:[null]).forEach(p=>r.push([V(c.VendorID_FK).VendorName,c.CollectionID,WT(l.WasteTypeID_FK).WasteTypeName,n0(l.AcceptedQuantity),b.BatchID,b.ProcessingStatus,p?p.ProductID:"",p?p.ProductType:"",p?n0(p.QuantityProduced):""]));});
  r.sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1])||a[6].localeCompare(b[6]));
  return {s:[["Trace lines",r.length],["Vendors traced",new Set(r.map(x=>x[0])).size],["Batches",new Set(r.map(x=>x[4])).size]],h:["Vendor","Collection","Waste type","Line accepted kg","Batch","Batch status","Product ID","Product","Batch product kg"],n:[3,8],r,f:["Trace lines: "+r.length,"","","","","","","",""]};}}
};
MV.reports=p=>{if(p.rep&&REPORTS[p.rep]){const R=REPORTS[p.rep],x=R.run();
 return `<div class="ph no-print"><button class="btn sec" onclick="BM.go('managerHome',{tab:'reports'})">${ic("arrow-left",16)} All reports</button><span class="sp"></span><button class="btn sec" onclick="BM.csv('${p.rep}')">${ic("download",16)} Export CSV</button><button class="btn" onclick="window.print()">${ic("printer",16)} Print / PDF</button></div>
 <div class="tw"><div class="rhead"><img src="${LOGO_FULL}" alt="Baramouda" style="height:54px" onerror="this.style.display='none'"><div style="border-inline-start:1px solid var(--line);padding-inline-start:14px"><h3>${esc(R.t)} Report</h3><p>${esc(R.d)} · Generated ${fmtD(today())} by ${esc(E(S.uid).EmployeeName)}</p></div></div>
 <div class="rsum">${x.s.map(([l,v])=>`<div><span>${l}</span><b>${v}</b></div>`).join("")}</div>
 ${tbl(x.h,x.r,{num:x.n,foot:x.f})}<div class="tfoot-note">Source: Baramouda operations data · same query logic as the MS Access report.</div></div>`;}
 return `<div class="ph"><div><h2>Reports</h2><p>Ten standard reports, calculated live from current operations data. Same definitions as the MS Access database.</p></div></div>
 <div class="rep-grid">${Object.entries(REPORTS).filter(([k])=>!isCoord()||COORD_REPS.includes(k)).map(([k,R])=>`<button class="rep" onclick="BM.go('managerHome',{tab:'reports',rep:'${k}'})"><span class="ib">${ic(R.i,19)}</span><span><b>${esc(R.t)}</b><span>${esc(R.d)}</span></span></button>`).join("")}</div>`;};
BM.csv=k=>{const x=REPORTS[k].run();const q=v=>'"'+String(v==null?"":v).replace(/"/g,'""')+'"';const s=[x.h,...x.r,x.f].map(r=>r.map(q).join(",")).join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["﻿"+s],{type:"text/csv"}));a.download="Baramouda_"+k+"_report.csv";document.body.appendChild(a);a.click();a.remove();};

/* ---------------- boot ---------------- */
load();render();
/* Live updates: every open tab/window of this browser shares one database; when another tab saves, this one refreshes. */
let pendingSync=false;const busy=()=>document.querySelector(".modal-bg,.drawer,.ovl")||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||"");
function syncNow(){pendingSync=false;try{const d=JSON.parse(localStorage.getItem(KEY));db=d&&d.Vendor?d:clone(window.SEED);}catch(e){}render();}
window.addEventListener("storage",e=>{if(e.key!==KEY&&e.key!==AKEY&&e.key!==null)return;if(busy()){pendingSync=true;return;}syncNow();});
document.addEventListener("focusout",()=>setTimeout(()=>{if(pendingSync&&!busy())syncNow();},50));
document.addEventListener("click",()=>setTimeout(()=>{if(pendingSync&&!busy())syncNow();},50));
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".ovl,.drawer,.modal-bg").forEach(x=>x.remove());});
})();
