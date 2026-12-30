"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const papers=window.PAPERS, plan=window.MIRROR_PLAN;
const key="geometry-reading-room-v1";
let savedData={bookmarks:{},statuses:{},phases:{},theme:"light"};
try{const previous=JSON.parse(localStorage.getItem(key)||"null");if(previous&&typeof previous==="object")savedData={...savedData,...previous}}catch{}
function persist(){try{localStorage.setItem(key,JSON.stringify(savedData));}catch{}}
const fields={topic:$("#topic-filter"),type:$("#type-filter"),level:$("#level-filter"),status:$("#status-filter"),sort:$("#sort"),search:$("#search")};
const topics=[...new Set(papers.map(p=>p.topic))].sort((a,b)=>a.localeCompare(b));
const formats=[...new Set(papers.map(p=>p.type))].sort();
const state={view:"library",limit:24};
const NS="http://www.w3.org/2000/svg";
function el(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined&&text!==null)x.textContent=text;return x}
function button(text,cls,handler){const b=el("button",cls,text);b.type="button";b.addEventListener("click",handler);return b}
function link(title,url,cls){const a=el("a",cls,title);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a}
function addOptions(select,items){for(const item of items){const opt=el("option","",item);opt.value=item;select.append(opt)}}
addOptions(fields.topic,topics);addOptions(fields.type,formats);
let toastTimer;
function toast(text){const t=$("#toast");t.textContent=text;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2300)}
function status(p){return savedData.statuses[p.id]||"unread"}
function bookmarked(p){return !!savedData.bookmarks[p.id]}
function updateCounts(){
 $("#paper-count").textContent=papers.length;$("#topic-count").textContent=topics.length;
 $("#survey-count").textContent=papers.filter(p=>["Survey","Lecture notes","Book"].includes(p.type)).length;
 const read=papers.filter(p=>status(p)==="read").length;
 $("#read-total").textContent=read;$("#library-progress").style.width=(100*read/papers.length)+"%";
 $("#nav-total").textContent=papers.length;$("#nav-saved").textContent=papers.filter(bookmarked).length;
 const complete=plan.phases.filter((p,i)=>savedData.phases[i]).length;
 $("#road-completion").textContent=complete+" of "+plan.phases.length+" stages complete";
 $("#road-progress").style.width=(complete*100/plan.phases.length)+"%";
}
function bookmarkIcon(){const svg=document.createElementNS(NS,"svg");svg.setAttribute("viewBox","0 0 16 20");const path=document.createElementNS(NS,"path");path.setAttribute("d","M3 2h10v16l-5-4-5 4z");svg.append(path);return svg}
function toggleBookmark(p){savedData.bookmarks[p.id]=!bookmarked(p);persist();updateCounts();render();toast(bookmarked(p)?"Added to your reading list":"Removed from reading list")}
function cycleStatus(p){savedData.statuses[p.id]=({unread:"reading",reading:"read",read:"unread"})[status(p)];persist();updateCounts();render();toast({unread:"Marked unread",reading:"Marked as reading",read:"Marked as read"}[status(p)])}
function paperCard(p){
 const card=el("article","paper-card");const meta=el("div","paper-meta");meta.append(el("span","tag",p.topic),el("span","level-tag",p.type),el("span","level-tag",p.level));
 if(p.year)meta.append(el("span","paper-year",p.year));card.append(meta);
 const h=el("h3");h.append(link(p.title,p.url));card.append(h);
 if(p.authors)card.append(el("p","authors",p.authors));card.append(el("p","paper-note",p.note));
 const row=el("div","paper-bottom");
 row.append(link(p.url.includes("arxiv.org")?"arXiv record ↗":"Source ↗",p.url,"paper-link"));
 if(p.url.includes("arxiv.org/abs/"))row.append(link("PDF ↗",p.url.replace("/abs/","/pdf/"),"paper-link"));
 const sb=button({unread:"Unread",reading:"Reading",read:"✓ Read"}[status(p)],"status-btn",()=>cycleStatus(p));sb.dataset.status=status(p);sb.title="Click to change reading status";sb.setAttribute("aria-label","Reading status: "+status(p)+". Click to change.");row.append(sb);
 const bb=button("","bookmark",()=>toggleBookmark(p));bb.append(bookmarkIcon());bb.setAttribute("aria-pressed",bookmarked(p));bb.setAttribute("aria-label",bookmarked(p)?"Remove bookmark":"Bookmark paper");bb.title=bookmarked(p)?"Remove bookmark":"Bookmark";row.append(bb);card.append(row);return card;
}
function filterPapers(){const q=fields.search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);let a=papers.filter(p=>{
 const t=[p.title,p.authors,p.topic,p.note,p.type,p.year,p.id].join(" ").toLowerCase();
 return (state.view!=="saved"||bookmarked(p))&&q.every(w=>t.includes(w))&&(!fields.topic.value||p.topic===fields.topic.value)&&(!fields.type.value||p.type===fields.type.value)&&(!fields.level.value||p.level===fields.level.value)&&(!fields.status.value||(fields.status.value==="saved"?bookmarked(p):status(p)===fields.status.value))
});
 if(fields.sort.value==="newest")a.sort((a,b)=>(b.year||0)-(a.year||0));if(fields.sort.value==="oldest")a.sort((a,b)=>(a.year||9999)-(b.year||9999));if(fields.sort.value==="title")a.sort((a,b)=>a.title.localeCompare(b.title));
 if(fields.sort.value==="curated"&&!fields.topic.value&&!q.length){
  const order=["Kähler geometry","Riemannian geometry","Symplectic geometry","Birational geometry","Geometric topology","Calabi–Yau & hyperkähler","Complex analysis","Geometric analysis","Holomorphic fibrations","Hodge theory","Algebraic geometry","Foliations","Geometric group theory","Mirror symmetry","PDE & analysis"];
  const groups=order.map(t=>a.filter(p=>p.topic===t).sort((x,y)=>Number(["Survey","Lecture notes","Book"].includes(y.type))-Number(["Survey","Lecture notes","Book"].includes(x.type))));
  const rest=a.filter(p=>!order.includes(p.topic));const mixed=[];for(let i=0;i<Math.max(0,...groups.map(g=>g.length));i++)for(const g of groups)if(g[i])mixed.push(g[i]);a=mixed.concat(rest);
 }return a
}
function render(){
 let a=filterPapers();$("#result-count").textContent=a.length+" "+(a.length===1?"reading":"readings")+" found"+(a.length>state.limit?" · showing "+state.limit:"");
 $("#paper-list").replaceChildren(...a.slice(0,state.limit).map(paperCard));$("#empty").hidden=!!a.length;$("#more").hidden=a.length<=state.limit;
 $$("#side-topics button").forEach(b=>b.classList.toggle("active",state.view!=="roadmap"&&fields.topic.value===b.dataset.topic))
}
function resetFilters(){for(const [k,v] of Object.entries(fields))v.value=k==="sort"?"curated":"";state.limit=24;render()}
function setView(view,reset=true){
 if(!["library","saved","roadmap"].includes(view))view="library";
 state.view=view;document.title=(view==="roadmap"?"Mirror symmetry":view==="saved"?"Reading list":"Library")+" · Geometry Reading Room";
 $("#library-view").hidden=view==="roadmap";$("#roadmap-view").hidden=view!=="roadmap";
 $("#breadcrumb").textContent={library:"Library",saved:"Reading list",roadmap:"Mirror symmetry"}[view];
 $$(".navigation button").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
 $("#library-title").replaceChildren(...(view==="saved"?[document.createTextNode("Your reading list"),el("span","title-period",".")]:[document.createTextNode("The Geometry"),el("br"),document.createTextNode("Reading Room"),el("span","title-period",".")]));
 $("#library-kicker").textContent=view==="saved"?"YOUR BOOKMARKED PAPERS":"A PERSONAL RESEARCH COLLECTION";
 $("#library-desc").textContent=view==="saved"?"Build a personal reading queue across topics. Bookmark any reading to return to it here.":"A curated library for wandering through mathematics: from complex and Kähler geometry to Riemannian geometry, topology, symplectic geometry, and a small selection of PDE.";
 $("#catalog-title").textContent=view==="saved"?"Your saved readings":"Explore the collection";
 $("#feature").hidden=true;$(".sidebar").classList.remove("open");
 if(reset)resetFilters();else render();
 if(location.hash!=="#"+view)history.replaceState(null,"","#"+view);
 window.scrollTo({top:0,behavior:"instant"});
}
for(const t of topics){const b=button(t,"",()=>{setView("library");fields.topic.value=t;state.limit=24;render();$(".catalog").scrollIntoView({behavior:"smooth"})});b.dataset.topic=t;b.append(el("span","",papers.filter(p=>p.topic===t).length));$("#side-topics").append(b)}
$$("[data-view]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
window.addEventListener("hashchange",()=>setView(location.hash.slice(1)||"library"));
for(const f of Object.values(fields))f.addEventListener(f===fields.search?"input":"change",()=>{state.limit=24;render()});
$("#more").addEventListener("click",()=>{state.limit+=24;render()});$("#clear-filters").addEventListener("click",resetFilters);$("#empty-clear").addEventListener("click",resetFilters);
$("#surprise").addEventListener("click",()=>{
 let a=filterPapers();if(!a.length){toast("No matching papers to shuffle");return}
 const prev=$("#feature").dataset.id;const fresh=a.filter(p=>p.id!==prev);if(fresh.length)a=fresh;
 const unread=a.filter(p=>status(p)!=="read");if(unread.length)a=unread;const p=a[Math.floor(Math.random()*a.length)];
 const f=$("#feature");f.dataset.id=p.id;f.replaceChildren();
 const top=el("div","feature-top");top.append(el("span","",p.topic+" · "+p.type),button("×","",()=>f.hidden=true));f.append(top,el("h3","",p.title),el("p","",p.note));
 const actions=el("div","hero-actions");actions.append(link("Open paper ↗",p.url,"primary"),button(bookmarked(p)?"Bookmarked":"Save to reading list","secondary",()=>{toggleBookmark(p);actions.lastChild.textContent=bookmarked(p)?"Bookmarked":"Save to reading list"}));f.append(actions);f.hidden=false;f.scrollIntoView({block:"nearest",behavior:"smooth"})
});
function h4(t){return el("h4","",t)}
function list(items){const u=el("ul");items.forEach(t=>u.append(el("li","",t)));return u}
$("#road-intro").textContent=plan.intro;$("#assumptions").append(el("h3","","Starting point"),list(plan.assumptions));
$("#diagnostics").append(el("h3","","Prerequisite check"));
for(const d of plan.diagnostics)$("#diagnostics").append(h4(d.question),el("p","",d.ifNo));
$("#routes").append(el("h3","","Research directions"));
for(const r of plan.routes)$("#routes").append(h4(r.title),el("p","",r.text));
$("#capstone").append(el("h3","","Capstone: synthesize both sides"),list(plan.capstone));
plan.phases.forEach((p,i)=>{
 const d=el("details","phase");d.open=i===0;
 const s=el("summary");const tx=el("div");tx.append(el("h3","",p.title),el("div","phase-duration",p.duration+" · "+p.readings.length+" readings"));const n=el("span","phase-num",savedData.phases[i]?"✓":i+1);s.append(n,tx,el("span","phase-chevron","›"));d.append(s);
 const c=el("div","phase-content");c.append(h4("Goal"),el("p","",p.goal),h4("Topics"),list(p.topics),h4("Readings"));
 for(const r of p.readings){const item=el("div","reading-item");item.append(link(r.title,r.url));if(r.authors)item.append(el("small","",r.authors));item.append(el("p","",r.assignment));c.append(item)}
 c.append(h4("Exercises"),list(p.exercises),h4("Checkpoint"),el("p","",p.checkpoint));
 const lbl=el("label","phase-check");const cb=el("input");cb.type="checkbox";cb.checked=!!savedData.phases[i];lbl.append(cb,document.createTextNode("Mark this stage complete"));cb.addEventListener("change",()=>{savedData.phases[i]=cb.checked;n.textContent=cb.checked?"✓":i+1;persist();updateCounts()});c.append(lbl);d.append(c);$("#phases").append(d)
});
$("#theme-toggle").addEventListener("click",()=>{savedData.theme=savedData.theme==="dark"?"light":"dark";document.documentElement.classList.toggle("dark",savedData.theme==="dark");persist()});
document.documentElement.classList.toggle("dark",savedData.theme==="dark");
$("#menu-toggle").addEventListener("click",()=>$(".sidebar").classList.toggle("open"));
document.addEventListener("keydown",e=>{if(e.key==="/"&&!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName)){e.preventDefault();if(state.view==="roadmap")setView("library");fields.search.focus()}if(e.key==="Escape")$(".sidebar").classList.remove("open")});
$("#export-progress").addEventListener("click",()=>{
 const blob=new Blob([JSON.stringify(savedData,null,2)],{type:"application/json"});const u=URL.createObjectURL(blob);const a=el("a");a.href=u;a.download="geometry-reading-progress.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast("Reading progress exported")
});
$("#progress-import").addEventListener("change",async e=>{
 try{const file=e.target.files[0];if(!file)return;const d=JSON.parse(await file.text());
 if(!d||typeof d!=="object"||!d.bookmarks||!d.statuses||!d.phases)throw Error("Invalid progress file");
 const bookmarks={},statuses={},phases={};for(const p of papers){if(d.bookmarks[p.id]===true)bookmarks[p.id]=true;if(["unread","reading","read"].includes(d.statuses[p.id]))statuses[p.id]=d.statuses[p.id]}
 plan.phases.forEach((p,i)=>{if(d.phases[i]===true)phases[i]=true});savedData={bookmarks,statuses,phases,theme:d.theme==="dark"?"dark":"light"};persist();
 location.reload()
 }catch{toast("Could not import that progress file")}finally{e.target.value=""}
});
setView(location.hash.slice(1)||"library");updateCounts();
