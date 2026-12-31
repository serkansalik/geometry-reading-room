"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const papers=window.PAPERS, plan=window.MIRROR_PLAN, physics=window.PHYSICS_TRACK;
const key="geometry-reading-room-v1";
let savedData={bookmarks:{},statuses:{},phases:{},physics:{},journal:{},theme:"light"};
try{const previous=JSON.parse(localStorage.getItem(key)||"null");if(previous&&typeof previous==="object")savedData={...savedData,...previous}}catch{}
if(!savedData.physics||typeof savedData.physics!=="object")savedData.physics={};
function persist(){try{localStorage.setItem(key,JSON.stringify(savedData));return true}catch{return false}}
savedData.journal=normalizeJournal(savedData.journal);
const fields={topic:$("#topic-filter"),type:$("#type-filter"),level:$("#level-filter"),status:$("#status-filter"),sort:$("#sort"),search:$("#search")};
const topics=[...new Set(papers.map(p=>p.topic))];
const topicMeta=window.TOPIC_META||{};
const isResearch=p=>p.type==="Research";
const openTopics=new Set([topics[0]]);
const formats=["Expository","Research","Book","Survey","Lecture notes"].filter(x=>x==="Expository"||papers.some(p=>p.type===x));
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
 $("#survey-count").textContent=papers.filter(p=>!isResearch(p)).length;
 const read=papers.filter(p=>status(p)==="read").length;
 $("#read-total").textContent=read;$("#library-progress").style.width=(100*read/papers.length)+"%";
 $("#nav-total").textContent=papers.length;$("#nav-saved").textContent=papers.filter(bookmarked).length;
 $("#nav-journal").textContent=Object.keys(savedData.journal).length||"";
 const complete=plan.phases.filter((p,i)=>savedData.phases[i]).length;
 $("#road-completion").textContent=complete+" of "+plan.phases.length+" stages complete";
 $("#road-progress").style.width=(complete*100/plan.phases.length)+"%";
 const physicsComplete=physics.modules.filter(m=>savedData.physics[m.id]).length;
 $("#physics-completion").textContent=physicsComplete+" of "+physics.modules.length+" modules complete";
 $("#physics-progress").style.width=(physicsComplete*100/physics.modules.length)+"%";
}
function bookmarkIcon(){const svg=document.createElementNS(NS,"svg");svg.setAttribute("viewBox","0 0 16 20");const path=document.createElementNS(NS,"path");path.setAttribute("d","M3 2h10v16l-5-4-5 4z");svg.append(path);return svg}
function toggleBookmark(p){savedData.bookmarks[p.id]=!bookmarked(p);persist();updateCounts();render();toast(bookmarked(p)?"Added to your reading list":"Removed from reading list")}
function cycleStatus(p){savedData.statuses[p.id]=({unread:"reading",reading:"read",read:"unread"})[status(p)];persist();updateCounts();render();toast({unread:"Marked unread",reading:"Marked as reading",read:"Marked as read"}[status(p)])}
function paperCard(p){
 const card=el("article","paper-card");const meta=el("div","paper-meta");meta.append(el("span","tag",p.type),el("span","level-tag",p.level));
 if(p.year)meta.append(el("span","paper-year",p.year));card.append(meta);
 const h=el("h3");h.append(link(p.title,p.url));card.append(h);
 card.append(el("p","authors",p.authors));card.append(el("p","paper-note",p.note));
 const row=el("div","paper-bottom");
 row.append(link(p.url.includes("arxiv.org")?"arXiv record ↗":p.type==="Book"?"Book / publisher ↗":p.type==="Research"?"Original paper ↗":"Source ↗",p.url,"paper-link"));
 if(p.url.includes("arxiv.org/abs/"))row.append(link("PDF ↗",p.url.replace("/abs/","/pdf/"),"paper-link"));
 const sb=button({unread:"Unread",reading:"Reading",read:"✓ Read"}[status(p)],"status-btn",()=>cycleStatus(p));sb.dataset.status=status(p);sb.title="Click to change reading status";sb.setAttribute("aria-label","Reading status: "+status(p)+". Click to change.");row.append(sb);
 const bb=button("","bookmark",()=>toggleBookmark(p));bb.append(bookmarkIcon());bb.setAttribute("aria-pressed",bookmarked(p));bb.setAttribute("aria-label",bookmarked(p)?"Remove bookmark":"Bookmark paper");bb.title=bookmarked(p)?"Remove bookmark":"Bookmark";row.append(bb);card.append(row);return card;
}
function filterPapers(){const q=fields.search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);let a=papers.filter(p=>{
 const t=[p.title,p.authors,p.topic,p.note,p.type,p.year,p.id].join(" ").toLowerCase();
 return (state.view!=="saved"||bookmarked(p))&&q.every(w=>t.includes(w))&&(!fields.topic.value||p.topic===fields.topic.value)&&(!fields.type.value||(fields.type.value==="Expository"?!isResearch(p):p.type===fields.type.value))&&(!fields.level.value||p.level===fields.level.value)&&(!fields.status.value||(fields.status.value==="saved"?bookmarked(p):status(p)===fields.status.value))
});
 if(fields.sort.value==="newest")a.sort((a,b)=>(b.year||0)-(a.year||0));if(fields.sort.value==="oldest")a.sort((a,b)=>(a.year||9999)-(b.year||9999));if(fields.sort.value==="title")a.sort((a,b)=>a.title.localeCompare(b.title));
 return a
}
function sectionFor(title,items,kind){
 const section=el("section","reading-section "+kind);
 const head=el("div","reading-section-head");
 head.append(el("h3","reading-section-title",title),el("span","reading-section-count",items.length+" readings"));
 section.append(head);
 if(items.length){
  const grid=el("div","topic-card-grid");grid.append(...items.map(paperCard));section.append(grid);
 }else section.append(el("p","no-section","No matching readings in this section."));
 return section
}
function render(){
 let a=filterPapers();const chosen=fields.topic.value;
 $("#result-count").textContent=a.length+" "+(a.length===1?"reading":"readings")+" found · "+new Set(a.map(p=>p.topic)).size+(new Set(a.map(p=>p.topic)).size===1?" topic":" topics");
 const root=$("#paper-list");root.replaceChildren();
 const filtered=!!(fields.search.value.trim()||fields.type.value||fields.status.value||fields.level.value||state.view==="saved");
 for(const t of topics){
  const group=a.filter(p=>p.topic===t);if(!group.length)continue;
  const expo=group.filter(p=>!isResearch(p)), research=group.filter(isResearch);
  const block=el("details","topic-block");
  block.open=!!chosen||filtered||openTopics.has(t);
  const summary=el("summary","topic-title");
  const title=el("div","topic-heading");title.append(el("h2","",t),el("p","topic-tally",expo.length+" expository · "+research.length+" research"));
  summary.append(title,el("span","topic-chevron","›"));block.append(summary);
  const body=el("div","topic-body");
  const themes=topicMeta[t];
  if(themes?.length){const concepts=el("details","topic-concepts");const cs=el("summary","","Theorems and concepts");concepts.append(cs,el("p","",themes.join(" · ")));body.append(concepts)}
  const expoSection=sectionFor("Expository readings",expo,"expository"), researchSection=sectionFor("Research papers",research,"research");
  const jumps=el("div","section-jumps");jumps.append(button("Expository readings · "+expo.length,"section-jump",()=>expoSection.scrollIntoView({behavior:"smooth"})),button("Research papers · "+research.length,"section-jump",()=>researchSection.scrollIntoView({behavior:"smooth"})));
  body.append(jumps,expoSection,researchSection);
  block.append(body);root.append(block);
  block.addEventListener("toggle",()=>{if(block.open)openTopics.add(t);else openTopics.delete(t)});
 }
 $("#empty").hidden=!!a.length;$("#more").hidden=true;
 $$("#side-topics button").forEach(b=>b.classList.toggle("active",!["roadmap","physics","journal"].includes(state.view)&&fields.topic.value===b.dataset.topic))
}
function resetFilters(){for(const [k,v] of Object.entries(fields))v.value=k==="sort"?"curated":"";state.limit=24;render()}
function setView(view,reset=true){
 if(!["library","saved","roadmap","physics","journal"].includes(view))view="library";
 const road=view==="roadmap"||view==="physics";
 state.view=view;document.title=(view==="physics"?"Physics for mathematicians":view==="roadmap"?"Mirror symmetry":view==="saved"?"Reading list":view==="journal"?"Learning journal":"Library")+" · Geometry Reading Room";
 $("#library-view").hidden=road||view==="journal";$("#roadmap-view").hidden=!road;$("#journal-view").hidden=view!=="journal";
 if(view==="journal")refreshJournal();
 $("#math-roadmap").hidden=view!=="roadmap";$("#physics-roadmap").hidden=view!=="physics";
 $("#math-hero-actions").hidden=view!=="roadmap";$("#physics-hero-actions").hidden=view!=="physics";
 $("#road-intro").textContent=view==="physics"?physics.intro:plan.intro;
 $("#breadcrumb").textContent={library:"Library",saved:"Reading list",roadmap:"Mirror symmetry",physics:"Mirror symmetry / Physics",journal:"Learning journal"}[view];
 $$(".navigation button").forEach(b=>b.classList.toggle("active",b.dataset.view===(road?"roadmap":view)));
 $$(".road-tabs button").forEach(b=>{b.classList.toggle("active",b.dataset.view===view);if(b.dataset.view===view)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 $("#library-title").replaceChildren(...(view==="saved"?[document.createTextNode("Your reading list"),el("span","title-period",".")]:[document.createTextNode("The Geometry"),el("br"),document.createTextNode("Reading Room"),el("span","title-period",".")]));
 $("#library-kicker").textContent=view==="saved"?"YOUR BOOKMARKED PAPERS":"A PERSONAL RESEARCH COLLECTION";
 $("#library-desc").textContent=view==="saved"?"Build a personal reading queue across topics. Bookmark any reading to return to it here.":"Explore the theorem arsenal through standard textbooks and expositions, landmark original papers, and further research. Open a topic to see both reading sections.";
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
 const top=el("div","feature-top");top.append(el("span","",p.topic+" · "+p.type),button("×","",()=>f.hidden=true));f.append(top,el("h3","",p.title),el("p","authors",p.authors),el("p","",p.note));
 const actions=el("div","hero-actions");actions.append(link("Open paper ↗",p.url,"primary"),button(bookmarked(p)?"Bookmarked":"Save to reading list","secondary",()=>{toggleBookmark(p);actions.lastChild.textContent=bookmarked(p)?"Bookmarked":"Save to reading list"}));f.append(actions);f.hidden=false;f.scrollIntoView({block:"nearest",behavior:"smooth"})
});
function h4(t){return el("h4","",t)}
function list(items){const u=el("ul");items.forEach(t=>u.append(el("li","",t)));return u}
$("#road-intro").textContent=plan.intro;
$("#workbook-summary").textContent=plan.phases.reduce((n,p)=>n+(p.exerciseCount||0),0)+" exercises · "+plan.phases.length+" stages · hints included";$("#assumptions").append(el("h3","","Starting point"),list(plan.assumptions));
$("#diagnostics").append(el("h3","","Prerequisite check"));
for(const d of plan.diagnostics)$("#diagnostics").append(h4(d.question),el("p","",d.ifNo));
$("#routes").append(el("h3","","Research directions"));
for(const r of plan.routes)$("#routes").append(h4(r.title),el("p","",r.text));
$("#capstone").append(el("h3","","Capstone: synthesize both sides"),list(plan.capstone));
plan.phases.forEach((p,i)=>{
 const d=el("details","phase");d.id="math-stage-"+(i+1);d.open=i===0;
 const s=el("summary");const tx=el("div");tx.append(el("h3","",p.title),el("div","phase-duration",p.duration+" · "+p.readings.length+" readings · "+p.exerciseCount+" exercises"));const n=el("span","phase-num",savedData.phases[i]?"✓":i+1);s.append(n,tx,el("span","phase-chevron","›"));d.append(s);
 const c=el("div","phase-content");c.append(h4("Goal"),el("p","",p.goal),h4("Topics"),list(p.topics),h4("Readings"));
 for(const r of p.readings){const item=el("div","reading-item");item.append(link(r.title,r.url));item.append(el("small","",r.authors));item.append(el("p","",r.assignment));c.append(item)}
 const exHead=el("div","exercise-heading");exHead.append(h4("Selected exercises"),el("span","muted",p.featuredExercises.length+" of "+p.exerciseCount));c.append(exHead);
 const selected=el("div","exercise-preview");
 for(const x of p.featuredExercises){const ex=el("article","exercise-item");ex.append(el("div","exercise-title",x.id+" · "+x.title),el("p","",x.prompt));selected.append(ex)}c.append(selected);
 const wb=el("div","workbook-callout");const copy=el("div");copy.append(el("strong","","Full exercise collection"),el("p","",p.exerciseCount+" problems for this stage, with hints and optional challenges."));wb.append(copy,link("Open stage "+(i+1)+" (PDF)",p.workbookUrl,"secondary workbook-link"));c.append(wb);
 const companion=physics.prerequisiteMap.find(x=>x.stage===i+1);
 if(companion){c.append(h4("Physics connections"),el("p","",companion.guidance));const chips=el("div","track-links");for(const n of companion.physicsModules)chips.append(button("Module "+n,"section-jump",()=>openPhysicsModule(n)));c.append(chips)}
 c.append(h4("Checkpoint"),el("p","",p.checkpoint));
 const lbl=el("label","phase-check");const cb=el("input");cb.type="checkbox";cb.checked=!!savedData.phases[i];lbl.append(cb,document.createTextNode("Mark this stage complete"));cb.addEventListener("change",()=>{savedData.phases[i]=cb.checked;n.textContent=cb.checked?"✓":i+1;persist();updateCounts()});c.append(lbl);d.append(c);$("#phases").append(d)
});
function openMathStage(n){setView("roadmap");const item=$("#math-stage-"+n);if(item){item.open=true;item.scrollIntoView({behavior:"smooth",block:"start"})}}
function openPhysicsModule(n){setView("physics");const item=$("#physics-module-"+n);if(item){item.open=true;item.scrollIntoView({behavior:"smooth",block:"start"})}}
function readingItem(r){const item=el("div","reading-item");item.append(link(r.title,r.url),el("small","",r.authors),el("p","",r.assignment));return item}
$("#physics-start").append(el("h3","","Starting point"),list(physics.assumptions));
$("#physics-anchor").append(el("h3","","Main textbook"),readingItem(physics.anchor));
$("#physics-fast").append(el("h3","","Shorter route"),el("p","",physics.fastTrack));
$("#physics-map").append(el("h3","","Connections to the math roadmap"));
for(const m of physics.prerequisiteMap){const row=el("div","map-item");row.append(button("Stage "+m.stage+" · "+m.title,"map-link",()=>openMathStage(m.stage)),el("p","",m.guidance));const links=el("div","track-links");for(const n of m.physicsModules)links.append(button("Module "+n,"section-jump",()=>openPhysicsModule(n)));row.append(links);$("#physics-map").append(row)}
$("#physics-capstone").append(el("h3","","Physics capstone"),list(physics.capstone));
physics.modules.forEach((m,i)=>{
 const d=el("details","phase physics-phase");d.id="physics-module-"+(i+1);d.open=i===0;
 const s=el("summary");const tx=el("div");tx.append(el("h3","",m.title),el("div","phase-duration",m.duration+" · "+m.readings.length+" readings · "+m.exercises.length+" exercises"));
 const n=el("span","phase-num",savedData.physics[m.id]?"✓":i+1);s.append(n,tx,el("span","phase-chevron","›"));d.append(s);
 const c=el("div","phase-content");c.append(h4("Goal"),el("p","",m.goal),h4("Topics"),list(m.topics),h4("Readings"));
 for(const r of m.readings)c.append(readingItem(r));
 c.append(h4("Exercises"),list(m.exercises));const rigor=el("div","rigor-note");rigor.append(el("strong","","Mathematical rigor"),el("p","",m.rigor));c.append(rigor);
 c.append(h4("Math roadmap connection"),el("p","",m.roadmapLink));const chips=el("div","track-links");for(const j of m.roadmapStages)chips.append(button("Stage "+j,"section-jump",()=>openMathStage(j)));c.append(chips);
 c.append(h4("Checkpoint"),el("p","",m.checkpoint));
 const lbl=el("label","phase-check");const cb=el("input");cb.type="checkbox";cb.checked=!!savedData.physics[m.id];lbl.append(cb,document.createTextNode("Mark this physics module complete"));cb.addEventListener("change",()=>{savedData.physics[m.id]=cb.checked;n.textContent=cb.checked?"✓":i+1;persist();updateCounts()});c.append(lbl);d.append(c);$("#physics-modules").append(d);
});
$("#theme-toggle").addEventListener("click",()=>{savedData.theme=savedData.theme==="dark"?"light":"dark";document.documentElement.classList.toggle("dark",savedData.theme==="dark");persist()});
document.documentElement.classList.toggle("dark",savedData.theme==="dark");
$("#menu-toggle").addEventListener("click",()=>$(".sidebar").classList.toggle("open"));
document.addEventListener("keydown",e=>{if(e.key==="/"&&!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName)){e.preventDefault();if(["roadmap","physics","journal"].includes(state.view))setView("library");fields.search.focus()}if(e.key==="Escape")$(".sidebar").classList.remove("open")});
$("#export-progress").addEventListener("click",()=>{
 const blob=new Blob([JSON.stringify(savedData,null,2)],{type:"application/json"});const u=URL.createObjectURL(blob);const a=el("a");a.href=u;a.download="geometry-reading-progress.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast("Progress and journal exported")
});
$("#progress-import").addEventListener("change",async e=>{
 try{const file=e.target.files[0];if(!file)return;const d=JSON.parse(await file.text());
 if(!d||typeof d!=="object"||!d.bookmarks||!d.statuses||!d.phases)throw Error("Invalid progress file");
 const bookmarks={},statuses={},phases={},physicsProgress={};for(const p of papers){if(d.bookmarks[p.id]===true)bookmarks[p.id]=true;if(["unread","reading","read"].includes(d.statuses[p.id]))statuses[p.id]=d.statuses[p.id]}
 plan.phases.forEach((p,i)=>{if(d.phases[i]===true)phases[i]=true});physics.modules.forEach(m=>{if(d.physics?.[m.id]===true)physicsProgress[m.id]=true});const journal={...savedData.journal};
 for(const [day,entry] of Object.entries(normalizeJournal(d.journal))){
  if(!journal[day]||entry.updatedAt>journal[day].updatedAt)journal[day]=entry;
 }
 const previous=savedData;
 savedData={bookmarks,statuses,phases,physics:physicsProgress,journal,theme:d.theme==="dark"?"dark":"light"};
 if(!persist()){savedData=previous;throw Error("Could not save progress")}
 location.reload()
 }catch{toast("Could not import that progress file")}finally{e.target.value=""}
});
// Daily reflections are stored only in this browser; one editable entry per local calendar day.
function localDay(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
}
function validDay(day){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
 const d=new Date(day+"T12:00:00");
 return !Number.isNaN(d.getTime())&&localDay(d)===day;
}
function normalizeJournal(raw){
 const entries={};
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return entries;
 for(const [day,item] of Object.entries(raw)){
  if(!validDay(day)||!item||typeof item.text!=="string"||!item.text.trim()||item.text.length>20000)continue;
  entries[day]={text:item.text,updatedAt:typeof item.updatedAt==="string"&&!Number.isNaN(Date.parse(item.updatedAt))?new Date(item.updatedAt).toISOString():""};
 }
 return entries;
}
const journalInput=$("#journal-text");
let journalDay=localDay();
let journalEditingPast=false;
let journalBaseline="";
function renderJournalPreview(){
 const preview=$("#journal-preview");
 if(journalInput.value.trim())JournalFormat.render(preview,journalInput.value);
 else preview.replaceChildren(el("p","muted","Your formatted notes appear here as you type."));
}
let journalPreviewTimer;
function queueJournalPreview(){clearTimeout(journalPreviewTimer);journalPreviewTimer=setTimeout(renderJournalPreview,60)}

