'use strict';
/* Eden — le mouvement. Chaque animation répond à un geste ou montre ce qui vient de changer. */
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||document.hidden;
/* Un vrai ressort, calculé : `z` règle le rebond (0,5 : franc ; 0,72 : à peine). */
const ressort=(z,f)=>{const w=2*Math.PI*f,d=w*Math.sqrt(1-z*z),o=[];for(let k=0;k<=48;k++){const t=k/48;o.push(k===48?1:+(1-Math.exp(-z*w*t)*(Math.cos(d*t)+z*w/d*Math.sin(d*t))).toFixed(4))}return`linear(${o})`};
const LIN=CSS.supports('transition-timing-function','linear(0,1)'),SPRING=LIN?ressort(.5,2):'cubic-bezier(.3,1.3,.5,1)',SOFT=LIN?ressort(.7,1.45):'cubic-bezier(.3,1.12,.4,1)',EASE='cubic-bezier(.22,.8,.24,1)';
document.documentElement.style.setProperty('--spring',SPRING);document.documentElement.style.setProperty('--soft',SOFT);
const move=(e,k,o)=>calm()||!e?.animate?{finished:Promise.resolve(),cancel(){}}:e.animate(k,typeof o==='number'?{duration:o,easing:EASE}:{easing:EASE,...o});

