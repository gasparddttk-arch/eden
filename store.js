'use strict';
/* Eden — données : sur l'appareil d'abord, puis synchronisées avec ton compte privé. */
const uid=()=>{const a=crypto.getRandomValues(new Uint8Array(9));return[...a].map(b=>b.toString(36).padStart(2,'0')).join('').slice(0,16)};
const Store={
 items:new Map(),db:null,listeners:[],session:null,state:'local',cursor:'',busy:false,again:false,
 async open(){
  this.db=await new Promise((ok,no)=>{const r=indexedDB.open('eden',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('items',{keyPath:'id'});d.createObjectStore('meta');d.createObjectStore('blobs')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  for(const x of await this.tx('items','readonly',s=>s.getAll()))this.items.set(x.id,x);
  this.session=await this.meta('session')||null;this.own=await this.meta('cfg')||null;/* Au lancement, tout est relu une fois : rien ne peut être manqué. */this.cursor='';
  navigator.storage?.persist?.().catch(()=>{})},
 tx(n,mode,f){return new Promise((ok,no)=>{const t=this.db.transaction(n,mode),r=f(t.objectStore(n));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})},
 meta(k,v){return v===undefined?this.tx('meta','readonly',s=>s.get(k)):this.tx('meta','readwrite',s=>v===null?s.delete(k):s.put(v,k))},
 blob(k,v){return v===undefined?this.tx('blobs','readonly',s=>s.get(k)):this.tx('blobs','readwrite',s=>v===null?s.delete(k):s.put(v,k))},
 all(kind){const o=[];for(const x of this.items.values())if(x.kind===kind&&!x.deleted)o.push({id:x.id,...x.data});return o},
 get(id){const x=this.items.get(id);return x&&!x.deleted?{id:x.id,...x.data}:null},
 kind(id){return this.items.get(id)?.kind},
 /* La base refuse le caractère nul et les demi-émojis : on les retire avant tout. */
 clean(v){if(typeof v==='string')return v.replace(/\u0000/g,'').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(^|[^\ud800-\udbff])[\udc00-\udfff]/g,'$1');if(Array.isArray(v))return v.map(x=>this.clean(x));if(v&&typeof v==='object'){const o={};for(const k in v)o[k]=this.clean(v[k]);return o}return v},
 put(kind,data,id=uid()){const{id:_,...d0}=data,d=this.clean(d0),old=this.items.get(id);
  const x={id,kind,data:d,u:Math.max(Date.now(),(old?.u||0)+1),deleted:false,dirty:1};this.items.set(id,x);this.write(x);return id},
 set(id,patch){const x=this.items.get(id);if(!x)return false;const{id:_,...p}=patch;this.put(x.kind,{...x.data,...p},id);return true},
 del(id,back=false){const x=this.items.get(id);if(!x)return false;const n={...x,deleted:!back,u:Math.max(Date.now(),x.u+1),dirty:1};this.items.set(id,n);this.write(n);return true},
 write(x){this.tx('items','readwrite',s=>s.put(x)).catch(()=>this.emit('full'));this.emit('change',x);clearTimeout(this.t);this.t=setTimeout(()=>this.sync(),700)},
 rev:0,on(f){this.listeners.push(f)},emit(e,x){if(e!=='state')this.rev++;for(const f of this.listeners)f(e,x)},
 setState(s){if(this.state!==s){this.state=s;this.emit('state')}},

 /* --- Compte et synchronisation --- */
 get cfg(){return window.EDEN_CONFIG?.url?window.EDEN_CONFIG:this.own||{}},
 async activate(code){try{const j=JSON.parse(atob(code));if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(j.url)||!j.key||/secret|service_role/.test(j.key))return false;this.own={url:j.url,key:String(j.key)};await this.meta('cfg',this.own);return true}catch(e){return false}},get online(){return!!(this.cfg.url&&this.session)},
 async auth(path,body){const r=await fetch(`${this.cfg.url}/auth/v1/${path}`,{method:'POST',headers:{apikey:this.cfg.key,'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.msg||j.error_description||j.message||'Connexion refusée'),{status:r.status,code:j.error_code});return j},
 async keep(j){this.session={access:j.access_token,refresh:j.refresh_token,until:Date.now()+(j.expires_in||3600)*1000-60000,user:j.user.id,email:j.user.email};await this.meta('session',this.session)},
 async signIn(email,password,create){const j=await this.auth(create?'signup':'token?grant_type=password',{email,password});
  if(!j.access_token)return'confirm';
  const was=await this.meta('owner');if(was&&was!==j.user.id)throw new Error('Cet appareil contient déjà les données d\'un autre compte.');
  await this.meta('owner',j.user.id);await this.keep(j);this.cursor='';this.sync();return'ok'},
 async signOut(){this.session=null;await this.meta('session',null);this.setState('local')},
 async token(){if(Date.now()<this.session.until)return this.session.access;
  try{await this.keep(await this.auth('token?grant_type=refresh_token',{refresh_token:this.session.refresh}))}catch(e){if(e.status>=400&&e.status<500&&e.status!==429){await this.signOut();this.setState('reconnect')}throw e}return this.session.access},
 async api(path,o={}){const t=await this.token(),r=await fetch(this.cfg.url+path,{...o,headers:{apikey:this.cfg.key,Authorization:'Bearer '+t,...o.headers}});if(!r.ok)throw Object.assign(new Error(`${r.status} ${(await r.text()).slice(0,200)}`),{status:r.status});return r},
 async sync(){if(!this.online)return;if(this.busy){this.again=true;return}this.busy=true;
  try{let n=0;
   this.skip??=new Set;
   /* Un élément refusé ne bloque plus les autres : le lot est coupé en deux jusqu'à le trouver. */
   const send=async l=>{try{await this.api('/rest/v1/items?on_conflict=user_id,id',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(l.map(x=>({id:x.id,user_id:this.session.user,kind:x.kind,data:this.clean(x.data),updated_ms:Math.round(x.u)||1,deleted:!!x.deleted})))});return l}catch(e){if(e.status!==400&&e.status!==413)throw e;if(l.length===1){this.skip.add(l[0].id);this.last=`${l[0].id} refusé : ${e.message}`;return[]}const m=l.length>>1;return[...await send(l.slice(0,m)),...await send(l.slice(m))]}};
   for(;;){const d=[...this.items.values()].filter(x=>x.dirty&&!this.skip.has(x.id)).slice(0,60);if(!d.length)break;
    const ok=await send(d);
    for(const x of ok){const c=this.items.get(x.id);if(c.u===x.u){const y={...c,dirty:0};this.items.set(x.id,y);await this.tx('items','readwrite',s=>s.put(y))}}if(++n>50)break}
   let got=0;for(;;){const q=this.cursor?`&server_at=gte.${encodeURIComponent(this.cursor)}`:'';
    const rows=await(await this.api(`/rest/v1/items?select=id,kind,data,updated_ms,deleted,server_at&order=server_at.asc,id.asc&limit=500&offset=${got}${q}`)).json();const fresh=[];
    for(const r of rows){const c=this.items.get(r.id);if(!c||r.updated_ms>c.u){const x={id:r.id,kind:r.kind,data:r.data,u:r.updated_ms,deleted:r.deleted,dirty:0};this.items.set(r.id,x);fresh.push(x)}}
    if(fresh.length){await this.tx('items','readwrite',s=>{fresh.forEach(x=>s.put(x))});this.emit('remote',fresh)}
    got+=rows.length;if(rows.length<500){if(rows.length){this.cursor=rows[rows.length-1].server_at;await this.meta('cursor',this.cursor)}break}}
   await this.files();this.setState('ok')
  }catch(e){if(this.state!=='reconnect')this.setState(navigator.onLine===false?'offline':'error');this.last=e.message}
  finally{this.busy=false;if(this.again){this.again=false;this.sync()}}},
 /* Fichiers : envoyés une fois, rapatriés à l'ouverture. */
 async files(){for(const x of this.items.values()){const f=x.data.file;if(x.deleted||!f||f.up)continue;const b=await this.blob(f.key);if(!b)continue;
   try{await this.api(`/storage/v1/object/documents/${this.session.user}/${f.key}`,{method:'POST',headers:{'Content-Type':f.type||'application/octet-stream','x-upsert':'true'},body:b})}catch(e){this.last=`fichier ${f.name} : ${e.message}`;continue}
   const c=this.items.get(x.id);if(c.data.file?.key===f.key)this.put(c.kind,{...c.data,file:{...f,up:1}},c.id)}},
 async file(item){const f=item.file;if(!f)return null;let b=await this.blob(f.key);if(b)return b;if(!f.up||!this.online)return null;
  b=await(await this.api(`/storage/v1/object/authenticated/documents/${this.session.user}/${f.key}`)).blob();await this.blob(f.key,b);return b},
 /* `seed` : un fichier fourni au départ. Même clé et même date partout, pour ne jamais écraser une vraie modification. */
 async attach(kind,data,blob,name,id,seed=false){const key=(seed?'w-'+id:uid())+(/\.[a-z0-9]{1,5}$/i.exec(name)?.[0].toLowerCase()||'');await this.blob(key,blob);const d={...data,file:{key,name,type:blob.type,size:blob.size}};if(seed){const{id:_,...z}=d,x={id,kind,data:z,u:(this.items.get(id)?.u||0)+1,deleted:false,dirty:1};this.items.set(id,x);this.write(x);return id}return this.put(kind,d,id)},
 async loadFiles(F){for(const[id,f]of Object.entries(F)){const x=this.get(id);if(!x||x.file)continue;const r=atob(f.b64),y=new Uint8Array(r.length);for(let k=0;k<r.length;k++)y[k]=r.charCodeAt(k);const b=new Blob([y],{type:f.type});await this.attach(this.kind(id),x,b,f.name,id,true)}},
 dump(){return JSON.stringify({eden:1,at:new Date().toISOString(),items:[...this.items.values()].filter(x=>x.kind!=='texte').map(({dirty,...x})=>x)})},
 load(json,force=false){const j=typeof json==='string'?JSON.parse(json):json;let n=0;for(const x of j.items||[]){if(!x.id||!x.kind||typeof x.data!=='object')continue;const c=this.items.get(x.id);if(c&&!force&&c.u>=x.u)continue;const y={id:String(x.id),kind:String(x.kind),data:x.data,u:x.u||1,deleted:!!x.deleted,dirty:1};this.items.set(y.id,y);this.write(y);n++}return n}
};
