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
    img.src=item.photo; img.alt=item.alt?.trim() || item.title;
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
    const items=data.entries.filter(e=>kind==='index'||e.kind===kind);
    const orderKey=item=>kind==='index' ? (item.publishedAt || item.day) : item.day;
    items.sort((a,b)=>orderKey(b).localeCompare(orderKey(a)));
    if(kind==='index'){
      for(const category of new Set(items.map(item=>item.kind))){
        const latest=items.filter(item=>item.kind===category).slice(0,3);
        if(!latest.length)continue;
        const section=add(feed,'section');
        const label=category==='photography'?'Latest photography':'Latest writing';
        section.setAttribute('aria-label',label);
        add(section,'small',label);
        const list=add(section,'div');
        if(category==='photography')list.className='gallery';
        latest.forEach(item=>render(list,item,false));
      }
      return;
    }
    const selected=items.find(e=>e.id===location.hash.slice(1));
    feed.classList.toggle('gallery',!selected && items.length>0 && items.every(e=>e.kind==='photography'));
    if(selected){
      add(feed,'a','← Back to collection').href=kind+'.html';
      render(feed,selected,true);
      feed.scrollIntoView();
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
async function request(action,body={},access=''){
  const response=await fetch(window.portfolioEndpoint,{
    method:'POST',headers:{'Content-Type':'application/json',...(access?{Authorization:'Bearer '+access}:{})},
    redirect:'error',body:JSON.stringify({action,...body})
  });
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'Could not complete the request.');
  return result;
}
function signIn(data){
  const login=$('login'),notice=$('notice'),button=$('signin');
  if(!window.portfolioEndpoint){notice.textContent='Editor setup is pending.';return;}
  button.disabled=false;
  login.onsubmit=async event=>{
    event.preventDefault();
    button.disabled=true;
    notice.textContent='Please wait…';
    try{
      const password=$('password').value;
      const result=await request('login',{username:$('username').value,password});
      Object.assign(data,result.data);
      try{localStorage.removeItem('km-editor-v1');}catch{}
      $('loginPanel').hidden=true;
      $('studio').hidden=false;
      editor(data,result.access);
      $('kind').focus();
    }catch(e){notice.textContent=e.message;}
    finally{button.disabled=false;$('password').value='';}
  };
  window.addEventListener('pagehide',()=>{$('studio').hidden=true;});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
}
async function publish(token,data,entry,media){
  const file=media?await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=reject;
    reader.readAsDataURL(media);
  }):null;
  const result=await request('publish',{entry,file,version:data.version},token);
  Object.assign(data,result.data);
}
function editor(data,token){

  $('back').onclick=()=>{clear();$('draft').scrollIntoView();};
  const kind=$('kind'),existing=$('existing'),form=$('draft'),file=$('upload');
  let staged,media,url,editing=false,dirty=false,previousKind,previousId;
  function discard(){
    return !dirty||confirm('Discard your unsaved changes?');
  }
  window.addEventListener('beforeunload',event=>{
    if(dirty){event.preventDefault();event.returnValue='';}
  });
  $('logout').onclick=()=>{
    if(discard()){dirty=false;token='';clear();location.reload();}
  };
  function clear(){
    staged=null;media=null;
    if(url) URL.revokeObjectURL(url);
    $('preview').hidden=$('publish').hidden=true;
    $('notice').textContent='';
  }
  function load(){
    clear();
    const entry=data.entries.find(e=>e.id===existing.value);
    $('currentPhoto').hidden=!entry?.photo;
    if(entry?.photo) $('currentPhoto').src=entry.photo;
    const photo=kind.value==='photography',pdf=kind.value==='resume';
    previousKind=kind.value;previousId=existing.value;dirty=false;
    const missing=editing&&!pdf&&!entry;
    $('empty').hidden=!missing;
    $('empty').textContent=photo?'No photographs yet. Use Add to upload one.':'No articles yet. Use Add to write one.';
    $('fields').hidden=$('fields').disabled=missing;
    $('remove').hidden=!editing||missing;
    $('remove').textContent=pdf?'Delete resume':photo?'Delete photograph':'Delete article';
    for(const [id,visible,required] of [['existing',editing&&!pdf&&!missing,false],['headline',!pdf,true],['day',!pdf,true],['place',photo,false],['copy',!pdf,true],['upload',pdf||photo,!entry],['altText',photo,false]]){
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
  function populate(){
    existing.replaceChildren();
    if(editing) data.entries.filter(e=>e.kind===kind.value).forEach(e=>existing.add(new Option(e.title,e.id)));
    load();
  }
  function mode(edit,force=false){
    if(!force&&(edit===editing||!discard()))return;
    editing=edit;
    $('createMode').setAttribute('aria-pressed',String(!edit));
    $('editMode').setAttribute('aria-pressed',String(edit));
    $('modeTitle').textContent=edit?'Edit published work':'Add new work';
    const resume=kind.querySelector('[value="resume"]');
    resume.hidden=resume.disabled=Boolean(data.resume)!==edit;
    if(resume.disabled&&kind.value==='resume')kind.value='writing';
    populate();
  }
  $('createMode').onclick=()=>mode(false);
  $('editMode').onclick=()=>mode(true);
  kind.onchange=()=>{if(discard())populate();else kind.value=previousKind;};
  existing.onchange=()=>{if(discard())load();else existing.value=previousId;};
  form.oninput=e=>{if(e.target!==kind&&e.target!==existing){dirty=true;clear();}};
  mode(false,true);
  $('remove').onclick=async()=>{
    const pdf=kind.value==='resume';
    const item=pdf?{kind:'resume',title:'resume PDF'}:data.entries.find(e=>e.id===existing.value);
    if(!editing||!item||!confirm('Delete “'+item.title+'” from the live portfolio? This also discards any edits to it.'))return;
    form.inert=true;$('publish').inert=true;$('logout').disabled=true;
    try{
      const result=await request('delete',{entry:{kind:item.kind,id:item.id},version:data.version},token);
      Object.assign(data,result.data);
      if(pdf)delete data.resume;
      mode(true,true);
      $('notice').textContent='Deleted. Allow a minute for the website to update.';
    }catch(error){$('notice').textContent=error.message;}
    finally{form.inert=false;$('publish').inert=false;$('logout').disabled=false;$('notice').focus();}
  };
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
    $('notice').textContent='Publishing…';
    try{
      await publish(token,data,staged,media);
      mode(editing,true);
      $('notice').textContent='Published to GitHub. Allow a minute for the website to update.';
    }catch(error){$('notice').textContent=error.message;}
    finally{$('save').disabled=false;form.inert=false;$('back').disabled=$('logout').disabled=false;$('notice').focus();}
  };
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
      if(!timer)return;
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
    button.title=enabled?'Pause slideshow':'Play slideshow';
    button.setAttribute('aria-label',button.title);
    button.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="'+(enabled?'M6 4h4v16H6zM14 4h4v16h-4z':'M7 3v18l15-9z')+'"/></svg>';
  }
  button.onclick=()=>play(!timer);
  play(!matchMedia('(prefers-reduced-motion: reduce)').matches);
}
