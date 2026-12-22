/* ---------- Football operations: players and paperwork, availability, training, game plans, staff checks, gear ---------- */
{
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=v=>{const n=parseFloat(String(v??"").replace(/[$,\s]/g,""));return isNaN(n)?0:n};
const money=n=>"$"+Math.round(n).toLocaleString("en-AU");
const pad=n=>String(n).padStart(2,"0"),iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const pd=s=>{s=String(s||"").trim();let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return new Date(+m[1],m[2]-1,+m[3]);m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?new Date(+m[3],m[2]-1,+m[1]):null};
const dt=(s,o)=>{const d=pd(s);return d?d.toLocaleDateString("en-AU",o):""};
const fmt=s=>dt(s,{day:"numeric",month:"short"}),fmtY=s=>dt(s,{day:"numeric",month:"short",year:"numeric"}),fmtW=s=>dt(s,{weekday:"short",day:"numeric",month:"short"});
const today=new Date();today.setHours(0,0,0,0);const TODAY=iso(today);
const days=s=>{const d=pd(s);return d?Math.round((d-today)/864e5):null};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
const when=n=>n===null?"":n===0?"today":n<0?`${-n} day${n===-1?"":"s"} overdue`:n===1?"tomorrow":`in ${n} days`;
const pl=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const toast=m=>OPS.toast(m);
const copy=(t,m)=>navigator.clipboard?.writeText(t).then(()=>toast(m),()=>toast("Copy was blocked by the browser."));
const kpi=a=>a.map(k=>`<div class="k ${k[2]||""}"><b>${esc(k[0])}</b><span>${esc(k[1])}</span></div>`).join("");
const st=s=>`<span class="fst ${esc(s)}">${esc(s)}</span>`;
const opt=(L,v)=>L.map(x=>{const[k,t]=Array.isArray(x)?x:[x,x];return`<option value="${esc(k)}"${String(k)===String(v??"")?" selected":""}>${esc(t)}</option>`}).join("");
const none=(n,t)=>`<tbody><tr><td colspan="${n}" class="note">${t}</td></tr></tbody>`;
const TABS=["Players","PlayerCheckItems","PlayerChecks","FootballStaff","GameRoles","PracticeMatches","GameRoster","GamePlans","GameTaskTemplates","GameTasks","Training","Gear","GearIssued"];
const VIEWS=["footy","fplayers","favail","ftraining","fgames","fgame","fstaff","fgear"];
const TS=["Full","Modified","Unavailable"],CS=["Needed","Sent","Done","Not needed"];
const EXPIRY=[["wwcc_expiry","Working with Children Check"],["first_aid_expiry","First aid"],["accreditation_expiry","Accreditation"]];
let S={},SE="2027",curG=null;
const toObjs=rows=>{if(!rows||!rows.length)return[];const h=rows[0].map(x=>String(x).trim());return rows.slice(1).filter(r=>r.some(x=>String(x??"").trim()!=="")).map(r=>{const o={};h.forEach((k,j)=>o[k]=r[j]??"");return o})};
const nm=p=>`${p.first_name} ${p.last_name}`.trim();
const PL=id=>S.Players.find(p=>p.id===id),FS=id=>S.FootballStaff.find(p=>p.id===id),GE=id=>S.Gear.find(g=>g.id===id);
const personName=id=>{const p=PL(id);if(p)return nm(p);const s=FS(id);return s?s.name:id};
const isHome=g=>/home/i.test(g.home_away);
const squad=()=>S.Players.filter(p=>p.list_status!=="Left"),isL=p=>/primary|development/i.test(p.list_status),listed=()=>S.Players.filter(isL);
const checks=id=>S.PlayerChecks.filter(c=>c.player_id===id&&String(c.season)===SE&&c.status!=="Not needed");
const itemOf=n=>S.PlayerCheckItems.find(i=>i.item===n)||{};
const listFull=(s,p)=>{const m={Primary:num(S.set.list_primary_max)||30,Development:num(S.set.list_development_max)||14}[s];return m&&(!p||p.list_status!==s)&&S.Players.filter(x=>x.list_status===s).length>=m?`The ${s.toLowerCase()} list is full (${m} players). Move someone off it first.`:""};
const owes=id=>checks(id).filter(c=>c.status!=="Done");
const canPlay=p=>isL(p)&&checks(p.id).some(c=>itemOf(c.item).needed_before==="Playing")&&!owes(p.id).some(c=>itemOf(c.item).needed_before==="Playing");
const lateBack=p=>p.training_status!=="Full"&&p.expected_back&&days(p.expected_back)<0;
const backTxt=p=>p.expected_back?`${fmt(p.expected_back)}${lateBack(p)?' <span class="flag">needs an update</span>':""}`:"Not set";

function load(){const raw=OPS.raw;S={};for(const t of TABS)S[t]=toObjs(raw[t]);
 S.Fixtures=toObjs(raw.Fixtures);S.set={};for(const r of toObjs(raw.Settings))S.set[r.key]=r.value;SE=String(S.set.season||"2027");
 S.games=[...S.PracticeMatches.map(g=>({...g,key:g.id})),...S.Fixtures.map(g=>({...g,key:g.round}))].filter(g=>pd(g.date)).sort((a,b)=>pd(a.date)-pd(b.date))}
async function save(label,adds,patches,apply){
 if(OPS.live)try{for(const[t,o]of adds)if(o.length)await OPS.sheet.append(t,o);for(const[t,o,ch]of patches)await OPS.sheet.patch(t,o.id,ch)}
  catch(e){toast(label+": "+OPS.errText(e)+" Refresh to check the Sheet.");return false}
 for(const[t,o]of adds)S[t].push(...o);for(const[,o,ch]of patches)Object.assign(o,ch);if(apply)apply();
 toast(label+(OPS.live?" saved to the sheet.":OPS.demoNote));return true}
const nextId=(t,pre,w)=>{let m=Math.max(0,...S[t].map(o=>parseInt(String(o.id||"").replace(/\D/g,""))||0));return()=>pre+String(++m).padStart(w,"0")};

/* ---------- games ---------- */
const nextGame=()=>S.games.find(g=>days(g.date)>=0);
const title=g=>`${g.key}: ${g.opponent&&g.opponent!=="TBC"?(isHome(g)?"v ":"at ")+g.opponent:"opponent to be confirmed"}`;
const roleNeed=(r,g)=>num(isHome(g)?r.needed_home:r.needed_away);
function gstate(g){const T=S.GameTasks.filter(t=>t.game===g.key),plan=S.GamePlans.find(p=>p.game===g.key),R=S.GameRoster.filter(r=>r.game===g.key);
 let need=0,filled=0,conf=0;const short=[];for(const r of S.GameRoles){const n=roleNeed(r,g),L=R.filter(x=>x.role===r.role);need+=n;filled+=Math.min(n,L.length);conf+=Math.min(n,L.filter(x=>x.status==="Confirmed").length);if(L.length<n)short.push(`${r.role}${n-L.length>1?" ×"+(n-L.length):""}`)}
 return{T,plan,R,need,filled,conf,short,done:T.filter(t=>t.status==="Done").length,late:T.filter(t=>t.status!=="Done"&&days(t.due_date)<0).length,started:!!(plan||T.length)}}
const prog=(a,b)=>`<div class="prog" style="margin:0"><div class="mini"><i style="width:${b?Math.round(a/b*100):0}%"></i></div>${a} of ${b}</div>`;

/* ---------- what's on at the club the same day ---------- */
function alsoOn(ds){const E=OPS.ev&&OPS.ev.S;const o=[];if(!E||!E.Events)return o;
 for(const e of E.Events)if(e.date===ds&&e.status!=="Cancelled"&&/coburg city oval|parkview/i.test(e.venue))o.push(e.event);
 for(const h of E.VenueHire)if(h.date===ds&&h.status!=="Lost")o.push(`Room hire: ${h.client}`);
 for(const g of S.games)if(g.date===ds)o.push(`${g.key} ${isHome(g)?"home":"away"} game`);return o}
const sesOf=(a,b)=>S.Training.filter(t=>{const n=days(t.date);return n!==null&&n>=a&&n<=b}).sort((x,y)=>pd(x.date)-pd(y.date));

/* ---------- football week ---------- */
function rWeek(){const sq=squad(),out=sq.filter(p=>p.training_status!=="Full"),g=nextGame();
 if(!sq.length){$("#fk").innerHTML="";$("#fnext").innerHTML=`<div class="box"><h4>No players yet</h4><p>Add the squad under Players and the rest of this page fills in.</p></div>`}
 else $("#fk").innerHTML=kpi([[`${sq.length-out.length} of ${sq.length}`,"players in full training"],[`${listed().filter(canPlay).length} of ${listed().length}`,"listed players cleared to play"],
  [g?when(days(g.date)):"–",g?`until ${g.key} (${isHome(g)?"home":"away"})`:"no games in the fixture"],[String(expiring().filter(x=>x.n<0).length),"staff checks out of date",expiring().some(x=>x.n<0)?"red":""]]);
 if(g&&sq.length){const s=gstate(g);$("#fnext").innerHTML=`<div class="ehead"><div><h2>${esc(title(g))}</h2><p>${fmtW(g.date)} · ${isHome(g)?"home":"away"} · ${esc(g.venue)}${s.plan?.first_bounce?` · first bounce ${esc(s.plan.first_bounce)}`:""}</p><p>${s.started?`${s.done} of ${s.T.length} jobs done · ${s.conf} of ${s.need} game day roles confirmed`:"No game plan yet"}</p></div><div class="acts"><a class="btn" style="text-decoration:none" href="#game=${encodeURIComponent(g.key)}">Open game plan</a></div></div>`}
 const W=sesOf(0,6);$("#fweek").innerHTML=W.map(t=>{const a=alsoOn(t.date);return`<div class="box ${esc(t.status)}"><h4>${fmtW(t.date)}${days(t.date)===0?" · today":""}</h4><strong>${esc(t.type)}</strong><div>${esc(t.start)} to ${esc(t.end)} · ${esc(t.venue)}</div>${t.status==="Cancelled"?'<div class="over">Cancelled</div>':""}${t.notes?`<div class="note" style="margin:4px 0 0">${esc(t.notes)}</div>`:""}${a.length?`<div class="note" style="margin:4px 0 0">Also on: ${a.map(esc).join(", ")}</div>`:""}</div>`}).join("")||`<p class="note">No training in the next seven days.</p>`;
 $("#fout").innerHTML=out.length?`<thead><tr><th>Player</th><th>Status</th><th>Expected back</th><th>Can do</th></tr></thead><tbody>${out.sort((a,b)=>String(a.expected_back||"9").localeCompare(String(b.expected_back||"9"))).map(p=>`<tr><td><button type="button" class="lnk" data-fp="${esc(p.id)}"><strong>${esc(nm(p))}</strong></button></td><td>${st(p.training_status)}</td><td>${backTxt(p)}</td><td>${esc(p.available_note)}</td></tr>`).join("")}</tbody>`:none(4,"Everyone is in full training.");
 $("#fowe").innerHTML=itemRows().filter(i=>i.open).map(i=>`<button type="button" class="row" data-fitem="${esc(i.item)}"><span class="d ${i.n<0?"late":""}">${fmt(i.due_date)}</span><div><strong>${esc(i.item)}</strong><div class="note" style="margin:0">${pl(i.open,"player")} to go · needed before ${esc(String(i.needed_before).toLowerCase())}</div></div></button>`).join("")||`<p class="note" style="padding:10px 12px;margin:0">All paperwork is in.</p>`}

/* ---------- players ---------- */
function itemRows(){const ids=new Set(squad().map(p=>p.id));return S.PlayerCheckItems.map(i=>{const C=S.PlayerChecks.filter(c=>c.item===i.item&&String(c.season)===SE&&ids.has(c.player_id)&&c.status!=="Not needed"),c=s=>C.filter(x=>x.status===s).length;
 return{...i,all:C.length,done:c("Done"),sent:c("Sent"),need:c("Needed"),open:C.length-c("Done"),n:days(i.due_date),who:C.filter(x=>x.status!=="Done").map(x=>PL(x.player_id))}}).sort((a,b)=>(pd(a.due_date)||0)-(pd(b.due_date)||0))}
let itemF="";
function rPlayers(){const I=itemRows(),sq=squad(),L=listed(),spon=L.filter(p=>p.sponsor_partner_id).length,cnt=s=>sq.filter(p=>p.list_status===s).length;
 $("#fpk").innerHTML=kpi([[`${cnt("Primary")} of ${num(S.set.list_primary_max)||30}`,"primary list places filled"],[`${cnt("Development")} of ${num(S.set.list_development_max)||14}`,"development list places filled"],[String(L.filter(p=>p.u21==="Yes").length),"listed players aged 21 or under (at least three on every team sheet)"],[`${L.filter(canPlay).length} of ${L.length}`,"listed players cleared to play"],[`${spon} of ${L.length}`,"listed players with a player sponsor"]]);
 $("#fitems").innerHTML=`<thead><tr><th>Form</th><th>Needed by</th><th>In</th><th>Sent out</th><th>Not started</th><th></th></tr></thead><tbody>${I.map(i=>`<tr><td><strong>${esc(i.item)}</strong><div class="note" style="margin:0">${esc(i.why)}</div></td><td class="${i.open&&i.n<0?"over":""}">${fmt(i.due_date)}<div class="note" style="margin:0">before ${esc(String(i.needed_before).toLowerCase())}</div></td><td>${prog(i.done,i.all)}</td><td>${i.sent}</td><td>${i.need}</td><td>${i.open?`<button type="button" class="sbtn" data-fitem="${esc(i.item)}">See who</button> <button type="button" class="sbtn" data-fremind="${esc(i.item)}">Copy reminder</button>`:""}</td></tr>`).join("")}</tbody>`;
 const pp=$("#fpp");if(pp.options.length<2)pp.insertAdjacentHTML("beforeend",opt([...new Set(sq.map(p=>p.position))].filter(Boolean).sort()));
 const q=$("#fpq").value.trim().toLowerCase(),f=$("#fpf").value,po=pp.value;
 const F=sq.filter(p=>(!q||`${nm(p)} ${p.jumper} ${p.suburb}`.toLowerCase().includes(q))&&(!po||p.position===po)&&(!itemF||owes(p.id).some(c=>c.item===itemF))
  &&(!f||(f==="owe"?owes(p.id).length:f==="notready"?isL(p)&&!canPlay(p):f==="new"?p.new_this_season==="Yes":f==="train"?p.list_status==="Train-on":isL(p)&&!p.sponsor_partner_id))).sort((a,b)=>a.last_name.localeCompare(b.last_name));
 $("#fpcount").innerHTML=`${pl(F.length,"player")}${itemF?` who owe: <strong>${esc(itemF)}</strong> <button type="button" class="sbtn" data-fitem="">Show everyone</button>`:""}`;
 $("#fptable").innerHTML=F.length?`<thead><tr><th>No.</th><th>Player</th><th>Position</th><th>List</th><th>Paperwork</th><th>Cleared to play</th><th>Training</th><th>Player sponsor</th></tr></thead><tbody>${F.map(p=>{const c=checks(p.id),d=c.filter(x=>x.status==="Done").length;return`<tr><td>${esc(p.jumper||"–")}</td><td><button type="button" class="lnk" data-fp="${esc(p.id)}"><strong>${esc(nm(p))}</strong></button>${p.new_this_season==="Yes"?' <span class="tag">New</span>':""}${p.u21==="Yes"?' <span class="tag">21 or under</span>':""}</td><td>${esc(p.position)}</td><td>${esc(p.list_status)}</td><td>${prog(d,c.length)}</td><td>${!isL(p)?"Not listed":canPlay(p)?'<span class="pos">Yes</span>':'<span class="over">Not yet</span>'}</td><td>${st(p.training_status)}</td><td>${p.sponsor_partner_id?esc(OPS.hub.nameOf(p.sponsor_partner_id)):isL(p)?'<span class="note">Available to sell</span>':"–"}</td></tr>`}).join("")}</tbody>`:none(8,"No players match.")}
function openPlayer(id){const p=PL(id);if(!p)return;const C=S.PlayerChecks.filter(c=>c.player_id===id&&String(c.season)===SE),G=S.GearIssued.filter(g=>g.person_id===id&&!g.returned_date);
 const tel=v=>v?`<a href="tel:${esc(String(v).replace(/\s/g,""))}">${esc(v)}</a>`:"–";
 panel(id,nm(p),`${p.jumper?"No. "+esc(p.jumper)+" · ":""}${esc(p.position)} · ${esc(p.list_status)}`,`
 <div class="box"><h4>Contact</h4><dl><dt>Mobile</dt><dd>${tel(p.phone)}</dd><dt>Email</dt><dd>${p.email?`<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`:"–"}</dd><dt>Suburb</dt><dd>${esc(p.suburb||"–")}</dd><dt>In an emergency</dt><dd>${esc(p.emergency_contact||"Not given")} ${p.emergency_phone?tel(p.emergency_phone):""}</dd></dl></div>
 <form class="box" id="fpst" data-p="${esc(id)}"><h4>Training status</h4><div class="two"><label>Status<select id="fs-s">${opt(TS,p.training_status)}</select></label><label>Expected back<input id="fs-b" type="date" value="${esc(p.expected_back)}"></label></div><label>What they can do<input id="fs-n" value="${esc(p.available_note)}" placeholder="e.g. running only, no contact"></label><p class="note" style="margin-top:0">Say what they can do, not what's wrong. Last updated ${fmt(p.status_updated)||"never"}.</p><button class="btn" type="submit">Save status</button></form>
 <div class="box"><h4>Paperwork for ${esc(SE)}</h4>${C.map(c=>`<div class="del"><span>${esc(c.item)}<br><small class="note">${c.status==="Done"?`in ${fmt(c.done_date)}`:`needed by ${fmt(itemOf(c.item).due_date)}`}</small></span><select data-fcheck="${esc(c.id)}" aria-label="${esc(c.item)}">${opt(CS,c.status)}</select></div>`).join("")||`<p class="note">No paperwork list yet.</p>`}</div>
 <form class="box" id="fpdet" data-p="${esc(id)}"><h4>List details</h4><div class="two"><label>Jumper number<input id="fd-j" inputmode="numeric" value="${esc(p.jumper)}"></label><label>List<select id="fd-l">${opt(["Primary","Development","Train-on","Left"],p.list_status)}</select></label></div><label>Player sponsor<select id="fd-s"><option value="">None yet</option>${opt(OPS.hub.S.Partners.filter(x=>x.renewal_stage!=="Lost").map(x=>[x.id,x.partner]),p.sponsor_partner_id)}</select></label><div class="acts"><button class="btn" type="submit">Save details</button>${p.sponsor_partner_id?`<button type="button" class="btn btn3" data-fpartner="${esc(p.sponsor_partner_id)}">Open sponsor</button>`:""}</div></form>
 <div class="box"><h4>Club gear they have</h4>${G.map(g=>issuedRow(g,false)).join("")||`<p class="note" style="margin:0">Nothing handed out.</p>`}</div>`)}

/* ---------- availability ---------- */
function rAvail(){const sq=squad(),c=s=>sq.filter(p=>p.training_status===s).length,lt=sq.filter(lateBack).length;
 $("#fak").innerHTML=kpi([[String(c("Full")),"in full training"],[String(c("Modified")),"modified training"],[String(c("Unavailable")),"unavailable"],[String(lt),"return dates passed",lt?"red":""]]);
 const f=$("#faf").value,o={Unavailable:0,Modified:1,Full:2};
 const L=sq.filter(p=>!f||(f==="out"?p.training_status!=="Full":lateBack(p))).sort((a,b)=>o[a.training_status]-o[b.training_status]||a.last_name.localeCompare(b.last_name));
 $("#fatable").innerHTML=L.length?`<thead><tr><th>Player</th><th>Position</th><th>Status</th><th>Expected back</th><th>What they can do</th><th>Updated</th></tr></thead><tbody>${L.map(p=>`<tr><td><button type="button" class="lnk" data-fp="${esc(p.id)}"><strong>${esc(nm(p))}</strong></button></td><td>${esc(p.position)}</td><td><select data-fstat="${esc(p.id)}" aria-label="Status for ${esc(nm(p))}">${opt(TS,p.training_status)}</select></td><td>${p.training_status==="Full"?"":backTxt(p)}</td><td>${esc(p.available_note)}</td><td>${fmt(p.status_updated)}</td></tr>`).join("")}</tbody>`:none(6,"No players here.")}
function availText(){const sq=squad();return`Availability, ${fmtW(TODAY)}\n\nFull training: ${sq.filter(p=>p.training_status==="Full").length} of ${sq.length}\n`+["Modified","Unavailable"].map(s=>{const L=sq.filter(p=>p.training_status===s);return`\n${s}:\n`+(L.map(p=>`- ${nm(p)}${p.available_note?`: ${p.available_note}`:""}${p.expected_back?` (${lateBack(p)?"was due":"expected"} back ${fmt(p.expected_back)})`:""}`).join("\n")||"- nobody")}).join("\n")}

/* ---------- training ---------- */
const SST=["Planned","Changed","Cancelled","Done"];
function rTraining(){const P=S.Training.filter(t=>t.attended!==""&&t.status!=="Cancelled").sort((a,b)=>pd(b.date)-pd(a.date)),l5=P.slice(0,5),avg=l5.length?Math.round(l5.reduce((a,t)=>a+num(t.attended),0)/l5.length):0,N=sesOf(0,13),miss=S.Training.filter(t=>days(t.date)<0&&t.attended===""&&t.status!=="Cancelled");
 $("#ftk").innerHTML=kpi([[String(sesOf(0,6).filter(t=>t.status!=="Cancelled").length),"sessions in the next 7 days"],[l5.length?String(avg):"–","average attendance, last five sessions"],[String(squad().filter(p=>p.training_status==="Full").length),"players in full training"],[String(miss.length),"sessions missing a headcount",miss.length?"red":""]]);
 $("#ftnext").innerHTML=N.length?`<thead><tr><th>When</th><th>Session</th><th>Where</th><th>Run by</th><th>Also on that day</th><th>Status</th></tr></thead><tbody>${N.map(t=>`<tr><td><strong>${fmtW(t.date)}</strong><br>${esc(t.start)} to ${esc(t.end)}</td><td>${esc(t.type)}${t.notes?`<div class="note" style="margin:0">${esc(t.notes)}</div>`:""}</td><td>${esc(t.venue)}</td><td>${esc(t.lead)}</td><td>${alsoOn(t.date).map(x=>`<span class="flag soft">${esc(x)}</span>`).join(" ")||"Nothing else"}</td><td><select data-fses="${esc(t.id)}" aria-label="Status for ${fmtW(t.date)}">${opt(SST,t.status)}</select> <button type="button" class="sbtn" data-fedit="${esc(t.id)}">Change</button></td></tr>`).join("")}</tbody>`:none(6,"No sessions in the next two weeks. Add one below.");
 const R=[...miss,...P].filter(t=>days(t.date)<=0).sort((a,b)=>pd(b.date)-pd(a.date)).slice(0,12);
 $("#ftpast").innerHTML=R.length?`<thead><tr><th>Session</th><th>Type</th><th>Players there</th></tr></thead><tbody>${R.map(t=>`<tr><td>${fmtW(t.date)}</td><td>${esc(t.type)}</td><td><input class="pf num" type="number" min="0" inputmode="numeric" data-fatt="${esc(t.id)}" value="${esc(t.attended)}" aria-label="Players at ${fmtW(t.date)}"></td></tr>`).join("")}</tbody>`:none(3,"No sessions yet.")}
function openSes(id){const t=S.Training.find(x=>x.id===id);if(!t)return;panel(id,t.type,fmtW(t.date),`<form class="box" id="fsed" data-t="${esc(id)}"><h4>Change this session</h4><div class="two"><label>Date<input id="se-d" type="date" value="${esc(t.date)}" required></label><label>Where<input id="se-v" value="${esc(t.venue)}" required></label><label>Start<input id="se-s" value="${esc(t.start)}" required></label><label>Finish<input id="se-e" value="${esc(t.end)}" required></label></div><label>Note for players<input id="se-n" value="${esc(t.notes)}" placeholder="e.g. moved inside: storm forecast"></label><button class="btn" type="submit">Save change</button><p class="note">Saving marks the session as Changed. Then copy this week for players to let them know.</p></form>`)}
function weekText(){const W=sesOf(0,6);return`Training this week\n\n`+(W.map(t=>`${fmtW(t.date)}: ${t.status==="Cancelled"?`${t.type} CANCELLED`:`${t.type}, ${t.start} to ${t.end}, ${t.venue}`}${t.status==="Changed"?" (CHANGED)":""}${t.notes?`. ${t.notes}`:""}`).join("\n")||"No sessions.")+`\n\nCan't make it? Tell the team manager before the session.`}

/* ---------- games list and one game ---------- */
function rGames(){$("#fgtable").innerHTML=S.games.length?`<thead><tr><th>Date</th><th>Game</th><th>Where</th><th>Jobs</th><th>Roles filled</th><th>Travel</th><th></th></tr></thead><tbody>${S.games.map(g=>{const s=gstate(g),past=days(g.date)<0;return`<tr${past?' style="opacity:.65"':""}><td>${fmtW(g.date)}</td><td><strong>${esc(title(g))}</strong></td><td>${isHome(g)?"Home":"Away"} · ${esc(g.venue)}</td><td>${s.T.length?prog(s.done,s.T.length)+(s.late?`<span class="over">${s.late} overdue</span>`:""):"–"}</td><td>${s.started?prog(s.filled,s.need):"–"}</td><td>${s.plan?esc(s.plan.transport||"Not set"):"–"}</td><td>${s.started?`<a class="sbtn" style="text-decoration:none;display:inline-flex;align-items:center" href="#game=${encodeURIComponent(g.key)}">Open plan</a>`:`<button type="button" class="sbtn pri" data-fstart="${esc(g.key)}">Start plan</button>`}</td></tr>`}).join("")}</tbody>`:none(7,"No games yet. Add them to the Fixtures tab.")}
async function startPlan(k){const g=S.games.find(x=>x.key===k);if(!g)return;const tid=nextId("GameTasks","GT",3),T=S.GameTaskTemplates.filter(t=>/both/i.test(t.home_away)||/home/i.test(t.home_away)===isHome(g)).sort((a,b)=>num(b.days_before)-num(a.days_before)).map(t=>({id:tid(),game:k,task:t.task,due_date:addD(g.date,-num(t.days_before)),owner:t.owner,status:"To do",notes:"",is_sample:""}));
 const p={id:nextId("GamePlans","GP",3)(),game:k,first_bounce:"",arrive:"",transport:isHome(g)?"Own cars":"",depart:"",transport_status:isHome(g)?"Not needed":"To book",food:"",jumper:isHome(g)?"Home jumper":"Clash jumper",opposition_contact:"",message_note:"",is_sample:""};
 if(await save(`${k} plan started with ${T.length} jobs`,[["GameTasks",T],["GamePlans",[p]]],[]))location.hash="game="+encodeURIComponent(k)}
function gameMsg(g,p){return`${title(g)}\n${dt(g.date,{weekday:"long",day:"numeric",month:"long"})}, ${isHome(g)?"home":"away"}\n\nWhere: ${!g.venue||g.venue==="TBC"?"to be confirmed":g.venue}\nFirst bounce: ${p.first_bounce||"to be confirmed"}\nBe there by: ${p.arrive||"to be confirmed"}\nTravel: ${p.transport||"to be confirmed"}${p.depart?`, leaves ${p.depart}`:""}\nWear: ${p.jumper||"to be confirmed"}\nFood: ${p.food||"bring your own"}${p.message_note?`\n${p.message_note}`:""}\n\nRunning late or can't make it? Call the team manager.`}
function rGame(){const g=S.games.find(x=>x.key===curG);if(!g){location.hash="fgames";return}const s=gstate(g),p=s.plan,i=S.games.indexOf(g),E=OPS.ev.S,ev=(E.Events||[]).filter(e=>e.date===g.date&&e.status!=="Cancelled"),pr=S.games[i-1],nx=S.games[i+1];
 const lk=(x,t)=>x?`<a class="back" href="#game=${encodeURIComponent(x.key)}">${t}</a>`:"";
 const head=`<div style="display:flex;gap:16px;flex-wrap:wrap"><a class="back" href="#fgames">All games</a>${lk(pr,"Previous: "+esc(pr?.key))}${lk(nx,"Next: "+esc(nx?.key))}</div><div class="ehead"><div><h2>${esc(title(g))}</h2><p>${fmtW(g.date)} · ${isHome(g)?"home":"away"} · ${esc(g.venue)} · ${days(g.date)<0?"played":when(days(g.date))}</p></div>${p?`<div class="acts"><button type="button" class="btn" data-fmsg="${esc(g.key)}">Copy player message</button></div>`:""}</div>`;
 if(!s.started){$("#fgame").innerHTML=head+`<div class="box"><h4>No plan for this game yet</h4><p>Starting one copies the ${isHome(g)?"home":"away"} checklist, with every due date worked out from game day.</p><button type="button" class="btn" data-fstart="${esc(g.key)}">Start plan</button></div>`;return}
 const L=listed(),ready=L.filter(x=>canPlay(x)&&x.training_status==="Full").length;
 const F=[["first_bounce","First bounce","2:10pm"],["arrive","Players arrive by","12:15pm"],["transport","Travel","Bus, or own cars"],["depart","Bus leaves",""],["food","Food","Recovery meals in the rooms"],["jumper","Jumper","Home jumper"],["opposition_contact","Other club's contact","Name and number"],["message_note","Extra line for players",""]];
 $("#fgame").innerHTML=head+`<div class="kpis">${kpi([[`${s.done} of ${s.T.length}`,"jobs done"+(s.late?`, ${s.late} overdue`:""),s.late?"red":""],[`${s.conf} of ${s.need}`,"game day roles confirmed"],[String(ready),"listed players fit and cleared to play today"],[p?.transport_status||"Not set","travel"]])}</div>
 <div class="grid2"><div><h2>Jobs</h2><div class="list">${s.T.sort((a,b)=>pd(a.due_date)-pd(b.due_date)).map(t=>`<label class="task ${t.status==="Done"?"done":""}" style="margin:0;color:inherit"><input type="checkbox" class="chk" data-ftask="${esc(t.id)}" ${t.status==="Done"?"checked":""}><span class="tx">${esc(t.task)}</span><span class="own">${esc(t.owner)}</span><span class="when ${t.status!=="Done"&&days(t.due_date)<0?"over":""}">${fmt(t.due_date)}</span></label>`).join("")||`<p class="note" style="padding:10px 12px;margin:0">No jobs yet.</p>`}</div>
 <h2 style="margin-top:22px">Who's working</h2><div class="list">${S.GameRoles.filter(r=>roleNeed(r,g)>0).map(r=>{const N=roleNeed(r,g),R=s.R.filter(x=>x.role===r.role),on=new Set(s.R.map(x=>x.staff_id)),m=String(r.staff_role_match||"").toLowerCase(),A=S.FootballStaff.filter(x=>x.active!=="No"&&!on.has(x.id)),fit=A.filter(x=>m&&x.role.toLowerCase().includes(m)),oth=A.filter(x=>!fit.includes(x));
  return`<div class="rost"><strong>${esc(r.role)}<br><small class="${R.length<N?"over":"note"}">${R.length} of ${N}</small></strong><div class="who">${R.map(x=>`<button type="button" data-fros="${esc(x.id)}" title="Tap to change between Asked and Confirmed">${esc(personName(x.staff_id))} ${st(x.status)}${expired(x.staff_id).length?' <span class="flag">check expired</span>':""}</button>`).join("")||'<span class="note" style="margin:0">Nobody yet</span>'}</div>${R.length<N?`<select data-frole="${esc(r.role)}" aria-label="Add ${esc(r.role)}"><option value="">Add…</option>${fit.length?`<optgroup label="Usual role">${opt(fit.map(x=>[x.id,x.name]))}</optgroup>`:""}<optgroup label="Everyone else">${opt(oth.map(x=>[x.id,`${x.name} (${x.role})`]))}</optgroup></select>`:"<span></span>"}</div>`}).join("")}</div><p class="note">Tap a name to switch between Asked and Confirmed.</p></div>
 <div>${p?`<h2>Game details</h2><form class="box" id="fplan" data-g="${esc(p.id)}">${F.map(([k,l,h])=>`<label>${l}<input id="gp-${k}" value="${esc(p[k])}" placeholder="${esc(h)}"></label>`).join("")}<label>Travel booking<select id="gp-transport_status">${opt(["Not needed","To book","Booked"],p.transport_status)}</select></label><button class="btn" type="submit">Save details</button></form>`:""}
 <h2 style="margin-top:20px">Also on that day</h2><div class="list">${ev.map(e=>`<button type="button" class="row" data-ev="${esc(e.id)}"><div><strong>${esc(e.event)}</strong><div class="note" style="margin:0">${esc(e.time)} · ${esc(e.venue)}</div></div></button>`).join("")||`<p class="note" style="padding:10px 12px;margin:0">No club events or hospitality booked.</p>`}</div></div></div>`}

/* ---------- staff checks ---------- */
function expiring(){const o=[];for(const s of S.FootballStaff)if(s.active!=="No")for(const[k,l]of EXPIRY)if(s[k])o.push({s,k,l:k==="accreditation_expiry"&&s.accreditation?s.accreditation+" accreditation":l,n:days(s[k]),d:s[k]});return o.filter(x=>x.n!==null&&x.n<=60).sort((a,b)=>a.n-b.n)}
const expired=id=>expiring().filter(x=>x.s.id===id&&x.n<0);
function rStaff(){const A=S.FootballStaff.filter(s=>s.active!=="No"),X=expiring(),ex=X.filter(x=>x.n<0).length,nw=A.filter(s=>!s.wwcc_expiry).length;
 $("#fsk").innerHTML=kpi([[String(A.length),"people around the team"],[String(A.filter(s=>s.engaged_as==="Volunteer").length),"of them volunteers"],[String(ex),"checks out of date",ex?"red":""],[String(X.length-ex),"run out in the next 60 days"],[String(nw),"with no Working with Children Check on file",nw?"red":""]]);
 const c=(s,k)=>{if(!s[k])return k==="wwcc_expiry"?'<span class="flag">None on file</span>':"–";const n=days(s[k]);return n<0?`<span class="flag">Expired ${fmtY(s[k])}</span>`:n<=60?`<span class="flag soft">${fmtY(s[k])}</span>`:fmtY(s[k])};
 $("#fstable").innerHTML=A.length?`<thead><tr><th>Name</th><th>Role</th><th>Engaged as</th><th>Working with Children Check</th><th>First aid</th><th>Accreditation</th></tr></thead><tbody>${A.map(s=>`<tr><td><button type="button" class="lnk" data-fsp="${esc(s.id)}"><strong>${esc(s.name)}</strong></button></td><td>${esc(s.role)}</td><td>${esc(s.engaged_as)}</td><td>${c(s,"wwcc_expiry")}</td><td>${c(s,"first_aid_expiry")}</td><td>${s.accreditation?`${esc(s.accreditation)}: ${c(s,"accreditation_expiry")}`:"–"}</td></tr>`).join("")}</tbody>`:none(6,"Nobody added yet.")}
function openStaff(id){const s=FS(id);if(!s)return;const G=S.GameRoster.filter(r=>r.staff_id===id);panel(id,s.name,`${esc(s.role)} · ${esc(s.engaged_as)}`,`<div class="box"><h4>Contact</h4><dl><dt>Mobile</dt><dd><a href="tel:${esc(String(s.phone).replace(/\s/g,""))}">${esc(s.phone)}</a></dd><dt>Email</dt><dd><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></dd></dl></div>
 <form class="box" id="fsf" data-s="${esc(id)}"><h4>Checks: the date each runs out</h4>${EXPIRY.map(([k,l])=>`<label>${l}<input id="fx-${k}" type="date" value="${esc(s[k])}"></label>`).join("")}<button class="btn" type="submit">Save dates</button></form>
 <div class="box"><h4>Game days</h4>${G.map(r=>`<div class="del"><span>${esc(r.game)}: ${esc(r.role)}</span>${st(r.status)}</div>`).join("")||`<p class="note" style="margin:0">Not on a roster yet.</p>`}</div>`)}

/* ---------- gear ---------- */
const gname=g=>g?`${g.item}${g.size?`, ${g.size}`:""}`:"";
const low=()=>S.Gear.filter(g=>num(g.in_stock)<num(g.reorder_at));
const issuedRow=(i,who)=>`<div class="del" style="${who?"padding:8px 12px":""}"><span>${who?`<strong>${esc(personName(i.person_id))}</strong><br>`:""}${esc(gname(GE(i.gear_id)))}${num(i.qty)>1?` ×${esc(i.qty)}`:""} <small class="note">since ${fmt(i.issued_date)}</small></span><button type="button" class="sbtn" data-fback="${esc(i.id)}">Returned</button></div>`;
let gAll=false;
function rGear(){const Lw=low(),O=S.GearIssued.filter(i=>!i.returned_date),val=S.Gear.reduce((a,g)=>a+num(g.in_stock)*num(g.unit_cost),0);
 $("#fgk").innerHTML=kpi([[money(val),"stock on the shelf, at cost"],[String(Lw.length),"items below their reorder level",Lw.length?"red":""],[String(O.reduce((a,i)=>a+num(i.qty),0)),"items out with players and staff"]]);
 $("#fgstock").innerHTML=S.Gear.length?`<thead><tr><th>Item</th><th>Type</th><th>In stock</th><th>Reorder below</th><th>Supplier</th></tr></thead><tbody>${S.Gear.map(g=>`<tr><td><strong>${esc(gname(g))}</strong></td><td>${esc(g.category)}</td><td><input class="pf num" type="number" min="0" inputmode="numeric" data-fqty="${esc(g.id)}" value="${esc(g.in_stock)}" aria-label="${esc(gname(g))} in stock">${num(g.in_stock)<num(g.reorder_at)?' <span class="flag">Low</span>':""}</td><td>${esc(g.reorder_at)}</td><td>${esc(sup(g.supplier_id))}</td></tr>`).join("")}</tbody>`:none(5,"No gear added yet.");
 const v=$("#go-p").value,w=$("#go-g").value;$("#go-p").innerHTML=`<optgroup label="Players">${opt(squad().sort((a,b)=>a.last_name.localeCompare(b.last_name)).map(p=>[p.id,nm(p)]),v)}</optgroup><optgroup label="Staff">${opt(S.FootballStaff.map(s=>[s.id,s.name]),v)}</optgroup>`;$("#go-g").innerHTML=opt(S.Gear.map(g=>[g.id,`${gname(g)} (${g.in_stock} left)`]),w);
 const Q=[...O].sort((a,b)=>pd(a.issued_date)-pd(b.issued_date));$("#fgissued").innerHTML=(gAll?Q:Q.slice(0,10)).map(i=>issuedRow(i,true)).join("")+(Q.length>10&&!gAll?`<div style="padding:10px 12px"><button type="button" class="sbtn" id="fgmore">Show all ${Q.length}</button></div>`:"")||`<p class="note" style="padding:10px 12px;margin:0">Nothing is out.</p>`}
const sup=id=>(OPS.ev.S.Suppliers||[]).find(s=>s.id===id)?.supplier||"";
function reorderText(){const g={};for(const x of low())(g[sup(x.supplier_id)||"No supplier set"]??=[]).push(x);return`Football gear to reorder, ${fmtY(TODAY)}\n`+Object.entries(g).map(([s,L])=>`\n${s}\n`+L.map(x=>`- ${gname(x)}: ${x.in_stock} left, reorder level ${x.reorder_at}`).join("\n")).join("\n")}

/* ---------- drawer ---------- */
function panel(id,t,sub,html){OPS.hub.close();OPS.ev.close();OPS.mem.close();const was=$("#drawer").dataset.fid;if(!was)opener=document.activeElement;
 $("#panel").innerHTML=`<div class="ph"><div><h3 id="pname">${esc(t)}</h3><p style="margin:4px 0 0;color:#c9d3e6">${sub}</p></div><button type="button" id="dclose" aria-label="Close">×</button></div><div class="pb">${html}</div>`;$("#drawer").classList.add("on");$("#drawer").dataset.fid=id;if(was!==id)$("#dclose").focus()}
let opener=null;
function close(){if(!$("#drawer").dataset.fid)return;$("#drawer").classList.remove("on");delete $("#drawer").dataset.fid;if(opener&&opener.isConnected)opener.focus()}

/* ---------- Home, board, partner ---------- */
function weekItems(){const L=[],H=14;if(!S.Players)return L;
 for(const i of itemRows())if(i.open&&i.n!==null&&i.n<=H)L.push({ty:"Paperwork",n:i.n,date:i.due_date,text:`<button type="button" class="lnk" data-fitem="${esc(i.item)}"><strong>${esc(i.item)}: ${pl(i.open,"player")} to go</strong></button>`,sub:`Needed before ${esc(String(i.needed_before).toLowerCase())} · ${i.sent} sent out, ${i.need} not started`,plain:`${i.item}: ${pl(i.open,"player")} to go`,act:`<button type="button" class="sbtn" data-fremind="${esc(i.item)}">Copy reminder</button>`});
 for(const t of S.GameTasks){const n=days(t.due_date);if(t.status==="Done"||n===null||n>H)continue;L.push({ty:"Game",n,date:t.due_date,text:`<a href="#game=${encodeURIComponent(t.game)}"><strong>${esc(t.task)}</strong></a>`,sub:`${esc(t.game)} · ${esc(t.owner)}`,plain:`${t.task} (${t.game})`,act:`<button type="button" class="sbtn pri" data-ftdone="${esc(t.id)}">Done</button>`})}
 for(const x of expiring())if(x.n<=H)L.push({ty:"Staff",n:x.n,date:x.d,text:`<button type="button" class="lnk" data-fsp="${esc(x.s.id)}"><strong>${esc(x.s.name)}: ${esc(x.l)} ${x.n<0?"has expired":"runs out"}</strong></button>`,sub:esc(x.s.role),plain:`${x.s.name}: ${x.l} ${x.n<0?"has expired":"runs out"}`,act:`<button type="button" class="sbtn" data-fsp="${esc(x.s.id)}">Update</button>`});
 for(const p of squad())if(lateBack(p))L.push({ty:"Player",n:days(p.expected_back),date:p.expected_back,text:`<button type="button" class="lnk" data-fp="${esc(p.id)}"><strong>${esc(nm(p))}: return date passed</strong></button>`,sub:"Ask medical staff for a new date",plain:`${nm(p)}: return date passed, needs an update`,act:`<button type="button" class="sbtn" data-fp="${esc(p.id)}">Update</button>`});
 for(const t of S.Training){const n=days(t.date);if(n!==null&&n>=0&&n<=7&&["Changed","Cancelled"].includes(t.status))L.push({ty:"Training",n,date:t.date,text:`<a href="#ftraining"><strong>Tell players: ${fmtW(t.date)} training ${t.status.toLowerCase()}</strong></a>`,sub:`${esc(t.start)} · ${esc(t.notes)}`,plain:`Tell players ${fmtW(t.date)} training is ${t.status.toLowerCase()}`,act:`<button type="button" class="sbtn" data-fweekmsg>Copy message</button>`})}
 const lw=low();if(lw.length)L.push({ty:"Gear",n:7,date:addD(TODAY,7),text:`<a href="#fgear"><strong>Reorder ${pl(lw.length,"gear item")}</strong></a>`,sub:lw.map(g=>esc(gname(g))).join(" · "),plain:`Reorder ${lw.map(gname).join("; ")}`,act:`<button type="button" class="sbtn" data-freorder>Copy list</button>`});
 return L}
function board(){const sq=squad(),L=listed(),X=expiring(),g=nextGame();return{empty:!sq.length,squad:sq.length,full:sq.filter(p=>p.training_status==="Full").length,listed:L.length,clear:L.filter(canPlay).length,expired:X.filter(x=>x.n<0).length,next:g?`${g.key}, ${fmt(g.date)}`:"",spon:L.filter(p=>p.sponsor_partner_id).length}}
function partnerBox(id){const P=S.Players?squad().filter(p=>p.sponsor_partner_id===id):[];return P.length?`<div class="box"><h4>Player sponsorship</h4>${P.map(p=>`<div>${p.jumper?`No. ${esc(p.jumper)}, `:""}<strong>${esc(nm(p))}</strong></div>`).join("")}</div>`:""}
function calItems(ds){return S.Training?[...S.Training.filter(t=>t.date===ds&&t.status!=="Cancelled").map(t=>({k:"trn",id:t.id,t:`${t.type} ${t.start}`,room:false})),...S.PracticeMatches.filter(g=>g.date===ds).map(g=>({k:"away",id:g.id,t:`${g.id} ${isHome(g)?"home":"away"} v ${g.opponent}`,room:false,f:{...g,round:g.id}}))]:[]}

/* ---------- events ---------- */
const reminder=k=>{const i=itemRows().find(x=>x.item===k);return`Reminder: ${k}\n\nHi all, we still need this from you by ${fmtW(i.due_date)}, before ${String(i.needed_before).toLowerCase()}. Please get it back to the team manager.\n\nStill to come from:\n${i.who.map(p=>"- "+nm(p)).join("\n")}`};
function refresh(){const v=OPS.view();if(VIEWS.includes(v))render(v);else if(v==="home")OPS.home();else if(v==="commercial")OPS.commercial()}
function render(v){({footy:rWeek,fplayers:rPlayers,favail:rAvail,ftraining:rTraining,fgames:rGames,fgame:rGame,fstaff:rStaff,fgear:rGear}[v]||(()=>{}))()}
function route(h){if(h.startsWith("game=")){curG=h.slice(5);h="fgame"}render(h)}
const checkPatch=(c,s)=>["PlayerChecks",c,{status:s,done_date:s==="Done"?TODAY:""}];
document.addEventListener("click",async e=>{const t=e.target,b=t.closest("[data-fp],[data-fsp],[data-fitem],[data-fremind],[data-fstart],[data-fmsg],[data-fros],[data-fback],[data-ftdone],[data-fweekmsg],[data-freorder],[data-fpartner],[data-fedit]");
 if(t.id==="dclose"&&$("#drawer").dataset.fid){close();return}
 if(t.id==="drawer"&&t.dataset.fid){close();return}
 if(t.id==="facopy"){copy(availText(),"Availability copied.");return}if(t.id==="ftcopy"){copy(weekText(),"Training week copied.");return}
 if(t.id==="fgcopy"){copy(reorderText(),"Reorder list copied.");return}if(t.id==="fgmore"){gAll=true;rGear();return}
 if(!b)return;const d=b.dataset;
 if(d.fp){openPlayer(d.fp);return}if(d.fsp){openStaff(d.fsp);return}if(d.fedit){openSes(d.fedit);return}
 if(d.fitem!==undefined){itemF=d.fitem;$("#fpf").value="";$("#fpq").value="";$("#fpp").value="";if(OPS.view()==="fplayers")rPlayers();else location.hash="fplayers";if(itemF)setTimeout(()=>$("#fpcount").scrollIntoView({block:"start"}),60);return}
 if(d.fremind){copy(reminder(d.fremind),"Reminder copied. Check the names before you post it to a group.");return}
 if(d.fweekmsg!==undefined){copy(weekText(),"Training week copied.");return}if(d.freorder!==undefined){copy(reorderText(),"Reorder list copied.");return}
 if(d.fpartner){close();OPS.hub.openP(d.fpartner);return}
 if(d.fstart){b.disabled=true;await startPlan(d.fstart);b.disabled=false;return}
 if(d.fmsg){const g=S.games.find(x=>x.key===d.fmsg);copy(gameMsg(g,S.GamePlans.find(p=>p.game===g.key)),"Player message copied.");return}
 if(d.fros){const r=S.GameRoster.find(x=>x.id===d.fros),s=r.status==="Confirmed"?"Asked":"Confirmed";await save(`${personName(r.staff_id)} ${s.toLowerCase()}`,[],[["GameRoster",r,{status:s}]]);refresh();return}
 if(d.ftdone){const x=S.GameTasks.find(z=>z.id===d.ftdone);await save("Job done",[],[["GameTasks",x,{status:"Done"}]]);refresh();return}
 if(d.fback){const i=S.GearIssued.find(x=>x.id===d.fback),g=GE(i.gear_id);if(await save(`${gname(g)} returned`,[],[["GearIssued",i,{returned_date:TODAY}],...(g?[["Gear",g,{in_stock:num(g.in_stock)+num(i.qty)}]]:[])])){if($("#drawer").dataset.fid)openPlayer(i.person_id);refresh()}}});
document.addEventListener("change",async e=>{const t=e.target,d=t.dataset;
 if(t.id==="fpf"||t.id==="fpp"){itemF="";rPlayers();return}if(t.id==="faf"){rAvail();return}
 if(d.fcheck){const c=S.PlayerChecks.find(x=>x.id===d.fcheck);await save(`${c.item}: ${t.value.toLowerCase()}`,[],[checkPatch(c,t.value)]);openPlayer(c.player_id);refresh();return}
 if(d.fstat){const p=PL(d.fstat),ch={training_status:t.value,status_updated:TODAY};if(t.value==="Full"){ch.expected_back="";ch.available_note=""}await save(`${nm(p)}: ${t.value.toLowerCase()}`,[],[["Players",p,ch]]);refresh();if(t.value!=="Full"&&!p.expected_back)openPlayer(p.id);return}
 if(d.fses){const s=S.Training.find(x=>x.id===d.fses);await save(`${fmtW(s.date)} training: ${t.value.toLowerCase()}`,[],[["Training",s,{status:t.value}]]);refresh();return}
 if(d.fatt){const s=S.Training.find(x=>x.id===d.fatt);await save(`${fmtW(s.date)} headcount`,[],[["Training",s,{attended:t.value,...(t.value!==""&&s.status!=="Cancelled"?{status:"Done"}:{})}]]);refresh();return}
 if(d.ftask){const x=S.GameTasks.find(z=>z.id===d.ftask);await save(t.checked?"Job done":"Job reopened",[],[["GameTasks",x,{status:t.checked?"Done":"To do"}]]);refresh();return}
 if(d.frole&&t.value){await save(`${personName(t.value)} added as ${d.frole.toLowerCase()}`,[["GameRoster",[{id:nextId("GameRoster","RO",3)(),game:curG,role:d.frole,staff_id:t.value,status:"Asked",notes:"",is_sample:""}]]],[]);refresh();return}
 if(d.fqty){const g=GE(d.fqty);await save(`${gname(g)} count`,[],[["Gear",g,{in_stock:t.value===""?0:num(t.value)}]]);refresh()}});
document.addEventListener("input",e=>{if(e.target.id==="fpq"){itemF="";rPlayers()}});
document.addEventListener("submit",async e=>{const f=e.target,v=i=>$("#"+i).value.trim();if(!["fadd","fpst","fpdet","ftadd","fsed","fplan","fsf","fgout"].includes(f.id))return;e.preventDefault();
 if(f.id==="fadd"){const fn=v("fa-f"),ln=v("fa-l");if(S.Players.some(p=>nm(p).toLowerCase()===`${fn} ${ln}`.toLowerCase())){$("#fa-msg").textContent="There's already a player with that name.";return}
  const full=listFull(v("fa-s"));if(full){$("#fa-msg").textContent=full;return}
  const p={id:nextId("Players","PL",2)(),first_name:fn,last_name:ln,jumper:"",position:v("fa-p"),list_status:v("fa-s"),new_this_season:v("fa-n"),u21:v("fa-y"),phone:v("fa-m"),email:v("fa-e"),suburb:v("fa-u"),emergency_contact:"",emergency_phone:"",training_status:"Full",status_updated:TODAY,expected_back:"",available_note:"",sponsor_partner_id:"",notes:"",is_sample:""};
  if(await save(`${nm(p)} added`,[["Players",[p]],["PlayerChecks",newChecks(p)]],[])){f.reset();$("#fadd-d").open=false;refresh();openPlayer(p.id)}return}
 if(f.id==="fpst"){const p=PL(f.dataset.p),s=v("fs-s"),full=s==="Full";if(await save(`${nm(p)}: ${s.toLowerCase()}`,[],[["Players",p,{training_status:s,expected_back:full?"":v("fs-b"),available_note:full?"":v("fs-n"),status_updated:TODAY}]])){openPlayer(p.id);refresh()}return}
 if(f.id==="fpdet"){const p=PL(f.dataset.p),j=v("fd-j"),cl=j&&squad().find(x=>x.id!==p.id&&String(x.jumper)===j);if(cl){toast(`${nm(cl)} already has number ${j}.`);return}
  const full=listFull(v("fd-l"),p);if(full){toast(full);return}
  const up={...p,list_status:v("fd-l")},add=isL(up)?newChecks(up):[];
  if(await save(`${nm(p)} details`,[["PlayerChecks",add]],[["Players",p,{jumper:j,list_status:up.list_status,sponsor_partner_id:v("fd-s")}]])){if(p.list_status==="Left")close();else openPlayer(p.id);refresh()}return}
 if(f.id==="ftadd"){const t={id:nextId("Training","TR",3)(),date:v("ft-d"),start:v("ft-s"),end:v("ft-e"),type:v("ft-t"),venue:v("ft-v"),lead:v("ft-l"),status:"Planned",attended:"",notes:"",is_sample:""};if(await save(`${fmtW(t.date)} session added`,[["Training",[t]]],[])){$("#ftadd-d").open=false;refresh()}return}
 if(f.id==="fsed"){const t=S.Training.find(x=>x.id===f.dataset.t);if(await save("Session change",[],[["Training",t,{date:v("se-d"),venue:v("se-v"),start:v("se-s"),end:v("se-e"),notes:v("se-n"),status:"Changed"}]])){close();refresh()}return}
 if(f.id==="fplan"){const p=S.GamePlans.find(x=>x.id===f.dataset.g),ch={};for(const k of["first_bounce","arrive","transport","depart","food","jumper","opposition_contact","message_note","transport_status"])if(String(p[k]??"")!==v("gp-"+k))ch[k]=v("gp-"+k);if(Object.keys(ch).length&&await save("Game details",[],[["GamePlans",p,ch]]))refresh();return}
 if(f.id==="fsf"){const s=FS(f.dataset.s),ch={};for(const[k]of EXPIRY)if(String(s[k]??"")!==v("fx-"+k))ch[k]=v("fx-"+k);if(Object.keys(ch).length&&await save(`${s.name}: check dates`,[],[["FootballStaff",s,ch]])){openStaff(s.id);refresh()}return}
 if(f.id==="fgout"){const g=GE(v("go-g")),q=Math.max(1,num(v("go-q")));if(!g)return;if(q>num(g.in_stock)){toast(`Only ${g.in_stock} left of ${gname(g)}.`);return}
  if(await save(`${gname(g)} handed to ${personName(v("go-p"))}`,[["GearIssued",[{id:nextId("GearIssued","GI",3)(),gear_id:g.id,person_id:v("go-p"),qty:q,issued_date:TODAY,returned_date:"",notes:"",is_sample:""}]]],[["Gear",g,{in_stock:num(g.in_stock)-q}]])){$("#go-q").value=1;refresh()}}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#drawer").dataset.fid)close()});
// the paperwork a player still needs a row for (all of it for a new player; the rest when a train-on player is listed)
function newChecks(p){const have=new Set(S.PlayerChecks.filter(c=>c.player_id===p.id&&String(c.season)===SE).map(c=>c.item)),id=nextId("PlayerChecks","CK",3);
 return S.PlayerCheckItems.filter(i=>!have.has(i.item)&&(/everyone/i.test(i.applies_to)||(isL(p)&&(/listed/i.test(i.applies_to)||(/new/i.test(i.applies_to)&&p.new_this_season==="Yes"))))).map(i=>({id:id(),player_id:p.id,season:SE,item:i.item,status:"Needed",done_date:"",is_sample:""}))}
OPS.footy={load,route,weekItems,close,board,partnerBox,calItems,VIEWS,TABS,get S(){return S}};
}
