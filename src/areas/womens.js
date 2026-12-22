/* ---------- Women's side: roadmap, people interested, costs and funding ---------- */
{
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=v=>{const n=parseFloat(String(v??"").replace(/[$,\s]/g,""));return isNaN(n)?0:n},money=n=>(n<0?"−":"")+"$"+Math.abs(Math.round(n)).toLocaleString("en-AU");
const pd=s=>{const m=String(s||"").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);return m?new Date(+m[1],m[2]-1,+m[3]):null};
const fmt=s=>{const d=pd(s);return d?d.toLocaleDateString("en-AU",{day:"numeric",month:"short",year:d.getFullYear()===new Date().getFullYear()?undefined:"numeric"}):""};
const today=new Date();today.setHours(0,0,0,0);const days=s=>{const d=pd(s);return d?Math.round((d-today)/864e5):null};
const kpi=a=>a.map(k=>`<div class="k ${k[2]||""}"><b>${esc(k[0])}</b><span>${esc(k[1])}</span></div>`).join("");
const opt=(L,v)=>L.map(x=>`<option${x===v?" selected":""}>${esc(x)}</option>`).join("");
const TABS=["WomensRoadmap","WomensInterest","WomensFunding"],VIEWS=["wroad","wpeople","wfund"];
const RST=["To do","Doing","Done"],PST=["New","Contacted","Keen","Not now"],FST=["Estimate","Asked","Confirmed"];
let S={};
const toObjs=rows=>{if(!rows||!rows.length)return[];const h=rows[0].map(x=>String(x).trim());return rows.slice(1).map(r=>{const o={};h.forEach((k,j)=>o[k]=r[j]??"");return o}).filter(o=>String(o.id||"").trim())};
function load(){S={};for(const t of TABS)S[t]=toObjs(OPS.raw[t])}
async function patch(t,o,ch,label){if(OPS.live)try{await OPS.sheet.patch(t,o.id,ch)}catch(e){OPS.toast(label+": "+OPS.errText(e));refresh();return}
 Object.assign(o,ch);OPS.toast(label+(OPS.live?" saved to the sheet.":OPS.demoNote));refresh()}
const late=(d,done)=>!done&&days(d)<0?"over":"";
function rRoad(){const R=S.WomensRoadmap,done=R.filter(r=>r.status==="Done").length,nx=R.filter(r=>r.status!=="Done").sort((a,b)=>pd(a.due_date)-pd(b.due_date))[0],I=S.WomensInterest.filter(p=>p.stage!=="Not now"),f=fund();
 $("#wrk").innerHTML=kpi([[`${done} of ${R.length}`,"steps done"],[nx?fmt(nx.due_date):"–",nx?"next: "+nx.step:"nothing left to do"],[String(I.filter(p=>p.interested_as==="Player").length),"players interested"],[money(f.gap),"still to fund for a first season (placeholder)"]]);
 $("#wroad").innerHTML=[...new Set(R.map(r=>r.phase))].map(ph=>`<div class="maph">${esc(ph)}</div><div class="scroll"><table class="stack"><thead><tr><th>Step</th><th>Led by</th><th>By</th><th>Decision needed from</th><th>Status</th></tr></thead><tbody>${R.filter(r=>r.phase===ph).map(r=>`<tr><td><strong>${esc(r.step)}</strong>${r.notes?`<div class="note" style="margin:0">${esc(r.notes)}</div>`:""}</td><td>${esc(r.owner)}</td><td class="${late(r.due_date,r.status==="Done")}">${fmt(r.due_date)}</td><td>${esc(r.decision_by||"None")}</td><td><select data-wstep="${esc(r.id)}" aria-label="Status: ${esc(r.step)}">${opt(RST,r.status)}</select></td></tr>`).join("")}</tbody></table></div>`).join("")||`<p class="note">No steps yet. Add them to the WomensRoadmap tab.</p>`}
function rPeople(){const L=S.WomensInterest,c=r=>L.filter(p=>p.interested_as===r&&p.stage!=="Not now").length;
 $("#wpk").innerHTML=kpi([[String(c("Player")),"players"],[String(c("Coach")+c("Medical")),"coaches and medical"],[String(c("Volunteer")),"volunteers"],[String(c("Sponsor or funder")),"sponsors and funders"]]);
 $("#wptable").innerHTML=L.length?`<thead><tr><th>Name</th><th>Interested as</th><th>Contact</th><th>How they heard</th><th>Next step</th><th>Stage</th></tr></thead><tbody>${L.map(p=>`<tr><td><strong>${esc(p.name)}</strong></td><td>${esc(p.interested_as)}</td><td>${esc(p.contact)}</td><td>${esc(p.source)}</td><td>${p.stage==="Not now"?"–":`${esc(p.next_action)}${p.next_action_date?` <span class="${late(p.next_action_date)}">${fmt(p.next_action_date)}</span>`:""}`}</td><td><select data-wper="${esc(p.id)}" aria-label="Stage for ${esc(p.name)}">${opt(PST,p.stage)}</select></td></tr>`).join("")}</tbody>`:`<tbody><tr><td class="note">Nobody yet.</td></tr></tbody>`}
