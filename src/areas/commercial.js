/* ---------- Commercial extras: player sponsorship sales, home game takings, merchandise stock ---------- */
{
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=v=>{const n=parseFloat(String(v??"").replace(/[$,\s]/g,""));return isNaN(n)?0:n},blank=v=>String(v??"").trim()==="";
const money=n=>(n<0?"−":"")+"$"+Math.abs(Math.round(n)).toLocaleString("en-AU"),cents=n=>"$"+n.toFixed(2);
const pad=n=>String(n).padStart(2,"0"),iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const pd=s=>{const m=String(s||"").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);return m?new Date(+m[1],m[2]-1,+m[3]):null};
const fmt=s=>{const d=pd(s);return d?d.toLocaleDateString("en-AU",{day:"numeric",month:"short"}):""};
const today=new Date();today.setHours(0,0,0,0);const TODAY=iso(today),days=s=>{const d=pd(s);return d?Math.round((d-today)/864e5):null},addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
const kpi=a=>a.map(k=>`<div class="k ${k[2]||""}"><b>${esc(k[0])}</b><span>${esc(k[1])}</span></div>`).join("");
const opt=(L,v)=>L.map(x=>{const[k,t]=Array.isArray(x)?x:[x,x];return`<option value="${esc(k)}"${String(k)===String(v??"")?" selected":""}>${esc(t)}</option>`}).join("");
const none=(n,t)=>`<tbody><tr><td colspan="${n}" class="note">${t}</td></tr></tbody>`,st=s=>`<span class="fst ${esc(s)}">${esc(s)}</span>`;
const copy=(t,m)=>navigator.clipboard?.writeText(t).then(()=>OPS.toast(m),()=>OPS.toast("Copy was blocked by the browser."));
const TABS=["PlayerPackages","PlayerSponsorships","Takings","MerchStock"],VIEWS=["psponsor","takings","merch"];
const SST=["Offered","Agreed","Invoiced","Paid","Lost"],SOLD=["Agreed","Invoiced","Paid"];
const DO=[["profile_live","Name on the player's profile"],["jumper_given","Jumper or gift handed over"],["thanked","Thanked by the player"]];
let S={},SE="2027",yr="";
const toObjs=rows=>{if(!rows||!rows.length)return[];const h=rows[0].map(x=>String(x).trim());return rows.slice(1).map(r=>{const o={};h.forEach((k,j)=>o[k]=r[j]??"");return o}).filter(o=>String(o.id||"").trim())};
function load(){S={};for(const t of TABS)S[t]=toObjs(OPS.raw[t]);SE=String(OPS.hub.S.set.season||"2027");yr=""}
async function save(label,add,patches,apply){if(OPS.live)try{for(const[t,o]of add)await OPS.sheet.append(t,o);for(const[t,o,ch]of patches)await OPS.sheet.patch(t,o.id,ch)}catch(e){OPS.toast(label+": "+OPS.errText(e)+" Refresh to check the Sheet.");return false}
 for(const[t,o]of add)S[t].push(...o);for(const[,o,ch]of patches)Object.assign(o,ch);OPS.toast(label+(OPS.live?" saved to the sheet.":OPS.demoNote));return true}
const nextId=(t,pre)=>pre+String(Math.max(0,...S[t].map(o=>parseInt(String(o.id).replace(/\D/g,""))||0))+1).padStart(3,"0");

