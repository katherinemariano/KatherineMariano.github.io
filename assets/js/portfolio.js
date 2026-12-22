'use strict';
const $ = id => document.getElementById(id);
function add(parent,tag,text){
  const el=document.createElement(tag);
  if(text) el.textContent=text;
  parent.append(el);
  return el;
}
function render(parent,item,full){
  const box=add(parent,full?'div':'article');
  if(full) box.className='story';
  add(box,'small',[item.day,item.place].filter(Boolean).join(' · '));
  const body=add(box,'div');
  const href=item.kind+'.html#'+item.id;
  if(item.photo){
    const a=full?body:add(body,'a');
    if(!full) a.href=href;
    const img=add(a,'img');
    img.src=item.photo; img.alt=item.alt;
    if(!full){img.className='thumb';img.loading='lazy';}
  }
  const title=add(body,'h2');
  if(full) title.textContent=item.title;
  else add(title,'a',item.title+' ↗').href=href;
  if(item.kind==='writing') add(body,'small','By Katherine Mariano');
  add(body,'p',full?item.text:item.text.slice(0,160)+(item.text.length>160?'…':''));
}
async function start(){
  const feed=$('feed');
  let data=location.protocol==='file:' ? {"entries": [{"id": "dscf0374", "kind": "photography", "day": "2024-07-26", "title": "The jump", "text": "A swimmer dives into turquoise water beside a narrow concrete pier.", "alt": "A swimmer dives into turquoise water beside a narrow concrete pier.", "place": "", "photo": "assets/media/photos/dscf0374-web.jpg"}, {"id": "dscf0382", "kind": "photography", "day": "2024-07-26", "title": "Rocky shoreline", "text": "White foam gathers along the jagged edge of the coast.", "alt": "White foam gathers along the jagged edge of the coast.", "place": "", "photo": "assets/media/photos/dscf0382-web.jpg"}, {"id": "dscf0383", "kind": "photography", "day": "2024-07-26", "title": "Through the trees", "text": "Sunlight glitters on the water through a frame of dark foliage.", "alt": "Sunlight glitters on the water through a frame of dark foliage.", "place": "", "photo": "assets/media/photos/dscf0383-web.jpg"}, {"id": "dscf0384", "kind": "photography", "day": "2024-07-26", "title": "Light on the rocks", "text": "Waves break against a shadowed outcrop in the afternoon light.", "alt": "Waves break against a shadowed outcrop in the afternoon light.", "place": "", "photo": "assets/media/photos/dscf0384-web.jpg"}, {"id": "dscf0395", "kind": "photography", "day": "2024-07-26", "title": "A sheltered inlet", "text": "Swimmers gather along a narrow ledge beneath the cliffs.", "alt": "Swimmers gather along a narrow ledge beneath the cliffs.", "place": "", "photo": "assets/media/photos/dscf0395-web.jpg"}, {"id": "dscf0444", "kind": "photography", "day": "2024-07-26", "title": "At the water\u2019s edge", "text": "Swimmers move between a stone landing and the open water.", "alt": "Swimmers move between a stone landing and the open water.", "place": "", "photo": "assets/media/photos/dscf0444-web.jpg"}, {"id": "dscf0552", "kind": "photography", "day": "2025-03-12", "title": "Last light", "text": "A surfer carries a board along the beach beneath a pink sky.", "alt": "A surfer carries a board along the beach beneath a pink sky.", "place": "", "photo": "assets/media/photos/dscf0552-web.jpg"}, {"id": "dscf2961", "kind": "photography", "day": "2026-07-27", "title": "On court", "text": "A tennis player waits with racket in hand in front of a crowded stand.", "alt": "A tennis player waits with racket in hand in front of a crowded stand.", "place": "", "photo": "assets/media/photos/dscf2961-web.jpg"}]} : {entries:[]};
  if(location.protocol!=='file:'){
    const response=await fetch('portfolio.json',{cache:'no-store'});
    if(!response.ok) throw Error('Could not load published work.');
    data=await response.json();
  }
  if($('pdf') && data.resume) add($('pdf'),'a','View resume PDF ↗').href=data.resume;
  if($('draft')) signIn(data);
  if(!feed)return;
  rotatePhotos(data.entries);
  function show(){
    feed.replaceChildren();
    const kind=feed.dataset.kind;
    const items=data.entries.filter(e=>kind==='index'||e.kind===kind).sort((a,b)=>b.day.localeCompare(a.day));
    const selected=items.find(e=>e.id===location.hash.slice(1));
    feed.classList.toggle('gallery',!selected && items.length>0 && items.every(e=>e.kind==='photography'));
    if(selected){
      add(feed,'a','← Back to collection').href=kind+'.html';
      render(feed,selected,true);
      feed.scrollIntoView();
    }else if(kind==='index'){
      if(items.length)add(feed,'small','Latest work');
      items.slice(0,3).forEach(e=>render(feed,e,false));
    }else items.forEach(e=>render(feed,e,false));
  }
  show();window.addEventListener('hashchange',show);
}
async function resize(file){
  const image=await createImageBitmap(file);
  const scale=Math.min(1,2000/Math.max(image.width,image.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  image.close();
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Cannot resize photo')),'image/jpeg',.88));
}
const vaultName='km-editor-v1';
async function deviceKey(password,salt){
  const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function remember(token,password){
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await deviceKey(password,salt);
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(token));
  localStorage.setItem(vaultName,JSON.stringify({salt:[...salt],iv:[...iv],cipher:[...new Uint8Array(encrypted)]}));
}
async function unlock(saved,password){
  try{
    const {salt,iv,cipher}=JSON.parse(saved);
    const key=await deviceKey(password,new Uint8Array(salt));
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(iv)},key,new Uint8Array(cipher));
    return new TextDecoder().decode(bytes);
  }catch{throw Error('Could not unlock this browser. Check your password or reset this device.');}
}
function signIn(data){
  const login=$('login'), button=$('signin');
  const saved=localStorage.getItem(vaultName);
  const password=$('password'), repeat=$('confirmPassword');
  $('setup').hidden=$('repeat').hidden=Boolean(saved);
  $('key').required=repeat.required=!saved;
  $('forget').hidden=!saved;
  $('forget').onclick=()=>{
    if(confirm('Remove the saved login from this browser? You’ll need a GitHub token to set it up again.')){
      localStorage.removeItem(vaultName);
      location.reload();
    }
  };
  if(!saved){
    password.autocomplete='new-password';
    password.minLength=12;
    $('passwordLabel').textContent='Choose a password (12 or more characters)';
    button.textContent='Set up and sign in';
  }
  button.disabled=false;
  login.onsubmit=async event=>{
    event.preventDefault();
    button.disabled=true;
    $('notice').textContent='Signing in…';
    try{
      const pass=password.value;
      if(!saved && (pass.length<12 || pass!==repeat.value))throw Error('Use matching passwords of at least 12 characters.');
      const token=saved?await unlock(saved,pass):$('key').value.trim();
      const options={headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error'};
      const account=await fetch('https://api.github.com/user',options);
      if(!account.ok || (await account.json()).login.toLowerCase()!=='katherinemariano')
        throw Error('Sign in with a valid token for Katherine’s GitHub account.');
      const repo=await fetch('https://api.github.com/repos/katherinemariano/KatherineMariano.github.io',options);
      if(!repo.ok||!(await repo.json()).permissions?.push) throw Error('Check repository access and Contents permissions.');
      const latest=await fetch('https://api.github.com/repos/katherinemariano/KatherineMariano.github.io/contents/portfolio.json?ref=main',options);
      if(!latest.ok)throw Error('Could not load the latest portfolio. Try again.');
      Object.assign(data,decodeIndex(await latest.json()));
      if(!saved)await remember(token,pass);
      $('loginPanel').hidden=true;
      $('studio').hidden=false;
      editor(data,token);
      $('kind').focus();
    }catch(error){$('notice').textContent=error.message;}
    finally{button.disabled=false;login.reset();password.value=repeat.value=$('key').value='';}
  };
  window.addEventListener('pagehide',()=>{$('studio').hidden=true;});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
}
function decodeIndex(file){
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))));
}
function editor(data,token){
  $('logout').onclick=()=>{token='';clear();location.reload();};
  $('back').onclick=()=>{clear();$('draft').scrollIntoView();};
  const kind=$('kind'),existing=$('existing'),form=$('draft'),file=$('upload');
  let staged,media,url;
  function clear(){
    staged=null;media=null;
    if(url) URL.revokeObjectURL(url);
    $('preview').hidden=$('publish').hidden=true;
    $('key').value='';$('notice').textContent='';
  }
  function load(){
    clear();
    const entry=data.entries.find(e=>e.id===existing.value);
    $('currentPhoto').hidden=!entry?.photo;
    if(entry?.photo) $('currentPhoto').src=entry.photo;
    const photo=kind.value==='photography',pdf=kind.value==='resume';
    for(const [id,visible,required] of [['existing',!pdf,false],['headline',!pdf,true],['day',!pdf,true],['place',photo,false],['copy',!pdf,true],['upload',pdf||photo,!entry],['altText',photo,true]]){
      $(id).parentElement.hidden=!visible;
      $(id).required=visible&&required;
    }
    $('headline').value=entry?.title||'';
    $('copy').value=entry?.text||'';
    $('day').value=entry?.day||new Date().toLocaleDateString('sv-SE');
    $('place').value=entry?.place||'';
    $('altText').value=entry?.alt||'';
    $('prompt').textContent=photo?'Caption or story':'Article text';
    $('fileLabel').textContent=pdf?'Public resume PDF (up to 5 MB)':entry?'Replace photo (optional)':'Photo';
    file.value='';file.accept=pdf?'application/pdf':'image/jpeg,image/png,image/webp';
  }
  kind.onchange=()=>{
    existing.replaceChildren(new Option('Create new',''));
    data.entries.filter(e=>e.kind===kind.value).forEach(e=>existing.add(new Option(e.title,e.id)));
    load();
  };
  kind.onchange();existing.onchange=load;form.oninput=clear;
  form.onsubmit=async event=>{
    event.preventDefault();clear();
    const preview=$('preview'),pdf=kind.value==='resume';
    preview.replaceChildren();
    try{
      const f=file.files[0];
      if(f){
        if(pdf&&(f.size>5000000||await f.slice(0,5).text()!=='%PDF-'))throw Error('Choose a PDF under 5 MB.');
        media=pdf?f:await resize(f).catch(()=>{throw Error('This photo could not be opened. Choose a JPEG, PNG or WebP image.');});
        url=URL.createObjectURL(media);
      }
      if(pdf){
        staged={kind:'resume'};
        add(preview,'iframe').src=url;
        add(preview,'a','Open PDF preview').href=url;
        preview.lastChild.target='_blank';
      }else{
        staged={id:existing.value||crypto.randomUUID(),kind:kind.value,title:$('headline').value.trim(),day:$('day').value,text:$('copy').value.trim()};
        if(!staged.title||!staged.text)throw Error('Enter a title and text.');
        if(kind.value==='photography')Object.assign(staged,{place:$('place').value.trim(),alt:$('altText').value,photo:media?url:data.entries.find(e=>e.id===existing.value).photo});
        render(preview,staged,true);
      }
      preview.hidden=$('publish').hidden=false;
      preview.scrollIntoView();
    }catch(error){$('notice').textContent=error.message;}
  };
  $('save').onclick=async()=>{


    $('save').disabled=true;form.inert=true;$('back').disabled=$('logout').disabled=true;
    $('notice').textContent='Checking account and publishing…';
    try{
      await publish(token,data,staged,media);
      clear();kind.onchange();
      $('notice').textContent='Published to GitHub. Allow a minute for the website to update.';
    }catch(error){$('notice').textContent=error.message;}
    finally{$('save').disabled=false;form.inert=false;$('back').disabled=$('logout').disabled=false;$('notice').focus();}
  };
}
async function publish(token,data,entry,media){
  const repo='/repos/katherinemariano/KatherineMariano.github.io';
  async function api(path,body,method=body?'POST':'GET'){
    const response=await fetch('https://api.github.com'+(path==='/user'?'':repo)+path,{
      method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,cache:'no-store',redirect:'error'
    });
    if(!response.ok) throw Error('GitHub '+response.status+' — '+(await response.json()).message);
    return response.json();
  }
  if((await api('/user')).login.toLowerCase()!=='katherinemariano')throw Error('Use Katherine’s account to publish.');
  const head=await api('/git/ref/heads/main');
  const parent=head.object.sha;
  const base=await api('/git/commits/'+parent);
  const current=await api('/contents/portfolio.json?ref='+parent);
  const remote=decodeIndex(current);
  if(JSON.stringify(remote)!==JSON.stringify(data))throw Error('Published work changed. Copy your draft, then reload before publishing.');
  const updated=structuredClone(data),tree=[];
  const item={...entry};
  if(media){
    const pdf=item.kind==='resume';
    const path='assets/media/'+(pdf?'documents/':'photos/')+crypto.randomUUID()+(pdf?'.pdf':'.jpg');
    const content=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(media);
    });
    const blob=await api('/git/blobs',{content,encoding:'base64'});
    tree.push({path,mode:'100644',type:'blob',sha:blob.sha});
    if(pdf) updated.resume=path;else item.photo=path;
  }
  if(item.kind!=='resume') updated.entries=[item,...updated.entries.filter(e=>e.id!==item.id)];
  const content=JSON.stringify(updated,null,2);
  if(new Blob([content]).size>950000) throw Error('Portfolio index needs to be split before adding more content.');
  tree.push({path:'portfolio.json',mode:'100644',type:'blob',content});
  const snapshot=await api('/git/trees',{base_tree:base.tree.sha,tree});
  const commit=await api('/git/commits',{message:'Update portfolio '+item.kind,tree:snapshot.sha,parents:[parent]});
  await api('/git/refs/heads/main',{sha:commit.sha,force:false},'PATCH');
  Object.assign(data,updated);
}
start().catch(error=>{
  const target=$('notice')||$('feed')||$('pdf');
  if(target)target.textContent=error.message;
});