/* Avant et après un changement : ce qui a bougé glisse, ce qui arrive apparaît, ce qui part s'efface. */
const Flip={
 snap(){const m=new Map;if(calm())return m;for(const e of $$('#main [data-k]')){const r=e.getBoundingClientRect();if(r.bottom>-200&&r.top<innerHeight+200)m.set(e.dataset.k,{r,e,v:e.dataset.v})}return m},
 play(old){if(!old.size)return;const seen=new Set;for(const e of $$('#main [data-k]')){const k=e.dataset.k,o=old.get(k);seen.add(k);const r=e.getBoundingClientRect();
   if(!o&&Morph.born&&k.includes(Morph.born.id)){const q=Morph.born.r;Morph.born=null;move(e,[{transform:`translate(${q.left-r.left}px,${q.top-r.top}px) scale(1.04)`,opacity:.2,filter:'blur(5px)'},{opacity:1,filter:'blur(0)',offset:.35},{transform:'none'}],{duration:620,easing:SOFT});continue}
   if(!o){if(r.top<innerHeight&&r.bottom>0)move(e,[{opacity:0,transform:'scale(.86)'},{opacity:1,offset:.3},{transform:'none'}],{duration:560,easing:SPRING});continue}
   const x=o.r.left-r.left,y=o.r.top-r.top;if(e.dataset.size!==undefined&&(Math.abs(o.r.width-r.width)>1||Math.abs(o.r.height-r.height)>1))move(e,[{transform:`translate(${x}px,${y}px)`,width:o.r.width+'px',height:o.r.height+'px'},{transform:'none',width:r.width+'px',height:r.height+'px'}],{duration:360});
   else if(Math.abs(x)>1||Math.abs(y)>1)move(e,[{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:420})}
  for(const[k,o]of old)if(!seen.has(k)&&!o.e.isConnected&&o.r.width){const g=o.e;g.removeAttribute('data-k');const s=g.style;s.position='fixed';s.left=o.r.left+'px';s.top=o.r.top+'px';s.width=o.r.width+'px';s.height=o.r.height+'px';s.margin=0;s.pointerEvents='none';s.zIndex=5;const d=document.createElement('div');d.className='page ghosts';d.append(g);document.body.append(d);move(g,[{opacity:1},{opacity:0,transform:'scale(.95)'}],{duration:130,fill:'forwards'}).finished.then(()=>d.remove(),()=>d.remove())}},
 /* Barres : elles partent de leur ancienne valeur. */
 bars(old){for(const e of $$('#main [data-bar]')){const p=old.get(e.dataset.bar),n=+e.dataset.n;if(p!==undefined&&p!==n)move(e,e.dataset.ax==='h'?[{height:p+'%'},{height:n+'%'}]:[{flexGrow:p},{flexGrow:n}],{duration:700})}},
 values(){const m=new Map;for(const e of $$('#main [data-bar]'))m.set(e.dataset.bar,+e.dataset.n);return m}};

/* D'un écran à l'autre. `hero` : la carte qui devient la page, ou la page qui redevient carte. */
const Page={go(swap,kind,hero,back){if(calm()||!document.startViewTransition)return swap();const R=document.documentElement;R.dataset.vt=kind;if(hero)hero.style.viewTransitionName='hero';
  const t=document.startViewTransition(()=>{if(hero)hero.style.viewTransitionName='';swap();const n=back?$(`#main [data-open="${CSS.escape(back)}"],#main [data-doc="${CSS.escape(back)}"]`)?.closest('.card,.doc'):kind==='open'?$('#main>*'):null;if(n){n.style.viewTransitionName='hero';t.finished.finally(()=>n.style.viewTransitionName='')}});
  this.t=t;t.ready.catch(()=>{});t.updateCallbackDone.catch(()=>{});t.finished.catch(()=>{}).finally(()=>{if(this.t===t){this.t=null;delete R.dataset.vt}})}};
/* On n'attend jamais une animation : un geste pendant un passage d'écran le termine et compte tout de suite. */
const sous=e=>e.target===document.documentElement?document.elementFromPoint(e.clientX,e.clientY)||e.target:e.target;
addEventListener('pointerdown',()=>{if(Page.t){Page.t.skipTransition();Page.t=null}},true);
addEventListener('click',e=>{if(e.isTrusted&&e.target===document.documentElement){const x=sous(e);if(x!==e.target&&x!==document.body){e.stopPropagation();x.focus?.();x.click()}}},true);

/* La pastille de sélection glisse d'un choix à l'autre. */
function slide(root,sel,key){const on=$(sel,root);if(!on)return;const r={l:on.offsetLeft,t:on.offsetTop,w:on.offsetWidth},o=slide.m.get(key);slide.m.set(key,r);if(!o||o.l===r.l&&o.t===r.t)return;move(on,[{'--px':o.l-r.l+'px','--py':o.t-r.t+'px','--pw':o.w+'px'},{'--px':Math.min(0,o.l-r.l)+'px','--py':(o.t-r.t)/2+'px','--pw':(o.t===r.t?Math.abs(o.l-r.l)+Math.max(o.w,r.w):r.w)+'px',offset:.38},{'--px':'0px','--py':'0px','--pw':r.w+'px'}],{duration:420})}slide.m=new Map;
for(const n of['--px','--py'])try{CSS.registerProperty({name:n,syntax:'<length>',inherits:true,initialValue:'0px'})}catch(e){}
try{CSS.registerProperty({name:'--pw',syntax:'<length-percentage>',inherits:true,initialValue:'100%'})}catch(e){}

/* Cocher : le rond se remplit, le trait se dessine, la ligne se raye, puis la tâche prend sa nouvelle place. */
function tick(btn,then){const row=btn.closest('.row,.l')||btn;if(calm())return then();row.classList.add('done','ticking');btn.setAttribute('aria-checked','true');
 move($('i',btn),[{transform:'scale(.7)'},{transform:'scale(1)'}],{duration:480,easing:SPRING});move($('path',btn),[{strokeDasharray:14,strokeDashoffset:14},{strokeDasharray:14,strokeDashoffset:0}],{duration:240});
 const b=$('b,[data-edit]',row);if(b)move(b,[{backgroundSize:'0% 1.5px'},{backgroundSize:'100% 1.5px'}],{duration:320});setTimeout(then,460)}

/* Le rail : un point de lumière à l'heure qu'il est, et le passé qui s'estompe. */
const Rail={last:null,
 place(first){const R=$('.rail[data-live]');if(!R)return;const n=new Date,m=n.getHours()*60+n.getMinutes(),top=R.getBoundingClientRect().top,P=$$('.row[data-m]',R).map(e=>{const c=$('.chk',e).getBoundingClientRect();return[+e.dataset.m,c.top+c.height/2-top]});$('.sun',R).hidden=$('.past',R).hidden=!P.length;if(!P.length)return;
  const a=P[0],z=P[P.length-1];let y;if(m<=a[0])y=a[1]-Math.min(14,(a[0]-m)/6);else if(m>=z[0])y=z[1]+Math.min(R.offsetHeight-z[1]-4,Math.max(0,(m-z[0])/3));else for(let i=1;i<P.length;i++)if(m<P[i][0]){const[p,q]=[P[i-1],P[i]];y=p[1]+(q[1]-p[1])*(m-p[0])/(q[0]-p[0]);break}
  for(const[t,q]of P){if(t>m&&y>q-19)y=Math.min(y,q-19);if(t<=m&&y<q+19)y=q+19}const nx=P.find(x=>x[0]>m);if(nx&&y>nx[1]-12)y=nx[1]-12;
  const s=$('.sun',R),p=$('.past',R),near=$$('.row>time',R).some(e=>{if(!e.textContent.trim())return false;const c=e.getBoundingClientRect();return Math.abs(c.top+c.height/2-top-y)<19});R.style.setProperty('--sun',tint(m));s.style.top=y+'px';p.style.height=Math.max(0,y-18)+'px';$('time',s).textContent=near?'':heure(hhmm(m));
  if(first){move(s,[{top:P[0][1]-14+'px',opacity:0},{opacity:1,offset:.25},{top:y+'px',opacity:1}],{duration:900});move(p,[{height:0},{height:p.style.height}],{duration:900})}}};

/* La transformation : l'élément touché devient la fiche, et la fiche redevient l'élément.
   Une seule coque change de place, de taille, d'arrondi et de couleur ; les contenus se fondent l'un dans l'autre dans un léger flou. */
const Morph={src:null,at:0,key:null,to:null,born:null,
 touch(e){this.src=e?.closest('.slot,.chip,.bloc,.row,.tile,.card,.ex,.part,.doc,.mi,.l,.btn,.ask,.psg')||e;this.at=performance.now()},
 ok(r){return r&&r.width>4&&r.height>4&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth},
 find(){const q=this.to?`#main .cal [data-edit="${this.to}"],#main [data-edit="${this.to}"]`:this.key;this.to=null;const e=q&&$(q);return e?.closest('.row,.l')||e},
 skin(e){const c=getComputedStyle(e),f=c.backgroundColor;return{bg:/, 0\)|transparent/.test(f)?getComputedStyle(document.body).getPropertyValue('--card'):f,r:c.borderRadius||'10px'}},
 coque(r,bg,rad){const s=document.createElement('div');s.className='coque';Object.assign(s.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:rad,background:bg});return s},
 go(s,a,b,o){const T=o.duration;move(s,[{left:a.left+'px',width:a.width+'px'},{left:b.left+'px',width:b.width+'px'}],{duration:T,easing:SOFT,fill:'both'});move(s,[{top:a.top+'px',height:a.height+'px'},{top:b.top+'px',height:b.height+'px'}],{duration:T,easing:SOFT,fill:'both',delay:o.lag??28});return move(s,[{borderRadius:o.ra,background:o.ba},{borderRadius:o.rb,background:o.bb}],{duration:T*.5,fill:'both'})},
 clone(e,r){const c=e.cloneNode(true);c.removeAttribute('data-k');c.className+=' clone';c.style.cssText+=`;position:absolute;left:0;top:0;width:${r.width}px;height:${r.height}px;margin:0;transform:none`;return c},
 open(b){const e=this.src,fresh=performance.now()-this.at<700;this.src=null;this.key=null;if(!e||!fresh||!e.isConnected)return false;const r=e.getBoundingClientRect();if(!this.ok(r))return false;
  const d=e.dataset;this.key=d.k?`#main [data-k="${CSS.escape(d.k)}"]`:d.a?`[data-a="${d.a}"]`:null;const t=b.getBoundingClientRect(),k=this.skin(e),ph=innerWidth<=700,end=ph?'22px 22px 0 0':'22px',s=this.coque(r,k.bg,k.r),c=this.clone(e,r);s.append(c);b.before(s);b.classList.add('nue');e.style.opacity=0;
  move(c,[{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(7px)'}],{duration:170,fill:'forwards'});this.go(s,r,t,{duration:620,ra:k.r,rb:end,ba:k.bg,bb:'var(--verre)'});
  move(b,[{clipPath:`inset(${r.top-t.top}px ${t.right-r.right}px ${t.bottom-r.bottom}px ${r.left-t.left}px round ${k.r})`},{clipPath:`inset(0px 0px 0px 0px round ${end})`}],{duration:620,easing:SOFT,fill:'backwards'});move(b,[{opacity:0,filter:'blur(10px)'},{opacity:1,filter:'blur(0)'}],{duration:260,delay:70,fill:'backwards'});
  $$('.fld>*,.act,.wl>*',b).slice(0,16).forEach((q,n)=>move(q,[{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:340,delay:130+n*14,fill:'backwards'}));
  setTimeout(()=>{if(b.isConnected){b.classList.remove('nue')}s.remove();if(e.isConnected)e.style.opacity=''},660);return true},
 close(b,done){render();const e=this.find(),r=e?.getBoundingClientRect();if(!this.ok(r))return false;const t=b.getBoundingClientRect(),k=this.skin(e),s=this.coque(t,'var(--verre)','22px');document.body.append(s);s.classList.add('libre');b.style.visibility='hidden';const g=b.cloneNode(true);g.className+=' clone nue';g.style.cssText=`position:absolute;left:0;top:0;width:${t.width}px;height:${t.height}px;max-height:none`;s.append(g);
  move(g,[{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(8px)'}],{duration:130,fill:'forwards'});this.go(s,t,r,{duration:480,ra:'22px',rb:k.r,ba:'var(--verre)',bb:k.bg,lag:0});move(e,[{opacity:0},{opacity:0,offset:.42},{opacity:1}],{duration:400,easing:'linear'});
  move(s,[{opacity:1},{opacity:1,offset:.55},{opacity:0}],{duration:430,fill:'forwards',easing:'linear'}).finished.then(()=>s.remove(),()=>s.remove());done();return true}};

/* Les feuilles naissent de ce qu'on a touché. Sur l'iPhone, on les referme aussi en les tirant vers le bas. */
const Sheet={in(b,ask){const ph=innerWidth<=700;move($('#sheet'),[{backgroundColor:'rgba(0,0,0,0)'},{}],280);if(calm()||!Morph.open(b))move(b,ph?[{transform:'translateY(100%)'},{transform:'none'}]:[{opacity:0,filter:'blur(8px)',transform:'scale(.9)'},{opacity:1,filter:'blur(0)',offset:.4},{transform:'none'}],{duration:ph?460:520,easing:SOFT});
  if(ph){let y0=null,d=0;b.addEventListener('touchstart',e=>{y0=b.scrollTop<=0&&!e.target.closest('input,textarea,select,.ls')?e.touches[0].clientY:null;d=0},{passive:true});
   b.addEventListener('touchmove',e=>{if(y0===null)return;d=e.touches[0].clientY-y0;if(d>0){e.preventDefault();b.style.transform=`translateY(${d}px) scale(${1-d/4000})`}else b.style.transform=''},{passive:false});
   b.addEventListener('touchend',()=>{if(y0===null)return;if(d>90)shut(d);else{move(b,[{transform:`translateY(${Math.max(0,d)}px)`},{transform:'none'}],{duration:460,easing:SPRING});b.style.transform=''}y0=null})}},
 out(from=0){const s=$('#sheet'),b=$('.box',s);if(!b||calm()){s.hidden=true;s.innerHTML='';render();return}const end=()=>{s.hidden=true;s.innerHTML='';s.getAnimations().forEach(x=>x.cancel());s.style.pointerEvents=''};if(Morph.close(b,end))return;
  s.style.pointerEvents='none';const ph=innerWidth<=700;move(s,[{},{backgroundColor:'rgba(0,0,0,0)'}],{duration:200,fill:'forwards'});
  move(b,ph?[{transform:`translateY(${from}px)`},{transform:'translateY(100%)'}]:[{opacity:1},{opacity:0,filter:'blur(8px)',transform:'scale(.9)'}],{duration:ph?240:190,fill:'forwards'}).finished.then(()=>{if(b.isConnected)end()},()=>{s.style.pointerEvents=''})}};

/* Les chiffres qui changent roulent, les autres ne bougent pas. */
function roll(e,t){t=String(t);if(e.dataset.t===t)return;const old=e.dataset.t??'';e.dataset.t=t;e.setAttribute('aria-label',t);if(old.length!==t.length||calm()){e.innerHTML=[...t].map(c=>`<span>${h(c)}</span>`).join('');return}
 [...t].forEach((c,k)=>{if(c===old[k])return;const s=e.children[k];s.textContent=c;move(s,[{transform:'translateY(38%)',opacity:0,filter:'blur(3px)'},{transform:'none',opacity:1,filter:'blur(0)'}],{duration:360,easing:SOFT})})}
/* Le titre se pose mot à mot, une fois à l'ouverture. */
const words=e=>e&&!calm()&&$$('.w',e).forEach((w,k)=>move(w,[{opacity:0,filter:'blur(10px)',transform:'translateY(14px) scale(.96)'},{opacity:1,filter:'blur(0)',transform:'none'}],{duration:620,delay:70*k,fill:'backwards',easing:SOFT}));
/* La lumière de l'heure, en fond. */
function halo(){const m=new Date().getHours(),c=m<11?['#ffc27a','#ff9fb8','#ffe08a']:m<17?['#8ecbff','#b9a8ff','#9fe8d2']:m<21?['#b79bff','#ff9ec7','#8fb4ff']:['#7c86ff','#b58cff','#5f9dff'],s=document.documentElement.style;c.forEach((x,k)=>s.setProperty('--h'+(k+1),x));document.body.dataset.v=route.v}
