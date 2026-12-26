'use strict';
const $ = id => document.getElementById(id);
const C = window.Cutnote;
let video = document.querySelector('video'), clip, mediaURL, notes=[], filter='All';
let changed=false, editing=null, looping=null, messageTimer, tick, revision=0;
let loadSerial=0, candidateCancel;
const pct = ms => (ms/clip.duration*100)+'%';
const unsaved = () => changed || !!editing || !!$('note').value.trim();
const confirmReplace = () => !unsaved() || confirm('Replace this review? Unsaved notes and any draft will be lost.');
window.addEventListener('beforeunload',event=>{
  if (unsaved()) {event.preventDefault(); event.returnValue=true;}
});
function element(type, text, cls){
  const el=document.createElement(type);
  if (cls) el.className=cls;
  if (text!=null) el.textContent=text;
  return el;
}
function icon(name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('aria-hidden','true');
  const use=document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#'+name);
  svg.append(use);
  return svg;
}
function button(label, action, symbol, text){
  const b=element('button');
  b.type='button';
  b.title=label;
  b.setAttribute('aria-label',label);
  if (symbol) b.append(icon(symbol));
  if (text) b.append(text);
  b.onclick=action;
  return b;
}
function flash(text,error=false,undo=null){
  clearTimeout(messageTimer);
  const box=$('flash');
  box.textContent=text;
  box.hidden=false;
  box.className=error?'error':'';
  if (undo) box.append(button('Undo delete',()=>{ box.hidden=true; undo(); },null,'Undo'));
  messageTimer=setTimeout(()=>box.hidden=true,undo?10000:5500);
}
function setState(){
  $('state').textContent=changed?'Unsaved changes · Save session before leaving.':'Save JSON to resume with the same video.';
}
function dirty(){
  revision++;
  changed=true;
  setState();
}
function update(){
  if (!clip) return;
  const t=position();
  $('now').textContent=C.stamp(t);
  $('seek').value=t;
  $('seek').setAttribute('aria-valuetext',C.stamp(t));
  $('seek').style.setProperty('--pos',pct(t));
}
function position(){return Math.min(clip.duration,Math.max(0,Math.round(video.currentTime*1000)))}
function animate(){
  if (!video.paused && !video.ended) {
    if (looping && position()>=looping.end && !video.seeking) video.currentTime=looping.start/1000;
    update();
    tick=requestAnimationFrame(animate);
  }
}
function transport(){
  cancelAnimationFrame(tick);
  const paused=video.paused;
  $('overlay').hidden=!paused||!clip;
  $('toggle').replaceChildren(icon(paused?'play':'pause'));
  $('toggle').setAttribute('aria-label',paused?'Play':'Pause');
  $('volume').replaceChildren(icon(video.muted?'muted':'sound'));
  $('volume').setAttribute('aria-label',video.muted?'Unmute':'Mute');
  update();
  if (!paused) tick=requestAnimationFrame(animate);
}
function stopLoop(){
  if(looping){looping=null;render();}
}
function go(ms){
  if(!clip)return;
  video.pause();
  stopLoop();
  video.currentTime=Math.min(clip.duration,Math.max(0,ms))/1000;
  update();
}
async function play(){
  try{await video.play()}catch(e){if(e.name!=='AbortError')flash('Playback failed. Try a browser-compatible MP4 or WebM.',true)}
}
function toggle(){
  if(!clip)return;
  if(video.paused)play();
  else{video.pause();stopLoop()}
}
function wire(){
  video.onplay=video.onpause=video.onvolumechange=transport;
  video.ontimeupdate=video.onseeked=update;
  video.onclick=toggle;
  video.onended=()=>{if(looping){video.currentTime=looping.start/1000;play()}};
  video.onerror=()=>flash('Video decoding stopped. Save your notes and try another encoding.',true);
}
function disabled(flag){
  document.querySelectorAll('.transport button,.transport input,.transport select,#compose input,#compose button,#compose select,#compose textarea,#save,#restore').forEach(x=>x.disabled=flag);
  $('overlay').hidden=flag;
}
function openClip(file){
  const sample=!file;
  if(file && (!file.size || (file.type && !file.type.startsWith('video/') && !/\.(mp4|webm|mov|m4v|ogv|mkv)$/i.test(file.name)))){
    flash('Choose a non-empty video, such as an MP4 or WebM.',true);return;
  }
  if(candidateCancel)candidateCancel();
  video.pause();
  const url=sample?DEMO_URL:URL.createObjectURL(file);
  const next=element('video');
  next.playsInline=true;
  next.preload='auto';
  next.setAttribute('aria-label','Video under review');
  const timer=setTimeout(()=>reject('Video did not load in 20 seconds. Try a smaller file or different codec.'),20000);
  function detach(){
    next.onloadeddata=next.onerror=null;
    candidateCancel=null;
    clearTimeout(timer);
  }
  function reject(reason){
    detach();
    next.removeAttribute('src');
    next.load();
    if(!sample)URL.revokeObjectURL(url);
    if(reason){
      if(!clip){$('mode').textContent='LOCAL';$('filename').textContent='Open a video';$('demo').hidden=false}
      flash(reason,true);
    }
  }
  candidateCancel=()=>reject();
  next.onerror=()=>reject('Cannot decode this video. Open a supported MP4 or WebM.');
  next.onloadeddata=()=>{
    const duration=Math.round(next.duration*1000);
    if(!Number.isSafeInteger(duration)||duration<1||next.videoWidth<1)
      return reject('Use a video with a valid picture and known duration.');
    if(!confirmReplace())return reject();
    detach();
    video.onpause=video.ontimeupdate=video.onseeked=video.onended=video.onerror=null;
    video.pause();
    video.replaceWith(next);
    video.removeAttribute('src');
    video.load();
    if(mediaURL)URL.revokeObjectURL(mediaURL);
    mediaURL=sample?null:url;
    video=next;
    loadSerial++;
    clip={name:sample?'crossing.webm':file.name,size:sample?0:file.size,duration};
    notes=sample?DEMO_NOTES.map(n=>C.checkNote(n,duration)):[];
    looping=null;
    changed=false;
    revision++;
    filter='All';
    $('filename').textContent=clip.name;
    $('mode').textContent=sample?'DEMO':'LOCAL';
    $('info').textContent=video.videoWidth+' × '+video.videoHeight+'  ·  '+C.stamp(duration);
    $('demo').hidden=sample;
    $('seek').max=duration;
    $('total').textContent='/ '+C.stamp(duration);
    $('rate').value='1';
    $('flash').hidden=true;
    disabled(false);
    resetForm();
    wire();
    transport();
    render();
    setState();
  };
  next.src=url;
}
function resetForm(){
  editing=null;
  $('compose').reset();
  $('cancel').hidden=true;
  $('add').textContent='+ Add note';
}
function edit(n){
  if((editing||$('note').value.trim())&&!confirm('Replace the draft in the note box?'))return;
  go(n.start);editing=n;
  $('start').value=C.stamp(n.start);
  $('end').value=n.end==null?'':C.stamp(n.end);
  $('kind').value=n.kind;
  $('note').value=n.text;
  $('cancel').hidden=false;
  $('add').textContent='Update';
  $('note').focus();
}
function remove(n){
  if(n===editing&&!confirm('Delete the note being edited and discard the draft?'))return;
  if(n===editing)resetForm();
  if(n===looping){video.pause();looping=null}
  notes.splice(notes.indexOf(n),1);
  dirty();render();
  const media=clip;
  flash('Note deleted.',false,()=>{
    if(media!==clip||notes.length>=C.maxNotes)return;
    notes.push(n); dirty();render();
  });
}
function render(){
  const list=$('notes');
  const scroll=list.scrollTop;
  if(!clip){list.textContent='Open a video to review.';$('export').disabled=true;return}
  list.replaceChildren();
  $('markers').replaceChildren();
  $('count').textContent=notes.length;
  $('export').disabled=!notes.length;
  const open=notes.filter(n=>!n.done).length;
  $('share').disabled=!open;
  $('share').textContent='Copy open notes ('+open+')';
  for(const b of document.querySelectorAll('[data-filter]')){
    const val=b.dataset.filter;
    b.setAttribute('aria-pressed',String(val===filter));
    b.textContent=val+(val==='All'?'':' '+(val==='Open'?open:notes.length-open));
  }
  for(const n of C.sorted(notes)){
    if(filter!=='All'&&n.done!==(filter==='Done'))continue;
    const marker=element('i');
    marker.dataset.kind=n.kind;
    marker.style.left='min('+pct(n.start)+', calc(100% - 6px))';
    if(n.end!==null)marker.style.width=pct(n.end-n.start);
    $('markers').append(marker);
    const card=element('article',null,n.done?'done':'');
    const head=element('div',null,'row');
    const stamp=C.stamp(n.start)+(n.end===null?'':' – '+C.stamp(n.end));
    const link=button('Jump to '+C.stamp(n.start),()=>go(n.start),null,stamp);
    link.className='stamp';
    const tag=element('span',n.kind,'tag');
    tag.dataset.kind=n.kind;
    head.append(link,element('span',null,'spacer'),tag);
    const actions=element('div',null,'row noteActions');
    const check=button((n.done?'Reopen':'Mark done')+' at '+C.stamp(n.start),()=>{
      n.done=!n.done;dirty();render();
      const target=$('notes').querySelector('[data-index="'+notes.indexOf(n)+'"] .noteActions button') || document.querySelector('[data-filter][aria-pressed=true]');
      target.focus({preventScroll:true});
    },'check',n.done?'Done':'Resolve');
    check.setAttribute('aria-pressed',String(n.done));
    actions.append(check,element('span',null,'spacer'));
    if(n.end!==null){
      const loop=button('Loop range '+stamp,()=>{
        if(looping===n){video.pause();stopLoop();return}
        go(n.start);looping=n;render();play();
      },'loop',looping===n?'Stop':'Loop');
      loop.setAttribute('aria-pressed',String(looping===n));
      actions.append(loop);
    }
    actions.append(button('Edit note at '+stamp,()=>edit(n),'edit'),button('Delete note at '+stamp,()=>remove(n),'trash'));
    card.append(head,element('p',n.text),actions);
    card.dataset.index=notes.indexOf(n);
    list.append(card);
  }
  if(!list.childElementCount)list.append(element('p',!notes.length?'Press M during playback to pin your first note.':'No '+filter.toLowerCase()+' notes.','empty'));
  list.scrollTop=scroll;
}
function mark(which){
  if(!clip)return;
  const at=position();
  if(which==='end'){
    if(!$('start').value.trim())return flash('Set the start first with I, then move forward.',true);
    try{if(C.parseTime($('start').value)>=at)return flash('Move the playhead past the start.',true)}
    catch(e){return flash(e.message,true)}
    video.pause();stopLoop();
  }
  $(which).value=C.stamp(at);
}
function pin(){
  if(!clip)return;
  video.pause();stopLoop();
  if(!$('start').value.trim())mark('start');
}
$('compose').onsubmit=e=>{
  e.preventDefault();
  if(!clip)return;
  try{
    pin();
    const n=C.checkNote({start:C.parseTime($('start').value),end:$('end').value.trim()?C.parseTime($('end').value):null,
      text:$('note').value,kind:$('kind').value,done:editing?.done??false},clip.duration);
    if(!editing&&notes.length>=C.maxNotes)throw Error('1,000 notes reached. Save this session before starting another.');
    if(editing)notes.splice(notes.indexOf(editing),1,n);else notes.push(n);
    const edited=!!editing;
    resetForm(); dirty(); filter='All'; render();
    const card=$('notes').querySelector('[data-index="'+notes.indexOf(n)+'"]');
    $('notes').scrollTop+=card.getBoundingClientRect().top-$('notes').getBoundingClientRect().top;
    $('toggle').focus({preventScroll:true});
    flash(edited?'Note updated.':'Note pinned at '+C.stamp(n.start));
  }catch(err){flash(err.message,true)}
};
function download(text,ext,type){
  const a=element('a');
  a.href=URL.createObjectURL(new Blob([text],{type}));
  a.download=(clip.name.replace(/\.[^.]+$/,'')||'clip')+'-review.'+ext;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function exportReview(session){
  if(!clip)return;
  if(editing||$('note').value.trim())return flash('Add or update your draft before exporting. Clear the text to discard a new draft.',true);
  if(session){
    download(C.pack(clip,notes),'json','application/json');
    changed=false;setState();
    flash('JSON export requested. Keep the file with your original video.');
  }else{
    download(C.csv(clip,notes),'csv','text/csv;charset=utf-8');
    flash('CSV export requested for all '+notes.length+' notes.');
  }
}
async function restore(file){
  if(!file||!clip)return;
  const media=loadSerial, rev=revision;
  try{
    if(file.size>C.maxBytes)throw Error('Session exceeds 10 MiB.');
    const data=await file.text();
    if(media!==loadSerial||rev!==revision)throw Error('Review changed. Select the JSON again.');
    const incoming=C.unpack(data,clip);
    if((notes.length||unsaved())&&!confirm('Load '+incoming.length+' notes? This replaces the current notes and draft.'))return;
    video.pause();looping=null;
    notes=incoming;filter='All';changed=false;revision++;
    resetForm(); render();setState();flash('Session loaded.');
  }catch(err){flash(err.message,true)}
}
$('open').onclick=()=>$('file').click();
$('restore').onclick=()=>$('import').click();
$('save').onclick=()=>exportReview(true);
$('export').onclick=()=>exportReview(false);
$('file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openClip(f)};
$('import').onchange=e=>{const f=e.target.files[0];e.target.value='';restore(f)};
$('demo').onclick=()=>openClip(null);
$('overlay').onclick=$('toggle').onclick=toggle;
$('volume').onclick=()=>video.muted=!video.muted;
$('rate').onchange=e=>video.playbackRate=Number(e.target.value);
$('back').onclick=()=>go(position()-100);
$('next').onclick=()=>go(position()+100);
$('seek').oninput=e=>go(Number(e.target.value));
$('share').onclick=()=>{
  if(editing||$('note').value.trim())return flash('Save your draft before copying.',true);
  video.pause();stopLoop();
  $('summaryText').value=C.openList(clip,notes);
  $('copyStatus').textContent='';
  $('summary').showModal();
};
$('endSummary').onclick=()=>$('summary').close();
$('copy').onclick=async()=>{
  const field=$('summaryText');
  field.focus();
  field.select();
  try{
    await navigator.clipboard.writeText(field.value);
    $('copyStatus').textContent='Copied.';
  }catch{
    $('copyStatus').textContent='Use Copy on the selected text.';
  }
};
$('help').onclick=()=>{video.pause();stopLoop();$('guide').showModal()};
$('close').onclick=()=>$('guide').close();
$('cancel').onclick=resetForm;
$('setIn').onclick=()=>mark('start');
$('setOut').onclick=()=>mark('end');
$('clear').onclick=()=>{$('start').value=$('end').value=''};
$('note').oninput=pin;
for(const k of C.kinds)$('kind').add(new Option(k,k));
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{
  if(looping){video.pause();looping=null}
  filter=b.dataset.filter;render();$('notes').scrollTop=0;
};
document.addEventListener('keydown',e=>{
  if(!clip||document.querySelector('dialog[open]')||e.isComposing)return;
  if((e.metaKey||e.ctrlKey)&&e.key==='Enter'&&e.target===$('note')){
    e.preventDefault();$('compose').requestSubmit();return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input:not([type=range]),textarea,select'))return;
  const key=e.key.toLowerCase();
  if(key===' '&&e.target.matches('button')&&e.target!==$('toggle'))return;
  const run={' ':toggle,i:()=>mark('start'),o:()=>mark('end'),m:()=>{pin();$('note').focus()},
    arrowleft:()=>go(position()-100),arrowright:()=>go(position()+100)}[key];
  if(typeof run==='function'){e.preventDefault();if(!e.repeat||key.startsWith('arrow'))run()}
});
for(const type of ['dragover','drop'])window.addEventListener(type,e=>e.preventDefault());
$('drop').ondragover=()=>$('drop').classList.add('drag');
$('drop').ondragleave=()=>$('drop').classList.remove('drag');
$('drop').ondrop=e=>{
  $('drop').classList.remove('drag');
  const files=e.dataTransfer.files;
  if(files.length!==1)return flash('Drop one video at a time.',true);
  openClip(files[0]);
};
disabled(true);
render();
openClip(null);