/* ---------- player sponsorship ---------- */
const listed=()=>(OPS.footy.S.Players||[]).filter(p=>/primary|development/i.test(p.list_status));
const PL=id=>(OPS.footy.S.Players||[]).find(p=>p.id===id),nm=p=>p?`${p.first_name} ${p.last_name}`:"";
const sales=()=>S.PlayerSponsorships.filter(x=>String(x.season)===SE);
const of=id=>sales().filter(x=>x.player_id===id&&SOLD.includes(x.status));
const buyer=x=>x.partner_id?OPS.hub.nameOf(x.partner_id):x.buyer_name;
const names=id=>of(id).map(buyer).join(", ");
const consent=id=>(OPS.footy.S.PlayerChecks||[]).some(c=>c.player_id===id&&String(c.season)===SE&&/photo/i.test(c.item)&&c.status==="Done");
const pkg=n=>S.PlayerPackages.find(p=>p.package===n);
const base=()=>S.PlayerPackages.find(p=>/rate card/i.test(p.source))||S.PlayerPackages[0];
// places left counts offers too, so the same place isn't promised to two sponsors
const left=(id,p)=>num(p.max_per_player)-sales().filter(x=>x.player_id===id&&x.package===p.package&&x.status!=="Lost").length;
function totals(){const L=listed(),so=sales().filter(x=>SOLD.includes(x.status)),sum=a=>a.reduce((t,x)=>t+num(x.price_ex_gst),0),cov=L.filter(p=>of(p.id).length).length;
 return{listed:L.length,cov,sold:sum(so),paid:sum(so.filter(x=>x.status==="Paid")),owed:sum(so.filter(x=>x.status!=="Paid")),offered:sum(sales().filter(x=>x.status==="Offered")),open:(L.length-cov)*num(base()?.price_ex_gst),price:num(base()?.price_ex_gst)}}
function rSponsor(){const T=totals(),f=$("#psf").value;
 $("#psk").innerHTML=kpi([[money(T.sold),"sold for "+SE+", ex GST"],[`${T.cov} of ${T.listed}`,"listed players with a sponsor"],[money(T.open),`if every other player sells at ${money(T.price)}`],[money(T.owed),"sold but not paid yet"]]);
 $("#pspk").innerHTML=S.PlayerPackages.map(p=>`<div class="box"><h4>${esc(p.package)}</h4><b>${money(num(p.price_ex_gst))}</b><div class="note" style="margin:0 0 6px">ex GST · up to ${esc(p.max_per_player)} per player · ${esc(p.source)}</div>${esc(p.inclusions)}</div>`).join("");
 const L=listed().filter(p=>!f||(f==="sold")===!!of(p.id).length).sort((a,b)=>num(a.jumper)-num(b.jumper));
 $("#pstable").innerHTML=L.length?`<thead><tr><th>No.</th><th>Player</th><th>Position</th><th>Sponsor</th><th>Photo consent</th><th></th></tr></thead><tbody>${L.map(p=>`<tr><td>${esc(p.jumper||"–")}</td><td><strong>${esc(nm(p))}</strong></td><td>${esc(p.position)}</td><td>${esc(names(p.id))||"None yet"}</td><td>${consent(p.id)?"Yes":'<span class="flag soft">Not yet</span>'}</td><td>${S.PlayerPackages.some(k=>left(p.id,k)>0)?`<button type="button" class="sbtn pri" data-psell="${esc(p.id)}">Sell</button>`:"Sold out"}</td></tr>`).join("")}</tbody>`:none(6,"No players here.");
 const Q=[...sales()].sort((a,b)=>SST.indexOf(a.status)-SST.indexOf(b.status)||String(b.date).localeCompare(String(a.date)));
 $("#pssales").innerHTML=Q.length?`<thead><tr><th>Sponsor</th><th>Player</th><th>Package</th><th>Status</th><th>Delivered</th></tr></thead><tbody>${Q.map(x=>{const d=DO.filter(k=>x[k[0]]).length;return`<tr><td><button type="button" class="lnk" data-psale="${esc(x.id)}"><strong>${esc(buyer(x))}</strong></button></td><td>${esc(nm(PL(x.player_id)))}</td><td>${esc(x.package)}<br><span class="note">${money(num(x.price_ex_gst))}</span></td><td><select data-pstat="${esc(x.id)}" aria-label="Status for ${esc(buyer(x))}">${opt(SST,x.status)}</select></td><td>${SOLD.includes(x.status)?`${d} of ${DO.length}`:"–"}</td></tr>`}).join("")}</tbody>`:none(5,"Nothing sold yet.");
 const has=new Set(sales().filter(x=>x.status!=="Lost").map(x=>x.partner_id)),A=OPS.hub.S.Partners.filter(p=>p.renewal_stage==="Renewed"&&!has.has(p.id)).sort((a,b)=>num(b.value_2027_target)-num(a.value_2027_target));
 $("#psask").innerHTML=A.map(p=>`<div class="task"><span class="tx"><button type="button" class="lnk" data-id="${esc(p.id)}"><strong>${esc(p.partner)}</strong></button><div class="note" style="margin:0">${esc(p.tier)} · ${esc(p.contact_name)}</div></span><span class="ac"><button type="button" class="sbtn" data-psmail="${esc(p.id)}">Copy email</button></span></div>`).join("")||`<p class="note" style="padding:10px 12px;margin:0">Every renewed partner has been asked.</p>`}