function rotatePhotos(entries){
  const frames = [...document.querySelectorAll('.rotation')];
  const photos = [...new Set(entries.filter(e=>e.kind==='photography' && e.photo).map(e=>e.photo))];
  if(!frames.length || !photos.length) return;
  let index = Math.floor(Math.random()*photos.length);
  let timer;
  let busy = false;
  async function advance(){
    if(busy || document.hidden) return;
    busy = true;
    const next = frames.map((frame,i)=>{
      const img = new Image();
      img.alt = '';
      img.src = photos[(index + Math.floor(i*photos.length/frames.length)) % photos.length];
      return img;
    });
    index = (index+1)%photos.length;
    try{
      await Promise.all(next.map(img=>img.decode()));
      frames.forEach((frame,i)=>{
        const previous = frame.lastElementChild;
        frame.append(next[i]);
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
          next[i].classList.add('current');
          if(previous) setTimeout(()=>previous.remove(),900);
        }));
      });
    }catch(error){console.warn('Skipping unavailable gallery image',error);}
    finally{busy=false;}
  }
  frames.forEach((frame,i)=>{
    const img = add(frame,'img');
    img.alt = '';
    img.className = 'current';
    img.src = photos[(index + Math.floor(i*photos.length/frames.length)) % photos.length];
  });
  index = (index+1)%photos.length;
  if(photos.length<2) return;
  const button=document.createElement('button');
  button.type='button';
  button.className='rotation-control';
  frames[0].closest('section').after(button);
  function play(enabled){
    clearInterval(timer);
    timer=enabled?setInterval(advance,6000):null;
    button.textContent=enabled?'Pause slideshow':'Play slideshow';
  }
  button.onclick=()=>play(!timer);
  play(!matchMedia('(prefers-reduced-motion: reduce)').matches);
}
