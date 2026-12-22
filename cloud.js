// Cloud copy in Supabase. The phone is always saved first; this mirrors it, one row per day plus tasks, habits and look.
// Newest edit wins, row by row. Nothing is ever pushed before the first pull has finished, so a fresh install can't wipe the copy.
const Cloud=(()=>{
const J=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}},S=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}};
const cfg=()=>{const c=window.TRACKER_CLOUD||{};return c.url&&c.key?c:J('cloud-cfg')||{}};
let ses=J('cloud-session'),st=J('cloud-state')||{t:{},hash:{},pulled:false,last:0},busy=false,again=false,fails=0,rt,note='',hooks={};
const base=()=>cfg().url.trim().replace(/\/+$/,'').replace(/\/rest\/v1$/,''),head=t=>({apikey:cfg().key.trim(),'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})});
const keep=()=>S('cloud-state',st),tell=n=>{note=n;hooks.changed&&hooks.changed()};
const auth=async(grant,body)=>{const r=await fetch(`${base()}/auth/v1/token?grant_type=${grant}`,{method:'POST',headers:head(),body:JSON.stringify(body)}),d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.msg||d.error_description||d.message||'Sign-in failed'),{status:r.status});
 ses={access:d.access_token,refresh:d.refresh_token,exp:Date.now()+(d.expires_in-60)*1000,id:d.user.id,email:d.user.email};S('cloud-session',ses)};
const token=async()=>{if(Date.now()>ses.exp){try{await auth('refresh_token',{refresh_token:ses.refresh})}catch(e){if(e.status>=400&&e.status<500){ses=null;S('cloud-session',null);throw Object.assign(new Error('Signed out. Sign in again to keep backing up.'),{out:1})}throw e}}return ses.access};
const call=async(q,o={})=>{const r=await fetch(`${base()}/rest/v1/tracker${q}`,{...o,headers:{...head(await token()),...o.headers}});if(!r.ok){const d=await r.json().catch(()=>({}));throw Object.assign(new Error(r.status===404||d.code==='42P01'||d.code==='PGRST205'?'The tracker table isn’t set up in Supabase yet.':d.message||'Supabase error '+r.status),{status:r.status})}const body=await r.text();return body?JSON.parse(body):null};
const hash=v=>{const s=JSON.stringify(v);let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h+':'+s.length};
// remember when each row last changed on this phone
const stamp=()=>{const now=Date.now();for(const[k,v]of Object.entries(hooks.rows())){const h=hash(v);if(st.hash[k]!==h){st.hash[k]=h;st.t[k]=now;(st.dirty??={})[k]=1}}keep()};
const sync=async()=>{if(!ses||!cfg().url)return;if(busy){again=true;return}busy=true;try{
  stamp();const got=[];for(let from=0;;from+=500){const part=await call(`?select=key,data,t&order=key&limit=500&offset=${from}`);got.push(...part);if(part.length<500)break}
  const take={},mix=[];for(const r of got)if(!st.pulled&&!hooks.empty(r.key)&&hooks.merge){const m=hooks.merge(r.key,r.data);if(m!==undefined){take[r.key]=m;mix.push(r.key)}}else if(r.t>(st.t[r.key]||0)||!st.pulled&&hooks.empty(r.key)){take[r.key]=r.data;st.t[r.key]=r.t;if(st.dirty)delete st.dirty[r.key]}
  if(Object.keys(take).length){hooks.take(take);const now=hooks.rows();for(const k in take)if(k in now)st.hash[k]=hash(now[k])}
  for(const k of mix){st.t[k]=Date.now();(st.dirty??={})[k]=1}st.pulled=true;const rows=hooks.rows(),ks=Object.keys(st.dirty||{}).filter(k=>k in rows),sent=ks.map(k=>({user_id:ses.id,key:k,data:rows[k],t:st.t[k]}));
  if(sent.length){await call('?on_conflict=user_id,key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(sent)});for(const r of sent)if(st.t[r.key]===r.t)delete st.dirty[r.key]}
  st.last=Date.now();keep();fails=0;clearTimeout(rt);tell('')}catch(e){const net=e instanceof TypeError&&!e.status;tell(e.out||e.status?e.message:!navigator.onLine||net?'Offline. Your phone has everything and will back up when you’re online.':'Backup hit a snag: '+e.message);if(!e.out){clearTimeout(rt);rt=setTimeout(sync,Math.min(120000,4000*2**fails++))}}finally{busy=false;if(again){again=false;setTimeout(sync,50)}}};
let id;const soon=()=>{stamp();clearTimeout(id);if(ses)id=setTimeout(sync,1500)};
return{init(h){hooks=h;if(ses)sync();addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(ses){if(document.hidden){stamp()}else sync()}})},soon,sync,
 get ready(){return!!(cfg().url&&cfg().key)},get user(){return ses&&ses.email},get status(){return note||(st.last?'Backed up '+(Date.now()-st.last<90000?'just now':new Date(st.last).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})):'Backing up…')},
 setup(url,key){if(!/^https:\/\/[a-z0-9.-]+/i.test(url.trim())||!key.trim())throw new Error('That needs the project URL and the publishable key.');if(/^sb_secret_/.test(key.trim()))throw new Error('That’s the secret key. Use the publishable one.');S('cloud-cfg',{url:url.trim(),key:key.trim()})},
 async signIn(email,password){await auth('password',{email,password});if(st.id&&st.id!==ses.id)st={t:{},hash:{},pulled:false,last:0};st.id=ses.id;keep();await sync()},
 signOut(){ses=null;S('cloud-session',null)}}})();
