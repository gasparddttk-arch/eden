'use strict';
/* --- Démarrage --- */
function pending(){if(!MAC)return;for(const o of Store.all('ordre'))if(o.etat==='attente'&&o.from==='iphone'&&Date.now()-o.at<864e5){Store.set(o.id,{etat:'cours'});native({type:'order',id:o.id,text:o.text,about:o.about||null,phone:true})}}
(async()=>{if(MAC)document.body.classList.add('mac');
 try{await Store.open()}catch(e){$('#main').innerHTML='<div class="page"><p class="empty">Eden ne peut pas enregistrer sur cet appareil. Ferme la navigation privée et réessaie.</p></div>';return}
 const[v,id]=location.hash.slice(1).split('/');if(!MAC&&V[v])route={v,id};
 await Timer.init();render();
 Store.on((e,x)=>{if(e==='remote'){pending();if(sheet?.kind==='ask')askList()}if(e==='change'&&x?.kind==='texte')return;if(e==='change'||e==='remote')paintWidget();if(e==='change'&&sheet?.kind==='ask'&&x?.kind==='ordre')askList();e==='state'&&route.v!=='reglages'?nav():later();if(MAC&&(e==='change'||e==='remote')){clearTimeout(Store.snap);Store.snap=setTimeout(()=>native({type:'snapshot',json:Store.dump()}),4000)}});
 /* Les blocs de départ, une seule fois : mêmes identifiants partout, donc jamais en double. */
 BLOCS.forEach(([k,title,min,hue,ask,as],n)=>{const id='bloc-'+k;if(!Store.items.has(id)){const x={id,kind:'bloc',data:{title,min,hue,ask:!!ask,as:as||'tache',order:n},u:1,deleted:false,dirty:1};Store.items.set(id,x);Store.write(x)}});
 setTimeout(()=>Index.run(),2500);setInterval(()=>Index.run(),45000);setInterval(bilanCall,60000);
 /* Le programme se recale une fois par jour, après la synchronisation du matin. */
 setTimeout(()=>refaire(),MAC?9000:12000);setInterval(()=>refaire(),60000);setTimeout(gdroitBack,1500);Rail.place(true);words($('.hello'));if(route.v==='semaine')scrollCal();
 const beat=()=>{if(MAC||document.visibilityState==='visible')Store.sync()};beat();setInterval(beat,MAC?12000:8000);addEventListener('online',beat);document.addEventListener('visibilitychange',beat);
 let d=today();setInterval(()=>{if(today()!==d){d=today();view.day=d}if(['jour','semaine'].includes(route.v)&&!sheet&&!Drag.s&&document.activeElement?.tagName!=='INPUT')render()},60000);
 if(MAC)native({type:'ready'});else if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{})})();