function fund(){const s=(t,c)=>S.WomensFunding.filter(f=>f.type===t&&(!c||f.status==="Confirmed")).reduce((a,f)=>a+num(f.amount),0);const cost=s("Cost"),conf=s("Funding",1);return{cost,conf,all:s("Funding"),gap:Math.max(0,cost-conf)}}
function rFund(){const f=fund();$("#wfk").innerHTML=kpi([[money(f.cost),"first-season cost (placeholder)"],[money(f.conf),"funding confirmed"],[money(f.all-f.conf),"funding asked for or estimated"],[money(f.gap),"gap to close",f.gap?"red":""]]);
 $("#wftable").innerHTML=S.WomensFunding.length?`<thead><tr><th>Line</th><th>Amount ($)</th><th>Status</th></tr></thead>${["Cost","Funding"].map(t=>`<tbody><tr class="mhead"><td colspan="3">${t==="Cost"?"What it costs":"Who pays for it"}</td></tr>${S.WomensFunding.filter(x=>x.type===t).map(x=>`<tr><td><strong>${esc(x.line)}</strong>${x.notes?`<div class="note" style="margin:0">${esc(x.notes)}</div>`:""}</td><td><input class="pf num" type="number" min="0" step="100" inputmode="numeric" data-wamt="${esc(x.id)}" value="${esc(x.amount)}" aria-label="${esc(x.line)} amount"></td><td><select data-wfst="${esc(x.id)}" aria-label="${esc(x.line)} status">${opt(FST,x.status)}</select></td></tr>`).join("")}</tbody>`).join("")}`:`<tbody><tr><td class="note">No lines yet.</td></tr></tbody>`}
function render(v){({wroad:rRoad,wpeople:rPeople,wfund:rFund})[v]?.()}
function refresh(){const v=OPS.view();if(VIEWS.includes(v))render(v);else if(v==="home")OPS.home()}
function weekItems(){const L=[];for(const r of S.WomensRoadmap||[]){const n=days(r.due_date);if(r.status!=="Done"&&n!==null&&n<=14)L.push({ty:"Women's",n,date:r.due_date,text:`<a href="#wroad"><strong>${esc(r.step)}</strong></a>`,sub:`Women's side roadmap · ${esc(r.owner)}`,plain:r.step,act:`<button type="button" class="sbtn pri" data-wdone="${esc(r.id)}">Done</button>`})}
 for(const p of S.WomensInterest||[]){const n=days(p.next_action_date);if(p.stage!=="Not now"&&n!==null&&n<=14)L.push({ty:"Women's",n,date:p.next_action_date,text:`<a href="#wpeople"><strong>${esc(p.name)}: ${esc(p.next_action)}</strong></a>`,sub:`${esc(p.interested_as)} for the women's side`,plain:`${p.name}: ${p.next_action}`,act:""})}return L}
document.addEventListener("change",e=>{const t=e.target,d=t.dataset,f=(tab,id)=>S[tab].find(x=>x.id===id);
 if(d.wstep){const r=f("WomensRoadmap",d.wstep);patch("WomensRoadmap",r,{status:t.value},"Step")}
 else if(d.wper){const p=f("WomensInterest",d.wper);patch("WomensInterest",p,{stage:t.value},p.name)}
 else if(d.wamt||d.wfst){const x=f("WomensFunding",d.wamt||d.wfst);patch("WomensFunding",x,d.wamt?{amount:num(t.value)}:{status:t.value},x.line)}});
document.addEventListener("click",e=>{const b=e.target.closest("[data-wdone]");if(b)patch("WomensRoadmap",S.WomensRoadmap.find(x=>x.id===b.dataset.wdone),{status:"Done"},"Step")});
document.addEventListener("submit",async e=>{if(e.target.id!=="wadd")return;e.preventDefault();const v=i=>$("#wa-"+i).value.trim();
 const m=Math.max(0,...S.WomensInterest.map(p=>parseInt(String(p.id).replace(/\D/g,""))||0)),p={id:"WI"+String(m+1).padStart(2,"0"),name:v("n"),interested_as:v("r"),contact:v("c"),source:v("s"),stage:"New",next_action:v("a"),next_action_date:v("d"),notes:"",is_sample:""};
 if(OPS.live)try{await OPS.sheet.append("WomensInterest",[p])}catch(x){OPS.toast("Not saved: "+OPS.errText(x));return}
 S.WomensInterest.push(p);OPS.toast(p.name+" added"+(OPS.live?".":OPS.demoNote));e.target.reset();$("#wadd-d").open=false;refresh()});
OPS.womens={load,route:render,weekItems,VIEWS,TABS,get S(){return S}};
}
