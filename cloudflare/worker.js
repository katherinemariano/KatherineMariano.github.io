const origin='https://katherinemariano.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const reply=(value,status=200)=>Response.json(value,{status,headers});
const encoder=new TextEncoder();
const bytes=s=>encoder.encode(s);
async function sessionKey(env){
  return crypto.subtle.importKey('raw',bytes(env.SESSION_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
async function issue(env){
  const payload=(Date.now()+3600000)+'.'+crypto.randomUUID();
  const signature=await crypto.subtle.sign('HMAC',await sessionKey(env),bytes(payload));
  return payload+'.'+btoa(String.fromCharCode(...new Uint8Array(signature)));
}
async function validSession(env,header){
  try{
    if(!header?.startsWith('Bearer ')||header.length>200)return false;
    const [expiry,nonce,sig,...extra]=header.slice(7).split('.');
    if(extra.length||!(Number(expiry)>Date.now()))return false;
    return await crypto.subtle.verify('HMAC',await sessionKey(env),Uint8Array.from(atob(sig),c=>c.charCodeAt(0)),bytes(expiry+'.'+nonce));
  }catch{return false;}
}
export default {
  async fetch(req,env){
    if(req.headers.get('Origin')!==origin)return reply({},403);
    if(req.method==='OPTIONS')return new Response(null,{headers});
    if(req.method!=='POST'||!req.headers.get('Content-Type')?.startsWith('application/json'))return reply({},405);
    if(!env.GITHUB_TOKEN||!env.EDITOR_PASSWORD||!env.SESSION_KEY)return reply({error:'Editor setup is pending.'},503);
    try{
      const loggedIn=await validSession(env,req.headers.get('Authorization'));
      if(!loggedIn){
        const {success}=await env.LOGIN_LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'});
        if(!success)return reply({error:'Too many attempts. Try again in a minute.'},429);
      }
      if(Number(req.headers.get('Content-Length'))>(loggedIn?8500000:4096))return reply({},413);
      const {action,username,password,entry,file,version}=await req.json();
      if(action==='login'&&!loggedIn){
        const digest=value=>crypto.subtle.digest('SHA-256',bytes(value));
        if(username?.trim().toLowerCase()!=='katherinemariano'||typeof password!=='string'||
           !crypto.subtle.timingSafeEqual(await digest(password),await digest(env.EDITOR_PASSWORD)))
          return reply({error:'Check your username and password.'},401);
        return await handle(env.GITHUB_TOKEN,action,await issue(env));
      }
      if(!loggedIn||!['publish','delete'].includes(action))return reply({error:'Sign in again. Copy any draft before leaving.'},401);
      return await handle(env.GITHUB_TOKEN,action,null,entry,file,version);
    }catch(e){if(e.status)return reply({error:'GitHub returned '+e.status+'. Check portfolio Contents permissions.'},502);return reply({error:'Unable to complete the update. Check the connection and try again.'},502);}
  }
};
function decodeIndex(file){
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))));
}
async function handle(token,action,access,entry,file,version){
  const repo='/repos/katherinemariano/KatherineMariano.github.io';
  async function api(path,body,method=body?'POST':'GET'){
    const response=await fetch('https://api.github.com'+repo+path,{
      method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','User-Agent':'KatherinePortfolio'},
      body:body?JSON.stringify(body):undefined,redirect:'manual'
    });
    if(!response.ok) throw Object.assign(new Error('GitHub'),{status:response.status});
    return response.json();
  }
  if(action==='login'){
    const current=await api('/contents/portfolio.json?ref=main');
    return reply({access,data:{...decodeIndex(current),version:current.sha}});
  }
  const head=await api('/git/ref/heads/main');
  const parent=head.object.sha;
  const base=await api('/git/commits/'+parent);
  const current=await api('/contents/portfolio.json?ref='+parent);
  const remote=decodeIndex(current);


  if(current.sha!==version)return reply({error:'The portfolio changed. Copy your draft and reload.'},409);
  const invalid=()=>reply({error:'Check the entry and attachment.'},400);
  if(!entry||!['writing','photography','resume'].includes(entry.kind))return invalid();
  const updated=structuredClone(remote),tree=[];
  if(action==='delete'){
    const pdf=entry.kind==='resume';
    const target=remote.entries.find(e=>e.id===entry.id&&e.kind===entry.kind);
    if(pdf?!remote.resume:!target)return invalid();
    const asset=pdf?remote.resume:target.photo;
    if(pdf)delete updated.resume;
    else updated.entries=remote.entries.filter(e=>e.id!==entry.id);
    if(asset&&/^assets\/media\/(photos|documents)\/[a-zA-Z0-9_-]+\.(jpg|webp|pdf)$/.test(asset)&&!updated.entries.some(e=>e.photo===asset)){
      tree.push({path:asset,mode:'100644',type:'blob',sha:null});
    }
  }else{
    const item={kind:entry.kind};
    const valid=(v,n)=>typeof v==='string'&&v.length<=n;
    if(item.kind!=='resume'){
      const {id,title,text,day,place,alt}=entry;
      if(!valid(id,64)||!/^[a-zA-Z0-9-]+$/.test(id)||!valid(title,150)||!title.trim()||!valid(text,150000)||!text.trim()||!valid(day,10)||!/^\d{4}-\d{2}-\d{2}$/.test(day))return invalid();
      const old=remote.entries.find(e=>e.id===id);
      if(old&&old.kind!==item.kind)return invalid();
      // Edits retain publication order. Older imports have only a date.
      item.publishedAt=old ? (old.publishedAt || old.day) : new Date().toISOString();
      Object.assign(item,{id,title,text,day});
      if(item.kind==='photography'){
        if(!valid(place,120)||!valid(alt,400)||!alt.trim()||(!file&&!old?.photo))return invalid();
        Object.assign(item,{place,alt,photo:old?.photo});
      }else if(file)return invalid();
    }else if(!file)return invalid();
    if(file){
      const pdf=item.kind==='resume';
      if(!valid(file,7000000))return invalid();
      const bytes=atob(file);
      if(bytes.length>5000000||!bytes.startsWith(pdf?'%PDF-':'\xff\xd8\xff'))return invalid();
      const content=file;
      const path='assets/media/'+(pdf?'documents/':'photos/')+crypto.randomUUID()+(pdf?'.pdf':'.jpg');
      const blob=await api('/git/blobs',{content,encoding:'base64'});
      tree.push({path,mode:'100644',type:'blob',sha:blob.sha});
      if(pdf) updated.resume=path;else item.photo=path;
    }
    if(item.kind!=='resume'){
      const position=updated.entries.findIndex(e=>e.id===item.id);
      if(position<0)updated.entries.unshift(item);
      else updated.entries[position]=item;
    }
  }
  const content=JSON.stringify(updated,null,2);
  if(new Blob([content]).size>950000) throw Error('Portfolio index needs to be split before adding more content.');
  tree.push({path:'portfolio.json',mode:'100644',type:'blob',content});
  const snapshot=await api('/git/trees',{base_tree:base.tree.sha,tree});
  const commit=await api('/git/commits',{message:action+' portfolio '+entry.kind,tree:snapshot.sha,parents:[parent]});
  await api('/git/refs/heads/main',{sha:commit.sha,force:false},'PATCH');
  return reply({data:{...updated,version:snapshot.tree.find(e=>e.path==='portfolio.json').sha}});
}
