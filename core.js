'use strict';
/* Eden — dates, lecture des phrases, petites règles. Sans écran, testable seul. */
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const dateOf=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const today=()=>iso(new Date());
const addDays=(s,n)=>{const d=dateOf(s);d.setDate(d.getDate()+n);return iso(d)};
const monday=s=>addDays(s,-((dateOf(s).getDay()+6)%7));
const JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const longDay=s=>{const d=dateOf(s);return`${JOURS[d.getDay()]} ${d.getDate()===1?'1er':d.getDate()} ${MOIS[d.getMonth()]}`};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const relDay=s=>{const t=today();return s===t?"aujourd'hui":s===addDays(t,1)?'demain':s===addDays(t,-1)?'hier':longDay(s)};
const mins=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m?+m[1]*60+ +m[2]:null};
const hhmm=m=>`${pad(Math.floor(m/60)%24)}:${pad(m%60)}`;
const heure=t=>{const m=mins(t);return m===null?'':Math.floor(m/60)+' h'+(m%60?' '+pad(m%60):'')};
const duree=m=>m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?' '+pad(m%60):''}`;
const plain=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,"'");
const SLOT={'Matin':8,'Après-midi':14,'Soir':19};
const momentOf=t=>{const m=mins(t);return m===null?null:m<720?'Matin':m<1080?'Après-midi':'Soir'};
const rank=x=>mins(x.time)??((SLOT[x.moment]??12)*60+59);
/* Couleur de l'heure : matin doré, soir indigo. */
function tint(m){const h=Math.max(7,Math.min(22,m/60)),s=[[7,[245,166,60]],[11,[243,190,70]],[15,[92,166,245]],[22,[106,98,230]]];
 for(let i=1;i<s.length;i++)if(h<=s[i][0]){const k=(h-s[i-1][0])/(s[i][0]-s[i-1][0]);return`rgb(${s[i][1].map((v,j)=>Math.round(s[i-1][1][j]+(v-s[i-1][1][j])*k))})`}return'rgb(106,98,230)'}

/* « Ficher les obligations demain 14h !! » → titre, jour, heure, matière, priorité */
function parseQuick(text,subjects=[],ref=today()){
 let t=' '+text.replace(/’/g,"'").trim()+' ';const r={title:'',day:null,time:null,moment:null,subject:null,prio:0};
 const take=(re,f)=>{const m=re.exec(t);if(!m||f(m)===false)return false;t=t.slice(0,m.index)+' '+t.slice(m.index+m[0].length);return true};
 take(/\s(!{1,3})(?=\s)/,m=>{r.prio=Math.min(2,m[1].length)});
 take(/\s(urgent|important)\s*$/i,m=>{r.prio=/^u/i.test(m[1])?2:1});
 take(/\s(?:a|à|vers|pour)?\s*([01]?\d|2[0-3])\s*(?:h|:|heures?)\s*([0-5]\d)?(?=[\s,.])/i,m=>{r.time=pad(m[1])+':'+(m[2]||'00')});
 if(!r.time)take(/\sà midi(?=[\s,.])/i,()=>{r.time='12:00'});
 take(/\saprès[- ]demain(?=[\s,.])/i,()=>{r.day=addDays(ref,2)})||take(/\sdemain(?=[\s,.])/i,()=>{r.day=addDays(ref,1)})||take(/\saujourd'hui(?=[\s,.])/i,()=>{r.day=ref})||
 take(/\s(?:le\s+)?(\d{1,2})(?:er)?\s+(janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre)(?=[\s,.])/i,m=>{const mo=MOIS.findIndex(x=>plain(x)===plain(m[2])),y=dateOf(ref).getFullYear();let d=`${y}-${pad(mo+1)}-${pad(m[1])}`;if(d<addDays(ref,-60))d=`${y+1}${d.slice(4)}`;r.day=d})||
 take(/\s(?:le\s+)?(\d{1,2})\/(\d{1,2})(?=[\s,.])/,m=>{if(m[2]>12||m[1]>31)return false;r.day=`${dateOf(ref).getFullYear()}-${pad(m[2])}-${pad(m[1])}`;if(r.day<addDays(ref,-60))r.day=`${dateOf(ref).getFullYear()+1}${r.day.slice(4)}`})||
 take(/\s(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?:\s+prochain)?(?=[\s,.])/i,m=>{const w=JOURS.indexOf(m[1].toLowerCase()),c=dateOf(ref).getDay();r.day=addDays(ref,((w-c+7)%7)||7)});
 take(/\s(?:ce |le |dans l'|cet |cette |l')?(matin|après[- ]midi|aprem|soir|nuit)(?=[\s,.])/i,m=>{const k=plain(m[1]);r.moment=k==='matin'?'Matin':k.startsWith('apr')?'Après-midi':'Soir'});
 if(r.time)r.moment=momentOf(r.time);
 const p=' '+plain(t)+' ';for(const s of subjects)if((s.keys||[]).concat(s.name).some(k=>new RegExp(`[^a-z]${plain(k).replace(/[^a-z0-9 ]/g,'.')}[^a-z]`).test(p))){r.subject=s.id;break}
 r.title=cap(t.replace(/\s+/g,' ').replace(/\s+([,.])/g,'$1').replace(/[\s,]+$/,'').trim());return r}

/* Cours et tâches d'un jour. Un cours « chaque semaine » revient jusqu'à sa date de fin. */
function occurs(e,day){if(e.day===day)return true;if(!e.weekly||day<e.day||(e.until&&day>e.until)||(e.skip||[]).includes(day))return false;return dateOf(e.day).getDay()===dateOf(day).getDay()}
function clashes(list){const t=list.filter(x=>mins(x.time)!==null&&mins(x.end)!==null).sort((a,b)=>mins(a.time)-mins(b.time)),out=[];for(let i=1;i<t.length;i++)if(mins(t[i].time)<mins(t[i-1].end))out.push([t[i-1],t[i]]);return out}
/* Colonnes côte à côte pour ce qui se chevauche. */
function lanes(list){const s=[...list].sort((a,b)=>mins(a.time)-mins(b.time)||mins(b.end)-mins(a.end));let g=[],end=-1;const flush=()=>{const c=[];for(const x of g){let i=c.findIndex(e=>e<=mins(x.time));if(i<0)i=c.push(0)-1;c[i]=mins(x.end);x.lane=i}g.forEach(x=>x.of=c.length);g=[]};
 for(const x of s){if(g.length&&mins(x.time)>=end){flush();end=-1}g.push(x);end=Math.max(end,mins(x.end))}flush();return s}
function streak(has,from=today()){let n=0,d=from;if(!has(d))d=addDays(d,-1);while(has(d)){n++;d=addDays(d,-1)}return n}

/* Moments libres d'une journée, pour poser une tâche de `len` minutes. */
function freeSlot(busy,len,from=540,to=1290,gap=10){const b=busy.filter(x=>mins(x.time)!==null).map(x=>[mins(x.time),mins(x.end)??mins(x.time)+45]).sort((a,c)=>a[0]-c[0]);let t=Math.ceil(from/15)*15;
 for(const[s,e]of b){if(e+gap<=t)continue;if(s-gap>=t+len)break;t=Math.ceil((e+gap)/15)*15}return t+len<=to?t:null}

/* Découper un cours : on garde le niveau de titre qui donne un nombre de parties raisonnable. */
const LEVELS=[/^(?:partie|titre|livre)\s+(?:[ivx]+|\d+|premi|second|prélim|un\b|deux)/i,/^(?:chapitre|séance|leçon|thème|fiche)\s+(?:[ivx]+|\d+|premi|second|prélim|introd|un\b|deux)/i,/^section\s+(?:[ivx]+|\d+|premi|prélim)/i,/^(?:§|paragraphe)\s*\d/i,/^(?:I|II|III|IV|V|VI|VII|VIII|IX|X)\s*[-.)–—:]{1,2}\s*\S/,/^[A-H]\s*[-.)–—:]{1,2}\s*[A-ZÀ-Ý«"']/];
const short=t=>{if(t.length<=80)return t;const m=/^(.{14,78}?)(?:\s[–—-]\s|\.\s|\s:\s|,\s)/.exec(t);return m?m[1]:t.slice(0,t.lastIndexOf(' ',76))+'…'};
function detectParts(pages){let at=0;const seen=new Set,by=LEVELS.map(()=>[]);
 pages.forEach((t,k)=>{for(const raw of t.split('\n')){const l=raw.replace(/\s+/g,' ').trim();if(l.length<6||l.length>150||/^[A-Z]\.{2,}/.test(l)||/^[A-Z]\. ?[A-ZÉ-]{3,},? ?[,«(]/.test(l)||/\.{4,}|…{2,}|\s\d{1,3}$/.test(l)&&/\.{3,}|…/.test(l))continue;const v=LEVELS.findIndex(r=>r.test(l));if(v<0)continue;const q=v+plain(l);if(seen.has(q))continue;seen.add(q);by[v].push({title:l.replace(/[\s:.]+$/,''),page:k+1,at:at++})}});
 /* On cherche des parties de cinq à six pages, réparties sur tout le document. */
 const N=pages.length,ideal=Math.min(14,Math.max(3,N/5.5)),C=[];by.forEach((b,i)=>{C.push(b);if(i){const u=by.slice(0,i+1).flat().sort((x,y)=>x.at-y.at);C.push(u)}});let best=null,top=N<13?1.5:1.25;
 for(const b of C){if(b.length<3||b.length>22)continue;const pg=new Set(b.map(x=>x.page)).size,s=Math.abs(Math.log(b.length/ideal))+(N<13?.7:1.2)*(1-pg/Math.min(b.length,N))+(N>6?.8*(b[0].page-1)/N+.8*Math.max(0,.6-(b[b.length-1].page-b[0].page)/N):0);if(s<top){top=s;best=b}}
 if(best){best=best.map(x=>({title:short(x.title),page:x.page}));if(best[0].page>2)best=[{title:'Début du cours',page:1},...best];return best}
 const n=pages.length;if(n<2)return[{title:'Tout le document',page:1}];const c=Math.min(8,Math.max(2,Math.round(n/6))),w=n/c;return Array.from({length:c},(_,i)=>{const a=Math.floor(i*w)+1,b=Math.floor((i+1)*w);return{title:a===b?`Page ${a}`:`Pages ${a} à ${b}`,page:a}})}

/* Quatre étapes, puis des révisions de plus en plus espacées. */
const ETAPES=['Lu','Récap au cahier','Exercice','Acquis'],ECART=[2,5,12,30,60],TEMPS=[30,30,30,15];
function advance(p,day=today()){const step=Math.min(4,(p.step||0)+1);return step===4?{step,n:0,due:addDays(day,ECART[0])}:{step,due:null}}
function review(p,g,day=today()){if(g===0)return{step:2,n:0,due:null};const n=g===2?Math.min(ECART.length-1,(p.n||0)+1):p.n||0;return{n,due:addDays(day,g===2?ECART[n]:2)}}
const partLeft=p=>TEMPS.slice(p.step||0).reduce((a,b)=>a+b,0);
/* Un morceau de moins de deux pages rejoint son voisin ; `pp` retient la longueur de chaque partie. */
function regroup(l,N){const o=[];l.forEach((p,k)=>{const n=Math.max(.5,(l[k+1]?.page??N+1)-p.page),z=o[o.length-1];if(z&&z.pp<2){z.pp+=n;z.plus=1}else o.push({...p,pp:n})});
 if(o.length>1&&o[o.length-1].pp<2){const z=o.pop();o[o.length-1].pp+=z.pp;o[o.length-1].plus=1}return o.map(({plus,...p})=>({...p,title:plus?p.title.replace(/…?$/,'')+', et la suite':p.title}))}
/* Temps d'une partie selon sa longueur, le rythme choisi et l'épreuve. */
const poids=p=>Math.max(.35,Math.min(2.4,(p.pp||5.5)/5.5)),etapes=(p,f=1)=>TEMPS.map((t,k)=>k<(p.step||0)?0:t*poids(p)*f),partMin=(p,f=1)=>{const m=etapes(p,f).reduce((a,b)=>a+b,0);return m?Math.max(10,Math.round(m/5)*5):0};
/* Ce qu'une séance couvre : de `c` à `c+m` minutes du travail restant sur la partie. */
const GESTES=['Lire','Ficher','S\'exercer','Réciter'];
function seance(p,f,c,m){const T=etapes(p,f),tot=T.reduce((a,b)=>a+b,0)||1,k=partMin(p,f)/tot;let at=0,pas=0;const g=[];T.forEach((t,i)=>{if(!t)return;const a=at,b=at+=t*k;if(b>c+2&&a<c+m-2)g.push(i);if(b<=c+m+2&&b>c+2)pas++});
 const v=g.map((i,n)=>n?GESTES[i].toLowerCase():GESTES[i]);return{pas,geste:v.length>1?v.slice(0,-1).join(', ')+' et '+v[v.length-1]:v[0]||'Revoir'}}
const titreNet=t=>{let r=t.replace(/^(?:sous-)?(?:section|chapitre|titre|partie|paragraphe|séance|leçon|§)\s*(?:[ivx]+|\d+|1er|préliminaire|premi\S+|second\S*)?(?:\s*(?:et|à)\s*\d+)?\s*[-–—:.)]+\s*/i,'').replace(/^(?:[IVX]+|[A-H]|\d+)\s*[-–—:.)]+\s*/,'').trim();if(r.length<5)r=t;const[a,z]=r.split(/(?=, et la suite$)/);return cap(a===a.toUpperCase()?a.toLowerCase():a)+(z||'')};

/* Répartir ce qui reste jusqu'aux partiels. Recalculé à chaque fois : un retard se rattrape tout seul sur les jours suivants.
   exams : {id,day} ; work : {exam,id,min} dans l'ordre ; cap(jour) : minutes possibles. */
function planify(exams,work,cap,from=today()){const E=exams.filter(e=>e.day>from).sort((a,b)=>a.day<b.day?-1:1),q={},days={},gap=(a,b)=>Math.round((dateOf(b)-dateOf(a))/864e5);
 for(const e of E)q[e.id]=work.filter(w=>w.exam===e.id).map(w=>({...w}));
 const left=id=>q[id].reduce((a,w)=>a+w.min,0),last=E.length?E[E.length-1].day:from,C={};let acc=0;for(let d=from;d<=last;d=addDays(d,1)){C[d]=acc;acc+=cap(d)}
 for(let d=from;d<last;d=addDays(d,1)){let c=cap(d);const out=[];
  while(c>=15){let open=E.filter(e=>e.day>d&&left(e.id)>0);if(!open.length)break;
   /* Trop de travail avant une date ? On ne s'occupe que de ce qui tombe avant elle. */
   let load=0,k=0,room=c;for(const e of open){load+=left(e.id);const z=C[e.day]-C[addDays(d,1)];if(load>=.85*(room+z)){k=open.filter(x=>x.day<=e.day).length;break}}if(k)open=open.slice(0,k);
   const veille=open.find(e=>addDays(d,1)===e.day),e=veille||open.map(x=>[left(x.id)/gap(d,x.day)/(1+out.filter(o=>o.exam===x.id).reduce((a,o)=>a+o.min,0)/45),x]).sort((a,b)=>b[0]-a[0])[0][1];
   const w=q[e.id][0],m=Math.min(w.min,c,60);if(m<30&&w.min>m)break;const prev=out.find(o=>o.id===w.id);prev?prev.min+=m:out.push({...w,min:m});w.min-=m;c-=m;if(w.min<=0)q[e.id].shift()}
  if(out.length)days[d]=out}
 const missing={};for(const e of E)if(left(e.id)>0)missing[e.id]=left(e.id);return{days,missing}}
if(typeof module!=='undefined')module.exports={regroup,partMin,seance,titreNet,etapes,freeSlot,detectParts,advance,review,planify,parseQuick,occurs,clashes,lanes,streak,iso,addDays,monday,heure,duree,mins,hhmm,rank,longDay,plain,tint};
