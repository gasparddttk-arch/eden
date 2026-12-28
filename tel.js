'use strict';
/* Eden — le téléphone pendant les révisions. Raccourcis dit « ouvert » ou « fermé », et le temps passé dessus ne compte pas. */
const Tel={
 get e(){return Store.get('tel')?.e||[]},
 /* Une ouverture sans fermeture ne vaut pas plus de trois heures : le signal s'est perdu. */
 ouvert(){const z=this.e[this.e.length-1];return z&&!z.f&&Date.now()-z.o<108e5?z:null},
 /* Ce que le téléphone a pris dans ces moments-là. */
 somme(L){const r={ms:0,n:0},vus=new Set;for(const[a,b]of L)for(const x of this.e){const f=x.f||(x.o>=a||Date.now()-x.o<108e5?b:x.o),ms=Math.min(b,f)-Math.max(a,x.o);if(ms>0){r.ms+=ms;vus.add(x.o)}}r.n=vus.size;return r},
 note(t){return t.n?{tel:Math.round(t.ms/6e4),telN:t.n}:{}},
 temps(ms){return ms<6e4?'moins d\'une minute':duree(Math.round(ms/6e4))},
 phrase(t){return`Ton téléphone t'a pris ${this.temps(t.ms)}${t.n>1?`, en ${t.n} fois`:''}.`},
 /* iOS oublie parfois de dire « fermé », surtout quand l'écran se verrouille : on peut le dire à sa place. */
 reprendre(quand){const e=this.e.map(x=>({...x})),z=e[e.length-1];this.f=[];if(z&&!z.f){z.f=Math.max(z.o,quand||Date.now());delete z.r;Store.set('tel',{e})}this.suivre()},
 /* Taper au clavier du Mac pendant dix secondes prouve que le téléphone est posé. */
 frappe(s){if(!this.ouvert())return;const n=Date.now();if(s<2.5)(this.f??=[]).push(n);this.f=(this.f||[]).filter(x=>n-x<2e4);if(this.f.length>4)this.reprendre(this.f[0])},
 /* Séance ou minuteur : l'un et l'autre s'arrêtent sur le Mac dès que le signal arrive. */
 suivre(){const z=MAC&&this.ouvert(),T=Timer,vue=()=>['reviser','focus'].includes(route.v)?later():T.paint();
  if(z&&T.run&&!T.pause){T.left=Math.min(T.total,Math.max(0,Math.round((T.end-Math.max(z.o,T.bouts?.at(-1)?.[0]||0))/1000)));T.run=false;T.tel=z.o;T.save();vue()}
  else if(!z&&T.tel){const x=this.e.find(x=>x.o===T.tel);T.tel=0;if(!T.run){T.end=Math.min(Date.now(),x?.f||Date.now())+T.left*1000;T.run=true;T.tick()}T.save();vue()}
  const S_=S&&S.debut&&!['avant','fin'].includes(S.etape);
  if(z&&(T.tel||S_)){if(Date.now()-(this.vu||0)>1900){this.vu=Date.now();native({type:'activite'})}
   if(this.dit!==z.o&&Date.now()-z.o>3e4&&!document.hasFocus()){this.dit=z.o;native({type:'notify',title:'Séance en pause',text:'Tu es sur ton téléphone. Elle reprend quand tu le poses.'})}}
  this.eclipse(z&&S_?z:null)},
 /* Pendant une séance, le téléphone passe devant le soleil. */
 eclipse(z){const n=$('.scene.pf');if(!n)return;const on=n.classList.contains('tel');if(z&&!on){n.classList.add('tel');const p=document.createElement('div');p.className='pose';p.setAttribute('role','status');p.innerHTML=`<h2>Tu es sur ton téléphone</h2><p></p><button class="btn go" data-t="reprendre">Je l'ai posé, je reprends</button>`;n.append(p);move(p,[{opacity:0,transform:'translate(-50%,18px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:520,easing:SOFT})}
  else if(!z&&on){n.classList.remove('tel');const p=$('.pose',n);p&&(calm()?p.remove():move(p,[{opacity:1},{opacity:0}],{duration:260,fill:'forwards'}).finished.then(()=>p.remove(),()=>p.remove()))}
  if(z){const t=$('.pose p',n),m=Math.floor((Date.now()-Math.max(z.o,S.debut))/6e4),x=m<1?'Ta séance t\'attend.':`Ta séance t'attend depuis ${duree(m)}.`;if(t&&t.dataset.x!==x){t.dataset.x=x;t.innerHTML=`<span>${x}</span><span>Ce temps ne compte pas.</span>`}}}};

/* --- Réglage : deux liens à donner à Raccourcis, depuis l'iPhone. Ils restent sur cet appareil. --- */
let TELS=null;const lireTel=async()=>{try{const r=await fn('/telephone'),l=r.actif&&await Store.meta('telLiens');TELS={...r,...(l||{})};if(route.v==='reglages')later()}catch(e){}};
const telBlock=()=>{if(!Store.online||!TELS)return'';const a=TELS.actif,v=TELS.vu&&new Date(TELS.vu);return`<section class="block"><h2>Téléphone pendant les révisions</h2><p class="sub">Tu ouvres une app qui te distrait, ta séance sur le Mac se met en pause et ce temps est retiré. Eden sait seulement « ouvert » ou « fermé », jamais quelle app.</p><div class="act">${a?`<span class="sub">${v?`Dernier signal ${relDay(iso(v))} à ${v.toTimeString().slice(0,5).replace(':',' h ')}`:'Aucun signal reçu pour l\'instant'}</span><span class="sp"></span><button class="btn bad" data-t="couper">Couper</button>${MAC?'':`<button class="btn" data-t="${TELS.ouvert?'pas':'preparer'}">${TELS.ouvert?'Revoir les étapes':'Refaire le réglage'}</button>`}`:MAC?'<span class="sub">Ça se règle dans Eden sur ton iPhone, au même endroit.</span>':'<button class="btn go" data-t="preparer">Préparer mon iPhone</button>'}</div></section>`};
const T_={reprendre(){Tel.reprendre()},
 async preparer(){try{const r=await fn('/telephone',{creer:1});await Store.meta('telLiens',r);TELS={actif:true,vu:null,...r};render();T_.pas()}catch(e){toast('Les liens n\'ont pas pu être créés, réessaie')}},
 pas(){sheet={kind:'vue'};const L=(u,t)=>`<button class="btn go" data-t="copier" data-u="${h(u)}">${t}</button>`;
  open(`<h2>Deux automatisations à créer</h2><p class="sub">Compte cinq minutes, dans l'app Raccourcis.</p>
  <h3 class="tel-h">Quand tu ouvres</h3>${L(TELS.ouvert,'Copier le premier lien')}<ol class="pas"><li>Dans Raccourcis, touche <b>+</b>. Si on te propose de décrire le raccourci, touche <b>Modifier</b>.</li><li>Touche <b>Automatisation</b>, puis <b>App</b>. Coche les apps qui te distraient et <b>Est ouverte</b>.</li><li>Ajoute l'action <b>Obtenir le contenu de l'URL</b>, et colle le lien dedans.</li><li>Désactive la confirmation avant exécution.</li><li>Lance-la une fois avec ▶. Si l'iPhone demande l'autorisation, choisis <b>Toujours autoriser</b>.</li></ol>
  <h3 class="tel-h">Quand tu fermes</h3>${L(TELS.ferme,'Copier le second lien')}<p class="sub tel-p">Refais pareil avec les mêmes apps, <b>Est fermée</b> à la place, et ce lien.</p>
  <h3 class="tel-h">Pour vérifier</h3><p class="sub tel-p">Ouvre une de ces apps, puis reviens dans les réglages d'Eden : l'heure du dernier signal s'affiche.</p>
  <div class="act"><a class="btn" href="shortcuts://">Ouvrir Raccourcis</a><span class="sp"></span><button class="btn" data-a="close">Terminé</button></div>`)},
 async copier(d,t){const n=t.textContent;await copyText(d.u);t.textContent='Copié';setTimeout(()=>t.textContent=n,1600)},
 couper(){fn('/telephone',{couper:1}).then(async()=>{await Store.meta('telLiens',null);TELS={actif:false};Tel.reprendre();render();toast('Lien coupé. Supprime aussi les deux automatisations dans Raccourcis.')},()=>toast('Ça n\'a pas abouti, réessaie'))}};
document.addEventListener('click',e=>{const t=e.target.closest('[data-t]');if(t&&T_[t.dataset.t]){e.stopPropagation();T_[t.dataset.t](t.dataset,t)}});
setInterval(()=>Tel.suivre(),1000);
/* Pendant qu'on travaille sur le Mac, le signal doit arriver vite. */
setInterval(()=>{if(MAC&&Store.get('tel')&&(Timer.run||Timer.tel||S?.debut))Store.sync()},4000);

/* --- Ce que macOS laisse faire à Eden --- */
let ACCES=null;
const DROITS={whatsapp:['WhatsApp','Lire tes messages pour le récap'],accessibilite:['Contrôle des apps','Cliquer et taper à ta place'],ecran:['Écran','Voir ce que tu regardes'],micro:['Micro','T\'écouter'],voix:['Reconnaissance vocale','Comprendre ce que tu dis'],notifs:['Notifications','Te prévenir sans parler'],rappels:['Rappels','Recevoir tes ordres depuis l\'iPhone']};
const coupes=()=>(ACCES||[]).filter(x=>!x.ok&&DROITS[x.k]&&!(x.k==='whatsapp'&&!mPrefs().wa));
const accesBlock=()=>{if(!MAC||!ACCES)return'';const L=coupes();return`<section class="block" id="acces"><h2>Accès donnés par macOS</h2>${L.length?L.map(x=>`<div class="doc"><div class="b"><b>${DROITS[x.k][0]}</b><small>${DROITS[x.k][1]}</small></div><button class="btn go" data-t="acces" data-k="${x.k}">Rendre l'accès</button></div>`).join(''):'<p class="sub">Eden a tous ses accès. Elle revérifie à chaque lancement, et te prévient si macOS en coupe un.</p>'}</section>`};
/* Sur l'accueil, seulement quand quelque chose est coupé. Les notifications ont déjà leur solution de secours. */
const accesNote=()=>{const L=coupes().filter(x=>x.k!=='notifs');if(!MAC||!L.length)return'';const un=L.length===1;return`<div class="accord note"><div><h2>${un?L[0].k==='whatsapp'?'macOS empêche Eden de lire WhatsApp':`macOS a coupé un accès : ${DROITS[L[0].k][0].toLowerCase()}`:`macOS a coupé ${L.length} accès d'Eden`}</h2><p>${un&&L[0].k==='whatsapp'?'Ton récap ne voit plus tes messages.':'Une partie de ses fonctions ne marche plus.'}</p></div>${un?`<button class="btn" data-t="acces" data-k="${L[0].k}">Rendre l'accès</button>`:'<button class="btn" data-go="reglages">Voir</button>'}</div>`};
T_.acces=d=>native({type:'acces',k:d.k});
addEventListener('focus',()=>{if(MAC&&coupes().length)native({type:'acces'})});

/* --- Moins de trois semaines avant les partiels et aucun programme : l'accueil le dit, une fois par jour --- */
const partielNote=()=>{if(prog().on||Store.get('reglages')?.progTard===today())return'';const e=examPlan().ex[0];if(!e)return'';const j=Math.round((dateOf(e.at)-dateOf(today()))/864e5);if(j>21||!choixInitial().size)return'';return`<div class="accord note bleu"><div><h2>${j===1?'Tes partiels commencent demain':`Tes partiels commencent dans ${j} jours`}</h2><p>Aucune séance n'est placée. Eden découpe tes cours et les cale autour de ce que tu as déjà. Tu ajustes avant de valider.</p></div><div class="half"><button class="btn" data-t="tard">Pas aujourd'hui</button><button class="btn go" data-p="prog">Préparer mon programme</button></div></div>`};
T_.tard=()=>{setPref({progTard:today()});later()};

/* --- Vitesse et gestes retenus (Mac) --- */
let RETENUS=null;
const secs=ms=>ms<1000?'moins d\'une seconde':`${(ms/1000).toFixed(ms<1e4?1:0).replace('.',',')} s`;
const gestesBlock=()=>{if(!MAC)return'';const g=RETENUS;if(!g)return'';const a=g.avant,b=g.apres;return`<section class="block"><h2>Gestes et vitesse</h2><p class="sub">${b?.n?`Un ordre à l'écran prend ${secs(b.ms)} en général${b.n<8?`, sur ${b.n} seulement pour l'instant`:''}.${a?.n?` Avant la 5.6 : ${secs(a.ms)}.`:''}`:a?.n?`Avant la 5.6, un ordre à l'écran prenait ${secs(a.ms)} en général. La nouvelle mesure arrive avec tes prochains ordres.`:'Eden mesure ses ordres à l\'écran à partir de maintenant.'}</p>${g.l.length?`<p class="sub" style="margin-top:12px">Elle sait refaire ces ordres sans réfléchir :</p>${g.l.map(x=>`<div class="doc"><div class="b"><b>${h(x.o)}</b><small>${x.n} étape${x.n>1?'s':''}${x.u?`, refait ${x.u} fois, ${secs(x.ms)}`:', pas encore refait'}</small></div><button class="btn" data-t="oublier" data-k="${h(x.k)}">Oublier</button></div>`).join('')}`:'<p class="sub">Elle retient seule un ordre réussi du premier coup, sauf s\'il envoie, supprime ou dépend du jour.</p>'}</section>`};
T_.oublier=d=>native({type:'gestes',oublie:d.k});

/* --- Mains libres (Mac) --- */
let LIBRE=null;
const libreBlock=()=>{if(!MAC||!LIBRE)return'';const o=LIBRE.on;return`<section class="block" id="libre"><h2>Mains libres</h2><p class="sub">${o?'Eden t\'écoute en continu et te dit à voix haute ce qu\'elle fait.':'Eden t\'écoute sans que tu tiennes la touche, et te dit à voix haute ce qu\'elle fait.'} Appuie sur ${h(LIBRE.touches)} ensemble, puis relâche : les mêmes touches l'allument et le coupent.</p><p class="sub" style="margin-top:8px">Quand un film, de la musique ou un appel joue sur ton Mac, commence par «\u00a0Eden\u00a0». Le micro se coupe seul si l'écran se verrouille, ou après trente minutes sans un mot.</p><div class="act"><button class="btn ${o?'':'go'}" data-t="libre">${o?'Couper':'Allumer'}</button></div></section>`};
T_.libre=()=>native({type:'libre',on:!LIBRE?.on});

/* --- La voix d'Eden, fabriquée sur le Mac --- */
let VOIX=null;
const attend=s=>`${Math.max(.1,s).toFixed(1).replace('.',',')} s`;
const voixBlock=()=>{if(!MAC||!VOIX)return'';const v=VOIX,b=(f,t,c='')=>`<button class="btn ${c}" data-t="voix" data-f="${f}">${t}</button>`;let d,a='';
 if(v.etat==='encours'){d=`<div class="vx" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v.part||0}"><i style="transform:scaleX(${(v.part||0)/100})"></i></div><p class="sub vxt">${h(v.texte||'Préparation')}, ${v.part||0} %</p>`;a=b('arreter','Arrêter')}
 else if(v.etat==='prete'){d=`<p class="sub">${v.mienne?`${v.eco?'Ton Mac économise sa batterie : elle met environ deux fois plus de temps à commencer. ':v.premier?`Elle commence à parler au bout de ${attend(v.premier)} en général. `:''}Tout se passe sur ton Mac, rien de ce qu'elle dit ne part sur Internet.`:v.rapide?'Eden utilise la voix du Mac pour l\'instant.':'Ton Mac est un peu lent pour cette voix. Eden garde celle du Mac, mais tu peux quand même essayer.'}</p>`;if(v.mienne)d+=`<div class="seg vxs" role="radiogroup" aria-label="Façon de parler">${[['vive','Vive'],['posee','Posée']].map(([k,n])=>`<button role="radio" aria-checked="${v.ton===k}" class="${v.ton===k?'on':''}" data-t="voix" data-f="${k}">${n}</button>`).join('')}</div>`;a=b('ecouter','Écouter','go')+(v.mienne?b('mac','Prendre la voix du Mac'):b('mienne','Prendre sa voix'))+b('retirer','Désinstaller')}
 else{d=`<p class="sub">Une voix bien plus naturelle que celle du Mac. Elle se fabrique ici, rien de ce qu'elle dit ne part sur Internet. Il faut 2,2 Go à télécharger, une seule fois.</p>${v.erreur?`<p class="sub vxe">${h(v.erreur)}</p>`:''}`;a=b('installer',v.erreur?'Réessayer':'Installer','go')}
 return`<section class="block" id="voix"><h2>Voix d'Eden</h2>${d}<div class="act">${a}</div></section>`};
/* Pendant l'installation, seule la barre bouge : la page ne se redessine pas chaque seconde. */
const voixRecu=a=>{const avant=VOIX;VOIX=a;const i=$('#voix .vx i');if(i&&a.etat==='encours'&&avant?.etat==='encours'){i.style.transform=`scaleX(${(a.part||0)/100})`;i.parentNode.setAttribute('aria-valuenow',a.part||0);$('#voix .vxt').textContent=`${a.texte||'Préparation'}, ${a.part||0} %`}else if(route.v==='reglages'||route.v==='jour')later();return'OK'};
T_.voix=(d,t)=>{if(d.f==='retirer'&&!t.dataset.sur){t.dataset.sur=1;t.textContent='Sûr ? Elle reprend la voix du Mac';setTimeout(()=>{if(t.isConnected){delete t.dataset.sur;t.textContent='Désinstaller'}},4000);return}native({type:'voix',fait:d.f})};
/* Sur l'accueil, une seule fois. */
const voixNote=()=>!MAC||VOIX?.etat!=='absente'||VOIX.erreur||Store.get('reglages')?.voixVue?'':`<div class="accord note bleu"><div><h2>Eden a une nouvelle voix</h2><p>Celle que tu as choisie, en mieux articulée. Elle s'installe sur ton Mac : 2,2 Go, une seule fois.</p></div><div class="half"><button class="btn" data-t="voixtard">Plus tard</button><button class="btn go" data-t="voixgo">Installer</button></div></div>`;
T_.voixtard=()=>{setPref({voixVue:1});later()};
T_.voixgo=()=>{setPref({voixVue:1});native({type:'voix',fait:'installer'});go('reglages');setTimeout(()=>$('#voix')?.scrollIntoView({block:'center'}),700)};