function sell(id){const p=PL(id),K=S.PlayerPackages.filter(k=>left(id,k)>0);if(!p||!K.length)return;const d=K.find(k=>k===base())||K[0];
 panel("sell"+id,"Sponsor "+nm(p),`${p.jumper?"No. "+esc(p.jumper)+" · ":""}${esc(p.position)}`,`${consent(id)?"":`<div class="avail bad">This player's photo and media consent isn't in. You can sell now, but don't use their name or image until it is.</div>`}
 <form class="box" id="psform" data-p="${esc(id)}"><h4>New sponsorship</h4><label>Package<select id="ps-k">${opt(K.map(k=>[k.package,`${k.package}, ${money(num(k.price_ex_gst))}`]),d.package)}</select></label><label>Price agreed, ex GST ($)<input id="ps-v" type="number" min="0" step="10" value="${num(d.price_ex_gst)}" required></label>
 <label>Who's buying<select id="ps-b"><option value="">Someone new: a person or business</option>${opt(OPS.hub.S.Partners.filter(x=>x.renewal_stage!=="Lost").map(x=>[x.id,x.partner]))}</select></label><div id="ps-new"><label>Name<input id="ps-n"></label><label>Email<input id="ps-e" type="email"></label><label>Type of business, if it is one<input id="ps-i" placeholder="e.g. plumbing"></label></div>
 <p class="note" id="ps-flag" style="margin-top:0"></p><label>Status<select id="ps-s">${opt(["Offered","Agreed","Paid"],"Offered")}</select></label><button class="btn" type="submit">Save</button></form>`)}
// club policy (no gambling) and category exclusivity, the same rules the prospect list uses
function clash(t,partner){t=String(t||"").toLowerCase().trim();if(partner||!t)return null;const set=OPS.hub.S.set,b=String(set.blocked_industries||"Gambling").toLowerCase().split(/,\s*/).filter(Boolean).concat("gambl","casino","sportsbet");
 if(b.some(x=>t.includes(x)))return{stop:true,m:"Club policy: no gambling sponsors. This can't be saved."};const i=$("#ps-i")?.value.toLowerCase().trim();if(!i)return null;
 const ex=String(set.exclusive_tiers||"").split(/,\s*/),p=OPS.hub.S.Partners.find(p=>ex.includes(p.tier)&&p.renewal_stage!=="Lost"&&(String(p.industry).toLowerCase().includes(i)||i.includes(String(p.industry).toLowerCase())));return p?{m:`Check first: ${p.partner} may hold exclusivity for ${String(p.industry).toLowerCase()}.`}:null}
function flag(){if(!$("#psform"))return null;const b=$("#ps-b").value,c=clash($("#ps-n").value+" "+$("#ps-i").value,b);$("#ps-new").hidden=!!b;$("#ps-flag").textContent=c?c.m:"";$("#ps-flag").className="note"+(c?" over":"");return c}
function openSale(id){const x=S.PlayerSponsorships.find(z=>z.id===id);if(!x)return;panel(id,buyer(x),`Sponsors ${esc(nm(PL(x.player_id)))} · ${esc(x.package)}`,`<div class="box"><h4>Sale</h4><dl><dt>Status</dt><dd>${st(x.status)}</dd><dt>Price</dt><dd>${money(num(x.price_ex_gst))} ex GST</dd><dt>Date</dt><dd>${fmt(x.date)}</dd>${x.buyer_email?`<dt>Email</dt><dd><a href="mailto:${esc(x.buyer_email)}">${esc(x.buyer_email)}</a></dd>`:""}</dl>${x.partner_id?`<div class="acts"><button type="button" class="btn btn3" data-pspartner="${esc(x.partner_id)}">Open partner</button></div>`:""}</div>
 <div class="box"><h4>What we promised</h4>${DO.map(([k,l])=>`<label class="del" style="margin:0;color:inherit"><input type="checkbox" class="chk" data-psdo="${k}" data-k="${esc(id)}" style="width:22px;min-height:0;margin:0" ${x[k]?"checked":""}><span>${l}${x[k]?`<br><small class="note">${fmt(x[k])}</small>`:""}</span></label>`).join("")}</div>`)}
const open3=()=>listed().filter(p=>!of(p.id).length&&S.PlayerPackages.some(k=>left(p.id,k)>0)).sort((a,b)=>num(a.jumper)-num(b.jumper));
const listText=()=>`Coburg FC players available to sponsor in ${SE}\n\n${open3().map(p=>`- ${p.jumper?"No. "+p.jumper+" ":""}${nm(p)}, ${p.position.toLowerCase()}`).join("\n")}\n\nPackages (ex GST)\n${S.PlayerPackages.map(p=>`- ${p.package}, ${money(num(p.price_ex_gst))}: ${p.inclusions}`).join("\n")}`;
function mail(id){const p=OPS.hub.P_(id),b=base();return`To: ${p.contact_email}\nSubject: Sponsoring a Coburg player in ${SE}\n\nDear ${String(p.contact_name).split(" ")[0]},\n\nThank you for renewing your partnership with Coburg Football Club for ${SE}.\n\nWe would like to offer ${p.partner} the first opportunity to sponsor one of our players this season. The ${b.package} package is ${money(num(b.price_ex_gst))} plus GST and includes: ${b.inclusions.charAt(0).toLowerCase()+b.inclusions.slice(1)}.\n\nIf this is of interest, please let me know and I will send you the list of available players.\n\nKind regards,\n\nHugo Moyes\nCoburg Football Club`}

/* ---------- takings ---------- */
const STR=["merch_inc_gst","bar_inc_gst","canteen_inc_gst"],tot=t=>STR.reduce((a,k)=>a+num(t[k]),0),entered=t=>t&&STR.some(k=>!blank(t[k]));
const games=y=>(OPS.mem.S.Matchday||[]).filter(g=>String(g.season)===String(y)).map(g=>({g,t:S.Takings.find(t=>String(t.season)===String(y)&&t.round===g.round)}));
const crowd=g=>num(g.attendance)||["presale_tickets","gate_tickets","member_scans","comp_3058","other_comps"].reduce((a,k)=>a+num(g[k]),0);
function year(y){const G=games(y).filter(x=>entered(x.t)),s=k=>G.reduce((a,x)=>a+num(x.t[k]),0),tt=G.reduce((a,x)=>a+tot(x.t),0),cr=G.filter(x=>crowd(x.g)),pp=cr.reduce((a,x)=>a+crowd(x.g),0);return{n:G.length,merch:s(STR[0]),bar:s(STR[1]),food:s(STR[2]),tt,cost:s("stock_cost"),per:pp?cr.reduce((a,x)=>a+tot(x.t),0)/pp:0}}
function rTakings(){const Y=[...new Set((OPS.mem.S.Matchday||[]).map(g=>String(g.season)))].sort().reverse();if(!Y.includes(yr))yr=Y.find(y=>year(y).n)||Y[0]||SE;const T=year(yr),G=games(yr);
 $("#tkyr").innerHTML=Y.map(y=>`<button type="button" data-tyr="${y}" aria-pressed="${y===yr}">${y}</button>`).join("");
 $("#tgk").innerHTML=kpi([[money(T.tt),`taken over ${T.n} home game${T.n===1?"":"s"}, inc GST`],[T.n?money(T.tt/T.n):"–","average per home game"],[T.per?cents(T.per):"–","spend per person through the gate"],[T.n?money(T.tt/1.1-T.cost):"–","left after GST and stock, before wages"]]);
 $("#tgtable").innerHTML=G.length?`<thead><tr><th>Game</th><th>Merchandise</th><th>Bar</th><th>Canteen</th><th>Total</th><th>Crowd</th><th>Per person</th><th></th></tr></thead><tbody>${G.map(({g,t})=>{const c=crowd(g),e=entered(t);return`<tr><td><strong>${esc(g.round)}</strong> ${fmt(g.date)}${t?.notes||g.notes?`<div class="note" style="margin:0">${esc(t?.notes||g.notes)}</div>`:""}</td>${STR.map(k=>`<td>${e?money(num(t[k])):"–"}</td>`).join("")}<td><strong>${e?money(tot(t)):"–"}</strong></td><td>${c?c.toLocaleString("en-AU"):"–"}</td><td>${e&&c?cents(tot(t)/c):"–"}</td><td><button type="button" class="sbtn" data-tgame="${esc(g.id)}">${e?"Edit":"Enter"}</button></td></tr>`}).join("")}</tbody>`:none(8,"No home games set up for this season.")}
function openTake(id){const g=(OPS.mem.S.Matchday||[]).find(x=>x.id===id);if(!g)return;const t=S.Takings.find(x=>String(x.season)===String(g.season)&&x.round===g.round)||{};
 panel("take"+id,`${g.round} takings`,`${fmt(g.date)} ${esc(g.season)} · home game`,`<form class="box" id="tgform" data-g="${esc(id)}">${[["merch_inc_gst","Merchandise, inc GST ($)"],["bar_inc_gst","Bar, inc GST ($)"],["canteen_inc_gst","Canteen, inc GST ($)"],["stock_cost","What the stock cost, ex GST ($)"]].map(([k,l])=>`<label>${l}<input id="tg-${k}" type="number" min="0" step="any" inputmode="decimal" value="${esc(t[k])}"></label>`).join("")}<label>Note<input id="tg-notes" value="${esc(t.notes)}" placeholder="e.g. ran out of pies at half time"></label><button class="btn" type="submit">Save</button></form>`)}

/* ---------- merchandise stock ---------- */
const low=()=>S.MerchStock.filter(m=>num(m.in_stock)<num(m.reorder_at)),mname=m=>`${m.item}${m.size?`, ${m.size}`:""}`,sup=id=>(OPS.ev.S.Suppliers||[]).find(s=>s.id===id)?.supplier||"No supplier set";
const margin=m=>num(m.sell_price_inc_gst)/1.1-num(m.unit_cost);
function rMerch(){const M=S.MerchStock,l=low();$("#mdk").innerHTML=kpi([[money(M.reduce((a,m)=>a+num(m.in_stock)*num(m.sell_price_inc_gst),0)),"stock on hand at sale price, inc GST"],[money(M.reduce((a,m)=>a+num(m.in_stock)*margin(m),0)),"profit in that stock if it all sells"],[String(l.length),"items below their reorder level",l.length?"red":""]]);
 $("#mdtable").innerHTML=M.length?`<thead><tr><th>Item</th><th>In stock</th><th>Reorder below</th><th>Sells for</th><th>Costs</th><th>Profit each</th><th>Supplier</th></tr></thead><tbody>${M.map(m=>`<tr><td><strong>${esc(mname(m))}</strong></td><td><input class="pf num" type="number" min="0" inputmode="numeric" data-mdq="${esc(m.id)}" value="${esc(m.in_stock)}" aria-label="${esc(mname(m))} in stock">${num(m.in_stock)<num(m.reorder_at)?' <span class="flag">Low</span>':""}</td><td>${esc(m.reorder_at)}</td><td>${money(num(m.sell_price_inc_gst))}</td><td>${money(num(m.unit_cost))}</td><td class="${margin(m)<0?"over":""}">${cents(margin(m))}</td><td>${esc(sup(m.supplier_id))}</td></tr>`).join("")}</tbody>`:none(7,"No merchandise added yet.")}
function reorder(){const g={};for(const m of low())(g[sup(m.supplier_id)]??=[]).push(m);return`Merchandise to reorder\n`+Object.entries(g).map(([s,L])=>`\n${s}\n`+L.map(m=>`- ${mname(m)}: ${m.in_stock} left, reorder level ${m.reorder_at}`).join("\n")).join("\n")}

/* ---------- drawer, Home, routing ---------- */
let opener=null;
function panel(id,t,sub,html){OPS.hub.close();OPS.ev.close();OPS.mem.close();OPS.footy.close();if(!$("#drawer").dataset.cid)opener=document.activeElement;
 $("#panel").innerHTML=`<div class="ph"><div><h3 id="pname">${esc(t)}</h3><p style="margin:4px 0 0;color:#c9d3e6">${sub}</p></div><button type="button" id="dclose" aria-label="Close">×</button></div><div class="pb">${html}</div>`;$("#drawer").classList.add("on");const was=$("#drawer").dataset.cid;$("#drawer").dataset.cid=id;if(was!==id)$("#dclose").focus()}
function close(){if(!$("#drawer").dataset.cid)return;$("#drawer").classList.remove("on");delete $("#drawer").dataset.cid;if(opener&&opener.isConnected)opener.focus()}
function render(v){({psponsor:rSponsor,takings:rTakings,merch:rMerch})[v]?.()}
function refresh(){const v=OPS.view();if(VIEWS.includes(v))render(v);else if(v==="home")OPS.home();else if(v==="commercial")OPS.commercial()}
function weekItems(){const L=[];if(!S.Takings)return L;
 for(const x of sales()){const b=esc(buyer(x)),p=nm(PL(x.player_id)),go=`<button type="button" class="lnk" data-psale="${esc(x.id)}"><strong>`;
  if(x.status==="Offered"){const d=addD(x.date||TODAY,7),n=days(d);if(n<=14)L.push({ty:"Player",n,date:d,text:go+`Follow up player offer: ${b}</strong></button>`,sub:`${esc(p)} · ${money(num(x.price_ex_gst))}`,plain:`Follow up ${buyer(x)} about sponsoring ${p}`,act:`<button type="button" class="sbtn" data-psale="${esc(x.id)}">Open</button>`})}
  else if(["Agreed","Invoiced"].includes(x.status)){const d=addD(x.date||TODAY,x.status==="Agreed"?3:30),n=days(d);if(n<=14)L.push({ty:"Player",n,date:d,text:go+`${x.status==="Agreed"?"Invoice":"Chase payment from"} ${b}</strong></button>`,sub:`Sponsoring ${esc(p)} · ${money(num(x.price_ex_gst)*1.1)} inc GST`,plain:`${x.status==="Agreed"?"Invoice":"Chase payment from"} ${buyer(x)} for ${p}`,act:`<button type="button" class="sbtn pri" data-psset="${x.status==="Agreed"?"Invoiced":"Paid"}" data-k="${esc(x.id)}">${x.status==="Agreed"?"Invoiced":"Paid"}</button>`})}}
 for(const{g,t}of games(SE)){const d=addD(g.date,2),n=days(d);if(!entered(t)&&days(g.date)<0&&n<=14)L.push({ty:"Takings",n,date:d,text:`<button type="button" class="lnk" data-tgame="${esc(g.id)}"><strong>${esc(g.round)} merchandise, bar and canteen takings</strong></button>`,sub:`Home game ${fmt(g.date)}`,plain:`Enter ${g.round} takings`,act:`<button type="button" class="sbtn pri" data-tgame="${esc(g.id)}">Enter</button>`})}
 const l=low();if(l.length)L.push({ty:"Stock",n:7,date:addD(TODAY,7),text:`<a href="#merch"><strong>Reorder ${l.length} merchandise item${l.length>1?"s":""}</strong></a>`,sub:l.map(m=>esc(mname(m))).join(" · "),plain:`Reorder merchandise: ${l.map(mname).join("; ")}`,act:`<button type="button" class="sbtn" data-mdcopy>Copy list</button>`});return L}
function partnerBox(id){const L=S.PlayerSponsorships?sales().filter(x=>x.partner_id===id&&x.status!=="Lost"):[];return L.length?`<div class="box"><h4>Player sponsorship</h4>${L.map(x=>`<div>${esc(nm(PL(x.player_id)))} · ${esc(x.package)} ${st(x.status)}</div>`).join("")}</div>`:""}
document.addEventListener("click",async e=>{const t=e.target,b=t.closest("[data-psell],[data-psale],[data-psmail],[data-pspartner],[data-psset],[data-tyr],[data-tgame],[data-mdcopy]");
 if((t.id==="dclose"||t.id==="drawer")&&$("#drawer").dataset.cid){close();return}
 if(t.id==="pscopy"){copy(listText(),"Player list copied.");return}if(t.id==="mdcopy"){copy(reorder(),"Reorder list copied.");return}
 if(!b)return;const d=b.dataset;
 if(d.psell)sell(d.psell);else if(d.psale)openSale(d.psale);else if(d.psmail)copy(mail(d.psmail),"Email copied.");else if(d.tyr){yr=d.tyr;rTakings()}else if(d.tgame)openTake(d.tgame);else if(d.mdcopy!==undefined)copy(reorder(),"Reorder list copied.");
 else if(d.pspartner){close();OPS.hub.openP(d.pspartner)}
 else if(d.psset){const x=S.PlayerSponsorships.find(z=>z.id===d.k);await save(`${buyer(x)}: ${d.psset.toLowerCase()}`,[],[["PlayerSponsorships",x,{status:d.psset,date:TODAY}]]);refresh()}});
document.addEventListener("change",async e=>{const t=e.target,d=t.dataset;
 if(t.id==="psf")rSponsor();else if(t.id==="ps-k")$("#ps-v").value=num(pkg(t.value).price_ex_gst);else if(t.id==="ps-b")flag();
 else if(d.pstat){const x=S.PlayerSponsorships.find(z=>z.id===d.pstat);if(x.status==="Lost"&&left(x.player_id,pkg(x.package)||{max_per_player:99})<1){OPS.toast("That place has since gone to someone else.");refresh();return}await save(`${buyer(x)}: ${t.value.toLowerCase()}`,[],[["PlayerSponsorships",x,{status:t.value,date:TODAY}]]);refresh()}
 else if(d.psdo){const x=S.PlayerSponsorships.find(z=>z.id===d.k);await save("Promise",[],[["PlayerSponsorships",x,{[d.psdo]:t.checked?TODAY:""}]]);openSale(x.id);refresh()}
 else if(d.mdq){const m=S.MerchStock.find(z=>z.id===d.mdq);await save(`${mname(m)} count`,[],[["MerchStock",m,{in_stock:num(t.value)}]]);refresh()}});
document.addEventListener("input",e=>{if(["ps-n","ps-i"].includes(e.target.id))flag()});
document.addEventListener("submit",async e=>{const f=e.target;if(!["psform","tgform"].includes(f.id))return;e.preventDefault();const v=i=>$("#"+i).value.trim();
 if(f.id==="psform"){const b=v("ps-b"),c=flag();if(!b&&!v("ps-n")){$("#ps-flag").textContent="Add the sponsor's name.";return}if(c?.stop)return;
  const x={id:nextId("PlayerSponsorships","PS"),season:SE,player_id:f.dataset.p,package:v("ps-k"),partner_id:b,buyer_name:b?"":v("ps-n"),buyer_email:b?"":v("ps-e"),price_ex_gst:num(v("ps-v")),status:v("ps-s"),date:TODAY,profile_live:"",jumper_given:"",thanked:"",notes:c?c.m:"",is_sample:""};
  if(await save(`${buyer(x)}, ${x.status.toLowerCase()}`,[["PlayerSponsorships",[x]]],[])){close();refresh()}return}
 const g=OPS.mem.S.Matchday.find(x=>x.id===f.dataset.g),o={};for(const k of[...STR,"stock_cost","notes"])o[k]=v("tg-"+k);const old=S.Takings.find(x=>String(x.season)===String(g.season)&&x.round===g.round);
 if(await save(`${g.round} takings`,old?[]:[["Takings",[{id:nextId("Takings","TK"),season:g.season,round:g.round,...o,is_sample:""}]]],old?[["Takings",old,o]]:[])){close();refresh()}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#drawer").dataset.cid)close()});
OPS.trade={load,route:render,weekItems,close,totals,year,names,has:id=>of(id).length>0,partnerBox,VIEWS,get S(){return S}};
}