function dateLabel(day){
 return new Intl.DateTimeFormat(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"}).format(new Date(day+"T12:00:00"));
}
function journalDirty(){return journalInput.value!==journalBaseline}
function journalEditorHeader(){
 const today=journalDay===localDay();
 $("#journal-editor-title").textContent=today?"Today’s entry":"Edit entry";
 $("#journal-date").textContent=dateLabel(journalDay);
 $("#journal-save").textContent=savedData.journal[journalDay]?"Update entry":today?"Save today’s entry":"Save entry";
 $("#journal-today").hidden=today;
}
function loadJournalDay(day){
 journalDay=day;journalEditingPast=day!==localDay();
 journalBaseline=savedData.journal[day]?.text||"";
 journalInput.value=journalBaseline;
 renderJournalPreview();
 journalEditorHeader();
 $("#journal-status").textContent=journalBaseline?"Saved":"";
}
function changeJournalDay(day){
 if(journalDay===day){journalInput.focus();return}
 if(journalDirty()&&!window.confirm("Discard your unsaved changes?"))return;
 loadJournalDay(day);journalInput.focus();
 $("#journal-form").scrollIntoView({block:"start",behavior:"smooth"});
}
function journalHistory(){
 const entries=Object.entries(savedData.journal).sort(([a],[b])=>b.localeCompare(a));
 $("#journal-total").textContent=entries.length;
 $("#journal-month").textContent=entries.filter(([day])=>day.slice(0,7)===localDay().slice(0,7)).length;
 $("#nav-journal").textContent=entries.length||"";
 $("#journal-history-count").textContent=entries.length?entries.length+" "+(entries.length===1?"day of learning":"days of learning"):"";
 $("#journal-empty").hidden=entries.length>0;
 const root=$("#journal-entries");root.replaceChildren();
 for(const [day,entry] of entries){
  const card=el("article","journal-entry");
  const head=el("div","journal-entry-head");
  const date=el("h3","",dateLabel(day));
  const actions=el("div","journal-entry-actions");
  const edit=button("Edit","text-button",()=>changeJournalDay(day));
  edit.setAttribute("aria-label","Edit entry for "+dateLabel(day));
  const remove=button("Delete","text-button journal-delete",()=>{
   if(!window.confirm("Delete the journal entry for "+dateLabel(day)+"?"))return;
   delete savedData.journal[day];
   if(!persist()){savedData.journal[day]=entry;toast("Could not delete the entry. Try again.");return}
   if(journalDay===day){loadJournalDay(localDay())}
   journalHistory();toast("Journal entry deleted");
  });
  remove.setAttribute("aria-label","Delete entry for "+dateLabel(day));
  actions.append(edit,remove);head.append(date,actions);
  const body=el("div","journal-entry-text");JournalFormat.render(body,entry.text);card.append(head,body);root.append(card);
 }
}
function refreshJournal(){
 // Reopen today on a new day, unless the user is working on a historical entry or draft.
 if(!journalEditingPast&&journalDay!==localDay()&&!journalDirty())loadJournalDay(localDay());
 else journalEditorHeader();
 journalHistory();
}
$("#journal-form").addEventListener("submit",e=>{
 e.preventDefault();
 const text=journalInput.value.trim();
 if(!text){$("#journal-status").textContent="Write a little about what you learned first.";journalInput.focus();return}
 const previous=savedData.journal[journalDay];
 savedData.journal[journalDay]={text,updatedAt:new Date().toISOString()};
 if(!persist()){
  if(previous)savedData.journal[journalDay]=previous;else delete savedData.journal[journalDay];
  $("#journal-status").textContent="Could not save. Your text is still here; try again or copy it somewhere safe.";
  return;
 }
 journalBaseline=text;journalInput.value=text;
 renderJournalPreview();
 journalEditorHeader();journalHistory();
 $("#journal-status").textContent="Saved";
 toast("Journal entry saved");
});
JournalFormat.attach(journalInput,()=>{$("#journal-status").textContent=journalDirty()?"Unsaved changes":journalBaseline?"Saved":"";queueJournalPreview()});
$("#journal-today").addEventListener("click",()=>changeJournalDay(localDay()));
window.addEventListener("focus",()=>{if(state.view==="journal")refreshJournal()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&state.view==="journal")refreshJournal()});
loadJournalDay(localDay());
setView(location.hash.slice(1)||"library");updateCounts();
