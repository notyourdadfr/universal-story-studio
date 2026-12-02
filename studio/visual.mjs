import {alignment,mouthSize} from '../engine/alignment.mjs';
import {mixTracks,waveBlob} from '../engine/mixer.mjs';
import {setupEditor} from './rig-editor.mjs';
import {pose,resolveRig,articulate,blendPose} from '../engine/rig.mjs';
import {direct,trimCameraKeys} from '../engine/director.mjs';
import {validateProject} from '../engine/core.mjs';
import {newProject,migrateProject,parseProject,sceneAt,capabilities} from '../engine/project.mjs';
import {journal,draftIndex,storeProject,loadProject,projectKeys,removeProject} from '../engine/storage.mjs';
const $=id=>document.getElementById(id);let exporting=false;let analyser=null,audioContext=null,voiceLevel=0;let p=newProject(),audio=null,playing=false,epoch=0,images=new Map(),urls=new Map(),generation=0;
const canvas=$('stage'),ctx=canvas.getContext('2d');
const id=()=>crypto.randomUUID();const status=t=>$('status').textContent=t;
const draftSession=id(),draftTimers=new Map();
const mutations=new Set('addChar addEnv rigSave rigImport addScene import audio sample duplicate newProject addTrack removeTrack applyScene splitScene copyScene lowerScene raiseScene cueAdd cueImport layerAdd applyBlock cameraSet cameraDelete reuseAsset'.split(' '));
function guard(fn){return async(ev)=>{const b=ev?.currentTarget;if(b)b.disabled=true;try{await fn(ev);if(mutations.has(b?.id))scheduleDraft()}catch(e){status('Gagal: '+e.message)}finally{if(b)b.disabled=false}}}
function option(select,items){const old=select.value;select.replaceChildren(...items.map(x=>new Option(x.name,x.id)));if(items.some(x=>x.id===old))select.value=old}
function render(){paintTimeline();option($('layerEnv'),p.environments);option($('editScene'),p.scenes.map((s,i)=>({id:s.id,name:(i+1)+'. '+(s.text||'Adegan')})));editFields();option($('trackScene'),p.scenes.map((s,i)=>({id:s.id,name:(i+1)+'. '+(s.text||s.id)}))); $('title').value=p.title;option($('env'),p.environments);option($('rigChar'),p.characters);const selected=new Set(Array.from($('cast').querySelectorAll('input:checked'),x=>x.value));$('cast').replaceChildren(...p.characters.map(c=>{const l=document.createElement('label'),b=document.createElement('input');b.type='checkbox';b.value=c.id;b.checked=selected.has(c.id);l.append(b,document.createTextNode(' '+c.name));return l}));option($('speaker'),[{id:'',name:'Tanpa dialog'},...p.characters]);$('list').replaceChildren(...p.scenes.map(s=>{const d=document.createElement('div');d.textContent=s.start+'–'+s.end+'s | '+(p.environments.find(e=>e.id===s.environmentId)?.name||'?')+' | '+(s.text||'');const b=document.createElement('button');b.textContent='Hapus';b.onclick=()=>{if(!confirm('Hapus adegan ini?'))return;p.scenes=p.scenes.filter(x=>x.id!==s.id);render();scheduleDraft()};d.append(b);return d}));$('assets').replaceChildren(...[...p.characters.map(x=>({...x,kind:'Karakter'})),...p.environments.map(x=>({...x,kind:'Lokasi'}))].map(x=>{const d=document.createElement('div'),im=document.createElement('img');im.loading='lazy';im.src=assetURL(x)||'';im.style.cssText='width:56px;height:56px;object-fit:contain;vertical-align:middle;margin:6px';d.append(im,document.createTextNode(x.kind+': '+x.name));return d}));if($('json').closest('details')?.open)$('json').value=JSON.stringify(p,(k,v)=>k==='blob'||k==='audioBlob'?undefined:v,2);$('seek').max=p.scenes.at(-1)?.end||0;draw(Number($('seek').value))}
function fileData(f){return new Promise((res,rej)=>{if(!f)return rej(Error('Pilih file'));const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(f)})}
async function imageAsset(kind){
 const name=$(kind+'Name').value.trim(),file=$(kind+'File').files[0];
 if(!name||!file)throw Error('Pilih gambar dan isi nama');
 if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>24*1024*1024)throw Error('Gunakan PNG, WebP atau JPEG hingga 24 MB');
 const url=URL.createObjectURL(file),im=new Image();let pixels;
 try{im.src=url;await im.decode();pixels=im.naturalWidth*im.naturalHeight}finally{URL.revokeObjectURL(url)}
 if(pixels>32e6)throw Error('Gambar melebihi 32 megapiksel');
 const src=file;
 const asset={id:id(),name,blob:src};p[kind==='char'?'characters':'environments'].push(asset);render();$(kind+'Name').value='';$(kind+'File').value='';status(name+' berhasil ditambahkan. Total karakter: '+p.characters.length+' | lokasi: '+p.environments.length)}
function assetURL(a){if(!a)return null;if(a.blob instanceof Blob){if(!urls.has(a.id))urls.set(a.id,URL.createObjectURL(a.blob));return urls.get(a.id)}return a.src||null}function clearCache(){for(const u of urls.values())URL.revokeObjectURL(u);urls.clear();images.clear()}let cachedScene=null;
function image(src){if(!src)return null;if(!images.has(src)){const im=new Image();im.onload=()=>{if(!playing&&!exporting)requestAnimationFrame(()=>draw(Number($('seek').value)))};im.src=src;images.set(src,im);}const im=images.get(src);return im.complete&&im.naturalWidth?im:null}
function draw(t,target=canvas){
const canvas=target,ctx=canvas.getContext("2d");
const W=canvas.width,H=canvas.height;ctx.fillStyle='#17191d';ctx.fillRect(0,0,W,H);const s=sceneAt(p,t);if(!s)return;
if(!exporting&&cachedScene!==s){images.clear();cachedScene=s}
const plan=direct(s,t),prev=p.scenes[p.scenes.indexOf(s)-1];
if(prev?.environmentId===s.environmentId&&prev.end===s.start&&t-s.start<(s.transition??.45)){
 const last=direct(prev,prev.end),u=(t-s.start)/(s.transition??.45),blend=u*u*(3-2*u);
 for(const key of ['cx','cy','zoom'])plan[key]=last[key]+(plan[key]-last[key])*blend;
}voiceLevel=p.voiceByScene?.[s.id]?.[Math.floor((t-s.start)*50)]??p.envelope?.[Math.floor(t*50)]??0;ctx.save();ctx.translate(W/2,H/2);ctx.scale(plan.zoom,plan.zoom);ctx.translate(-plan.cx*W,-plan.cy*H);
const bg=image(assetURL(p.environments.find(e=>e.id===s.environmentId)));if(bg){const k=Math.max(W/bg.width,H/bg.height);ctx.drawImage(bg,(W-bg.width*k)/2,(H-bg.height*k)/2,bg.width*k,bg.height*k)}
const layers=p.environments.find(e=>e.id===s.environmentId)?.layers||[];
function paintLayers(depth){for(const layer of layers){if(layer.depth!==depth)continue;const bitmap=image(assetURL(layer));if(bitmap)ctx.drawImage(bitmap,(layer.x+(plan.cx-.5)*(1-(layer.parallax??(depth==='back'?.65:1.18))))*W,layer.y*H,layer.w*W,layer.w*W*bitmap.height/bitmap.width)}}
paintLayers('back');
for(const actor of [...plan.actors].sort((a,b)=>a.depth-b.depth)){const character=p.characters.find(c=>c.id===actor.id);const im=image(assetURL(character));if(!im)continue;const k=H*actor.height/im.height;ctx.save();ctx.translate(actor.x*W,actor.y*H);ctx.rotate(actor.angle);ctx.scale(1,actor.scaleY);const rig=character.rig;const settings=s.blocking?.[actor.id]||{},local=t-s.start;
const action=s.actions?.[actor.id]||(actor.talking?'talk':'idle');const motion=pose(action,t-s.start,voiceLevel);let rendered=false;if(Array.isArray(rig?.parts)&&rig.parts.length){try{const origin=s.blocking?.[actor.id]?.fromX??actor.x;articulate(motion,rig.parts,action,(actor.x-origin)*W/k,t-s.start);if(prev?.end===s.start&&prev.cast.includes(actor.id)&&t-s.start<.36){
 const oldActor=direct(prev,prev.end).actors.find(a=>a.id===actor.id),oldAction=prev.actions?.[actor.id]||(oldActor.talking?'talk':'idle'),dt=prev.end-prev.start;
 const oldTravel=(oldActor.x-(prev.blocking?.[actor.id]?.fromX??oldActor.x))*W/(H*oldActor.height/im.height);
 blendPose(articulate(pose(oldAction,dt),rig.parts,oldAction,oldTravel,dt),motion,t-s.start);
}
if(settings.actionIn!=null){
 const start=settings.actionIn,end=settings.actionOut??s.end-s.start,b=settings.blend??0;
 const weight=local<start||local>=end?0:b?Math.max(0,Math.min(1,(local-start)/b,(end-local)/b)):1;
 const idle=articulate(pose('idle',local),rig.parts,'idle',0,local);blendPose(idle,motion,weight,1);
}
if(!actor.talking&&s.speakerId)motion.head+=.035*Math.sin(t*2.1);
const matrices=resolveRig(rig.parts,motion);const layers=rig.parts.map(part=>({part,img:image(assetURL(part))}));if(layers.every(l=>l.img)){ctx.save();ctx.translate(-im.width*k/2,-im.height*k+motion.rootY*im.height*k);ctx.scale(k,k);for(const {part,img} of layers){const m=matrices[part.id];ctx.save();ctx.transform(...m);ctx.drawImage(img,-(part.pivotX||0),-(part.pivotY||0),part.width||img.width,part.height||img.height);if(character.face?.joint===part.id)drawFace(ctx,character.face,actor.talking?s.expression:'neutral',motion.blink,actor.talking?voiceLevel:0,actor.talking?mouthSize(s.visemes,t-s.start,voiceLevel):null,Math.sign((plan.actors.find(a=>actor.gazeId?a.id===actor.gazeId:a.id!==actor.id&&(a.talking||actor.talking))?.x??actor.x)-actor.x),settings.intensity??1,prev?.speakerId===actor.id?prev.expression:'neutral',prev?.end===s.start?Math.min(1,(t-s.start)/.22):1);ctx.restore()}ctx.restore();rendered=true}}catch(e){if(exporting)throw e;console.warn('Invalid rig',e)}}if(!rendered)ctx.drawImage(im,-im.width*k/2,-im.height*k+motion.rootY*im.height*k,im.width*k,im.height*k);const mouth=character.mouth;if(mouth&&actor.talking&&voiceLevel>.12){const mi=image(assetURL(mouth));if(mi)ctx.drawImage(mi,(mouth.x-.5)*im.width*k,(mouth.y-1)*im.height*k,mouth.w*im.width*k,mouth.h*im.height*k)}ctx.restore()}
paintLayers('front');ctx.restore();if(s.subtitles===false)return;const txt=s.text||'';if(!txt)return;const style=s.subtitleStyle||{};const size=Math.max(.03,Math.min(.09,style.size??.052))*W;const bottom=Math.max(.45,Math.min(.9,style.y??.84))*H;const outline=Math.max(0,Math.min(.02,style.outline??.008))*W;const background=Math.max(0,Math.min(1,style.background??.65));ctx.font='bold '+Math.round(size)+'px sans-serif';ctx.textAlign='center';ctx.lineJoin='round';ctx.fillStyle='white';ctx.strokeStyle='black';ctx.lineWidth=outline;const lines=[];let line='';for(const word of txt.split(/\s+/)){const next=line?line+' '+word:word;if(ctx.measureText(next).width>W*.82&&line){lines.push(line);line=word}else line=next}if(line)lines.push(line);const page=Math.min(Math.ceil(lines.length/3)-1,Math.floor((t-s.start)/(s.end-s.start)*Math.ceil(lines.length/3)));const visible=lines.slice(page*3,page*3+3);const spacing=size*1.3;if(background){ctx.fillStyle='rgba(0,0,0,'+background+')';const width=Math.min(W*.9,Math.max(...visible.map(l=>ctx.measureText(l).width))+size);ctx.fillRect((W-width)/2,bottom-(visible.length-1)*spacing-size,width,visible.length*spacing);ctx.fillStyle='white'}visible.forEach((l,i)=>{const y=bottom-(visible.length-1-i)*spacing;if(outline)ctx.strokeText(l,W/2,y,W*.82);ctx.fillText(l,W/2,y,W*.82)});
}
$('rigSave').onclick=guard(async()=>{const c=p.characters.find(x=>x.id===$('rigChar').value);if(!c)throw Error('Pilih karakter');const file=$('mouthFile').files[0];if(!file)throw Error('Pilih sprite mulut terbuka');const x=Number($('mouthX').value),y=Number($('mouthY').value),w=Number($('mouthW').value),h=Number($('mouthH').value);if(![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||x+w>1||y+h>1)throw Error('Koordinat mulut harus dalam gambar (0–1)');c.mouth={id:id(),src:await fileData(file),x,y,w,h};status('Mouth rig tersimpan');});
$('rigImport').onclick=guard(async()=>{const c=p.characters.find(x=>x.id===$('rigChar').value);if(!c)throw Error('Pilih karakter');const file=$('rigFile').files[0];if(!file)throw Error('Pilih JSON rig');const rig=JSON.parse(await file.text());if(!Array.isArray(rig.parts)||!rig.parts.length||rig.parts.length>32)throw Error('Rig harus memiliki 1–32 bagian');for(const part of rig.parts){if(typeof part.id!=='string'||!Number.isFinite(part.x)||!Number.isFinite(part.y)||typeof part.src!=='string'||!part.src.startsWith('data:image/'))throw Error('Bagian rig tidak valid')}resolveRig(rig.parts);if(rig.face){const f=rig.face,point=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite);if(!rig.parts.some(p=>p.id===f.joint)||!Array.isArray(f.eyes)||f.eyes.length!==2||!f.eyes.every(point)||!point(f.mouth)||!/^#[0-9a-f]{6}$/i.test(f.skin))throw Error('Titik wajah rig tidak valid')}c.rig=rig;c.face=rig.face;status('Rig diimpor');draw(Number($('seek').value))});
$('addChar').onclick=guard(()=>imageAsset('char'));$('addEnv').onclick=guard(()=>imageAsset('bg'));
$('title').oninput=()=>{p.title=$('title').value;scheduleDraft()};
$('addScene').onclick=guard(()=>{const start=p.scenes.at(-1)?.end||0,end=start+Number($('duration').value);const s={id:id(),start,end,environmentId:$('env').value,cast:Array.from($('cast').querySelectorAll('input:checked'),o=>o.value),speakerId:$('speaker').value||null,actions:Object.fromEntries(Array.from($('cast').querySelectorAll('input:checked'),o=>[o.value,o.value===$('speaker').value?'talk':$('action').value])),text:$('dialog').value,shot:$('shot').value,subtitles:$('subtitles').checked};if(!s.environmentId)throw Error('Tambahkan dan pilih lokasi dulu');if(!s.cast.length)throw Error('Centang minimal satu karakter');const next={...p,scenes:[...p.scenes,s]};const errors=validateProject(next);if(errors.length)throw Error(errors.join('\n'));p=next;render();$('seek').value=s.start;draw(s.start);status('Adegan ditambahkan')});
$('save').onclick=guard(async()=>{await saveActive();status('Tersimpan lokal')});
for(const button of ['load','recover'])$(button).onclick=guard(async()=>{const raw=await loadProject($('projects').value||'visual',button==='recover'?'previous':'projects');const v=raw&&migrateProject(raw);if(!v)throw Error('Belum ada proyek');const errors=validateProject(v);if(errors.length)throw Error(errors.join('; '));playing=false;generation++;clearCache();p=v;applySettings();p.id??=$('projects').value||'visual';if(audio){audio.pause();URL.revokeObjectURL(audio.src)}audio=p.audioBlob?new Audio(URL.createObjectURL(p.audioBlob)):null;analyser=null;render();status('Dimuat')});
$('import').onclick=guard(async()=>{const file=$('projectFile').files[0];if(file?.size>80e6)throw Error('Backup melebihi 80 MB');const raw=file?await file.text():$('json').value;if(raw.length>80e6)throw Error('Backup melebihi 80 MB');const next=parseProject(raw);for(const a of [...next.characters,...next.environments]){const old=[...p.characters,...p.environments].find(x=>x.id===a.id);if(!a.src&&old?.blob)a.blob=old.blob;if(!a.src&&!a.blob&&old?.src)a.src=old.src;}for(const t of next.tracks||[]){if(!/^data:audio\//i.test(t.src))throw Error('Klip tidak valid');t.blob=await (await fetch(t.src)).blob();delete t.src}
 const inputs=[...next.environments.flatMap(e=>e.layers||[]),...next.characters,...next.environments,...next.characters.flatMap(c=>[...(c.rig?.parts||[]),...(c.mouth?[c.mouth]:[])])];
 for(const c of next.characters)if(c.rig)resolveRig(c.rig.parts);
 for(const a of inputs){
  if(!a.blob&&!/^data:image\/(?:png|jpeg|webp|svg\+xml)[;,]/i.test(a.src||''))throw Error('Gambar harus tertanam di backup');
  const src=a.blob?URL.createObjectURL(a.blob):a.src,im=new Image();
  try{im.src=src;await im.decode()}finally{if(a.blob)URL.revokeObjectURL(src)}
 }
 if(next.audioSrc){if(!/^data:audio\//i.test(next.audioSrc))throw Error('Audio harus tertanam di backup');next.audioBlob=await (await fetch(next.audioSrc)).blob();delete next.audioSrc;next.envelope=envelope(await decode(next.audioBlob));}playing=false;generation++;next.id=id();if(audio){audio.pause();URL.revokeObjectURL(audio.src)}audio=next.audioBlob?new Audio(URL.createObjectURL(next.audioBlob)):null;analyser=null;p=next;applySettings();clearCache();render();$('projectFile').value='';status('JSON valid')});
async function portable(){const convert=async a=>{if(!a.blob)return a;const {blob,...rest}=a;return {...rest,src:await fileData(blob)}};return {...p,tracks:await Promise.all((p.tracks||[]).map(convert)),audioBlob:undefined,audioSrc:p.audioBlob?await fileData(p.audioBlob):undefined,characters:await Promise.all(p.characters.map(convert)),environments:await Promise.all(p.environments.map(convert))}}
$('backup').onclick=guard(async()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(await portable())],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='studio-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)});
$('audio').onchange=guard(async()=>{const f=$('audio').files[0];if(f){const decoded=await decode(f);const levels=envelope(decoded);if(audio){audio.pause();URL.revokeObjectURL(audio.src)}delete p.tracks;delete p.voiceByScene;p.envelope=levels;audio=new Audio(URL.createObjectURL(f));p.audioBlob=f;analyser=null;}status('Audio dimuat; simpan proyek untuk menyimpan audio')});
$('seek').oninput=()=>{epoch=performance.now()-Number($('seek').value)*1000;if(audio)audio.currentTime=Number($('seek').value);draw(Number($('seek').value))};
$('play').onclick=guard(async()=>{if(playing){playing=false;generation++;audio?.pause();return}const end=p.scenes.at(-1)?.end||0;if(!end)throw Error('Tambahkan adegan');let start=Number($('seek').value);if(start>=end)start=0;if(audio){audio.currentTime=start;await audio.play()}playing=true;const g=++generation;epoch=performance.now()-start*1000;function tick(){const frameStart=performance.now();if(!playing||g!==generation)return;const t=audio&&!audio.ended?audio.currentTime:(performance.now()-epoch)/1000;$('seek').value=Math.min(t,end);draw(Math.min(t,Math.max(0,end-.001)));if(t>=end){playing=false;audio?.pause();return}adaptPreview(performance.now()-frameStart);setTimeout(tick,Math.max(0,1000/30-(performance.now()-frameStart)))}tick()});
$('exportVideo').onclick=guard(async()=>{if(playing||exporting)throw Error('Jeda preview dahulu');const end=p.scenes.at(-1)?.end||0;if(!end)throw Error('Tambahkan adegan');if(typeof MediaRecorder==='undefined'||!canvas.captureStream)throw Error('Perekaman video tidak didukung browser');const mime=['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime)throw Error('Codec perekaman tidak tersedia');const stream=canvas.captureStream(15);let ac,source,recordAudio;try{if(p.audioBlob){ac=new AudioContext();await ac.resume();const buffer=await ac.decodeAudioData(await p.audioBlob.arrayBuffer());source=ac.createBufferSource();source.buffer=buffer;const dest=ac.createMediaStreamDestination();analyser=ac.createAnalyser();analyser.fftSize=256;source.connect(analyser);analyser.connect(dest);for(const track of dest.stream.getAudioTracks())stream.addTrack(track)}const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1200000});const chunks=[];const done=new Promise((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=()=>resolve(new Blob(chunks,{type:mime}));recorder.onerror=e=>reject(e.error||Error('Perekaman gagal'))});exporting=true;draw(0);recorder.start(500);source?.start();const start=performance.now();await new Promise(resolve=>{function tick(){const t=(performance.now()-start)/1000;draw(Math.min(t,end-.001));status('Merekam '+Math.min(100,Math.floor(t/end*100))+'%');if(t>=end)resolve();else setTimeout(tick,66)}tick()});recorder.stop();const blob=await done;const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='animation.'+(mime.includes('mp4')?'mp4':'webm');a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);status('Video direkam: '+mime)}finally{exporting=false;analyser=null;try{source?.stop()}catch{}stream.getTracks().forEach(t=>t.stop());await ac?.close()}});
$('health').onclick=guard(async()=>{const c=capabilities();if(c.videoEncoder)c.h264=(await VideoEncoder.isConfigSupported({codec:'avc1.42001f',width:720,height:1280,bitrate:2000000,framerate:30})).supported;if(c.audioEncoder)c.aac=(await AudioEncoder.isConfigSupported({codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:128000})).supported;status(JSON.stringify(c,null,2))});$('json').closest('details').addEventListener('toggle',()=>{if($('json').closest('details').open)$('json').value=JSON.stringify(p,null,2)});render();
async function decode(blob){
 const context=new OfflineAudioContext(1,1,48000);
 return context.decodeAudioData(await blob.arrayBuffer());
}
function envelope(buffer){
 const data=buffer.getChannelData(0),step=Math.round(buffer.sampleRate/50);
 const levels=[];
 for(let i=0;i<data.length;i+=step){
  let energy=0;
  for(let j=i;j<Math.min(i+step,data.length);j++)energy+=data[j]*data[j];
  const rms=Math.sqrt(energy/step);
  levels.push(rms<.008?0:Math.min(1,rms*8));
 }
 return levels;
}
$('sample').onclick=guard(async()=>{
 if((p.characters.length||p.title)&&!confirm('Buka demo dan ganti proyek aktif?'))return;
 const {sample}=await import('./sample.mjs');
 const next=await sample();
 next.envelope=envelope(await decode(next.audioBlob));
 playing=false;if(audio){audio.pause();URL.revokeObjectURL(audio.src)}
 clearCache();p=next;audio=new Audio(URL.createObjectURL(p.audioBlob));analyser=null;
 $('seek').value=0;render();status('Demo dimuat · rekaman dialog sintetis');
});
$('offline').onclick=guard(async()=>{
 const errors=validateProject(p),duration=p.scenes.at(-1)?.end;
 if(errors.length||!duration)throw Error(errors.join('; ')||'Tambahkan adegan');
 const controller=new AbortController(),sessionId=id();
 const perform=async()=>{
 const locked=[...document.querySelectorAll('button,input,textarea,select')].filter(e=>!e.disabled&&e!==$('cancelExport'));
 locked.forEach(e=>e.disabled=true);
 exporting=true;playing=false;audio?.pause();$('cancelExport').disabled=false;
 $('cancelExport').onclick=()=>controller.abort();
 try{
  await persistDraft(p,sessionId);
  const {encodeScene}=await import('../engine/offline.mjs');
  const target=document.createElement('canvas');target.width=Number($('width').value);target.height=target.width*16/9;
  let lastScene;
  async function renderExport(t){
   const scene=sceneAt(p,t);
   if(scene!==lastScene){
    const env=p.environments.find(e=>e.id===scene?.environmentId);
    const cast=p.characters.filter(c=>scene?.cast.includes(c.id));
    const needed=[...(env?[env,...(env.layers||[])]:[]),...cast.flatMap(c=>[c,...(c.rig?.parts||[]),...(c.mouth?[c.mouth]:[])])];
    const sources=new Set(needed.map(assetURL));
    for(const key of images.keys())if(!sources.has(key))images.delete(key);
    let pixels=0;
    for(const src of sources){controller.signal.throwIfAborted();if(!src)throw Error('Aset gambar hilang');image(src);const im=images.get(src);await im.decode();pixels+=im.naturalWidth*im.naturalHeight;if(pixels*4>256*1024*1024)throw Error('Memori gambar satu adegan melebihi anggaran 256 MiB. Kurangi lapisan atau ukuran aset.')}
    lastScene=scene;
   }
   draw(t,target);
  }
  let mixed=null;
  if(p.audioBlob){
   const decoded=await decode(p.audioBlob);if(!p.tracks?.length)p.envelope=envelope(decoded);
   const mix=new OfflineAudioContext(decoded.numberOfChannels,Math.ceil(duration*48000),48000);
   const source=mix.createBufferSource();source.buffer=decoded;source.connect(mix.destination);source.start();mixed=await mix.startRendering();
  }
  const {ext,blob,release}=await encodeScene({sessionId,preferred:$('format').value,canvas:target,draw:renderExport,duration,fps:Number($('fps').value),audio:mixed,signal:controller.signal,progress:status});
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='episode.'+ext;link.click();setTimeout(()=>{URL.revokeObjectURL(url);release()},30000);status('Ekspor selesai · '+ext);
 }finally{await journal(['exports'],tx=>tx.objectStore('exports').delete(sessionId)).catch(()=>{});exporting=false;locked.forEach(e=>e.disabled=false);$('cancelExport').disabled=true;draw(Number($('seek').value))}
 };
 if(navigator.locks)await navigator.locks.request(sessionId,perform);else await perform();
});
async function refreshProjects(selected){
 const keys=await projectKeys();
 const items=[];
 for(const key of keys){const item=await loadProject(key);items.push({id:key,name:item.title||'Tanpa judul'})}
 option($('assetProject'),items);option($('projects'),items);if(selected)$('projects').value=selected;
}
function applySettings(){for(const key of ['width','fps','format'])$(key).value=p.exportSettings[key]}
async function saveActive(){
 p=migrateProject(p);p.exportSettings={width:Number($('width').value),fps:Number($('fps').value),format:$('format').value};
 p.id??=id();p.createdAt??=new Date().toISOString();p.modifiedAt=new Date().toISOString();
 try{await storeProject(p.id,p)}catch(e){throw Error('Simpan gagal. Proyek aktif tersedia untuk Backup JSON. '+e.message)}await refreshProjects(p.id);
}
$('newProject').onclick=guard(()=>{
 if(!confirm('Ganti proyek aktif dengan proyek kosong?'))return;
 playing=false;generation++;if(audio){audio.pause();URL.revokeObjectURL(audio.src);audio=null}
 clearCache();p=newProject();render();status('Proyek baru');
});
$('duplicate').onclick=guard(async()=>{const copy={...p,id:id(),title:(p.title||'Proyek')+' (salinan)',createdAt:new Date().toISOString()};await storeProject(copy.id,copy);p=copy;await refreshProjects(copy.id);render();status('Salinan tersimpan')});
$('deleteProject').onclick=guard(async()=>{const key=$('projects').value;if(key&&confirm('Hapus proyek terpilih dari perangkat?')){await removeProject(key);await refreshProjects();status('Proyek terhapus dari penyimpanan')}});
refreshProjects().catch(e=>status(e.message));
const editor=document.createElement('details');$('uploadHelp').before(editor);
const refreshEditor=setupEditor({panel:editor,character:()=>p.characters.find(c=>c.id===$('rigChar').value),assetURL,guard,drawScene:()=>{draw(Number($('seek').value));scheduleDraft()}});
$('rigChar').addEventListener('change',guard(refreshEditor));
$('addTrack').onclick=guard(async()=>{
 const scene=p.scenes.find(s=>s.id===$('trackScene').value),file=$('trackFile').files[0],kind=$('trackKind').value;
 if(!scene||!file||file.size>48e6)throw Error('Pilih adegan dan audio hingga 48 MB');
 if(kind==='voice'&&!scene.speakerId)throw Error('Adegan memerlukan pembicara');
 const offset=Number($('trackOffset').value),trim=Number($('trackTrim').value),volume=Number($('trackGain').value);
 const decoded=await decode(file),length=scene.end-scene.start;
 if(!(offset>=0&&offset<length&&trim>=0&&trim<decoded.duration&&volume>=0&&volume<=1))throw Error('Periksa waktu dan volume');
 const duration=p.scenes.at(-1).end;if(duration>300)throw Error('Mixer perangkat dibatasi 5 menit');
 const tracks=(p.tracks||[]).filter(t=>t.sceneId!==scene.id||t.kind!==kind);
 if(!p.tracks&&p.audioBlob){
  if(!confirm('Ganti rekaman episode dengan klip per adegan?'))return;
 }
 tracks.push({sceneId:scene.id,kind,blob:file,start:scene.start+offset,end:scene.end,trim,volume});
 const mixed=waveBlob(await mixTracks(tracks,duration,decode));
 const levels={...p.voiceByScene};
 if(kind==='voice'){const samples=envelope(decoded);levels[scene.id]=Array.from({length:Math.ceil(length*50)},(_,i)=>i/50<offset?0:(samples[Math.floor((trim+i/50-offset)*50)]||0)*volume)}
 playing=false;generation++;if(audio){audio.pause();URL.revokeObjectURL(audio.src)}
 p.tracks=tracks;p.voiceByScene=levels;p.audioBlob=mixed;p.envelope=[];audio=new Audio(URL.createObjectURL(mixed));status('Klip terpasang · '+file.name);
});
function editFields(){
 const s=p.scenes.find(s=>s.id===$('editScene').value);if(!s)return;
 for(const [field,value] of Object.entries({subtitleSize:(s.subtitleStyle?.size??.052)*100,subtitleY:(s.subtitleStyle?.y??.84)*100,subtitleOutline:(s.subtitleStyle?.outline??.008)*100,subtitleBackground:(s.subtitleStyle?.background??.65)*100}))$(field).value=value;
 option($('blockActor'),p.characters.filter(c=>s.cast.includes(c.id)));blockFields();cameraFields(s);$('expression').value=s.expression||'neutral';$('editDuration').value=s.end-s.start;$('editText').value=s.text||'';$('editShot').value=s.shot||'auto';
 option($('editSpeaker'),[{id:'',name:'Tanpa dialog'},...p.characters.filter(c=>s.cast.includes(c.id))]);$('editSpeaker').value=s.speakerId||'';
 const c=$('waveform'),g=c.getContext('2d');g.fillStyle='#181a1e';g.fillRect(0,0,c.width,c.height);g.fillStyle='#dbb967';
 for(let x=0;x<c.width;x++){const t=s.start+x/c.width*(s.end-s.start),v=p.voiceByScene?.[s.id]?.[Math.floor((t-s.start)*50)]??p.envelope?.[Math.floor(t*50)]??0;g.fillRect(x,50-48*v,1,Math.max(1,96*v))}
}
$('editScene').onchange=editFields;
for(const action of ['applyScene','copyScene','raiseScene','lowerScene','splitScene'])$(action).onclick=guard(async()=>{
 const scenes=p.scenes.map(s=>({...s})),i=scenes.findIndex(s=>s.id===$('editScene').value),s=scenes[i];if(!s)throw Error('Pilih adegan');
 const duration=Number($('editDuration').value);
 if(!(duration>=.1&&Number.isFinite(duration)))throw Error('Durasi tidak valid');
 const origins=new Map(scenes.map(scene=>[scene.id,{id:scene.id,offset:0}]));
 if(action==='splitScene'){
  const cut=Number($('splitOffset').value);
  if(!(cut>0&&cut<s.end-s.start))throw Error('Titik potong harus di dalam adegan');
  const second={...s,id:id(),start:s.start+cut};
  second.cameraKeys=trimCameraKeys(s.cameraKeys,cut,s.end-s.start);
  s.cameraKeys=trimCameraKeys(s.cameraKeys,0,cut);
  s.end=second.start;
  if(s.visemes){second.visemes=s.visemes.filter(v=>v.end>cut).map(v=>({...v,start:Math.max(0,v.start-cut),end:v.end-cut}));s.visemes=s.visemes.filter(v=>v.start<cut).map(v=>({...v,end:Math.min(cut,v.end)}))}
  scenes.splice(i+1,0,second);origins.set(second.id,{id:s.id,offset:cut})
 }
 if(action==='lowerScene'&&i<scenes.length-1)[scenes[i+1],scenes[i]]=[s,scenes[i+1]];
 if(action==='applyScene'){const values=['subtitleSize','subtitleY','subtitleOutline','subtitleBackground'].map(k=>Number($(k).value));if(!values.every(Number.isFinite)||values[0]<3||values[0]>9||values[1]<45||values[1]>90||values[2]<0||values[2]>2||values[3]<0||values[3]>100)throw Error('Periksa pengaturan subtitle');s.subtitleStyle={size:values[0]/100,y:values[1]/100,outline:values[2]/100,background:values[3]/100};s.cameraKeys=trimCameraKeys(s.cameraKeys,0,duration);s.end=s.start+duration;s.speakerId=$('editSpeaker').value||null;s.transition=Number($('transition').value);s.expression=$('expression').value;s.text=$('editText').value;s.shot=$('editShot').value}
 if(action==='copyScene'){const copy={...s,id:id()};scenes.splice(i+1,0,copy);origins.set(copy.id,{id:s.id,offset:0})}
 if(action==='raiseScene'&&i>0)[scenes[i-1],scenes[i]]=[s,scenes[i-1]];
 let time=0;for(const scene of scenes){const length=scene.end-scene.start;scene.start=time;time+=length;scene.end=time}
 const errors=validateProject({...p,scenes});if(errors.length)throw Error(errors.join('; '));if(p.tracks?.length){
  const tracks=[],levels={};
  for(const scene of scenes){
   const origin=origins.get(scene.id),old=p.scenes.find(a=>a.id===origin.id),start=old.start+origin.offset;
   if(p.voiceByScene?.[old.id])levels[scene.id]=p.voiceByScene[old.id].slice(Math.floor(origin.offset*50),Math.ceil((origin.offset+scene.end-scene.start)*50));
   for(const clip of p.tracks.filter(c=>c.sceneId===old.id)){
    const from=Math.max(start,clip.start),to=Math.min(start+scene.end-scene.start,clip.end);
    if(to>from)tracks.push({...clip,sceneId:scene.id,start:scene.start+from-start,end:scene.start+to-start,trim:clip.trim+from-clip.start});
   }
  }
  const blob=waveBlob(await mixTracks(tracks,time,decode));playing=false;generation++;if(audio){audio.pause();URL.revokeObjectURL(audio.src)}
  audio=new Audio(URL.createObjectURL(blob));Object.assign(p,{tracks,voiceByScene:levels,audioBlob:blob});
 }
 p.scenes=scenes;render();status('Timeline diperbarui');
});
function drawFace(g,face,expression='neutral',blink,voice,shape,gaze=0,intensity=1,previous='neutral',progress=1){
 const slopes={neutral:0,happy:-1,sad:2,angry:-3,confused:3,surprised:0,nervous:2,tired:1,annoyed:-2,embarrassed:2,deadpan:0};
 const slope=((slopes[previous]??0)*(1-progress)+(slopes[expression]??0)*progress)*intensity;
 for(const [x,y] of face.eyes){
  g.fillStyle=face.skin;g.fillRect(x-6,y-7,12,12);
  g.fillStyle='#302530';g.fillRect(x-2+gaze*1.8,y,4,blink||expression==='deadpan'?1:3);
  g.beginPath();g.moveTo(x-4,y-3);g.lineTo(x+4,y-3+Math.sign(x)*slope);g.strokeStyle='#302530';g.lineWidth=1.5;g.stroke();
 }
 const [x,y]=face.mouth;g.fillStyle=face.skin;g.fillRect(x-9,y-4,18,11);g.fillStyle='#512932';
 g.beginPath();const size=shape||[5,Math.max(.65,voice*5)];g.ellipse(x,y+1,...size,0,0,2*Math.PI);g.fill();
}
for(const mode of ['cueAdd','cueImport'])$(mode).onclick=guard(async()=>{
 const s=p.scenes.find(s=>s.id===$('editScene').value);if(!s?.speakerId)throw Error('Pilih adegan dialog');
 let cues;
 if(mode==='cueImport'){const f=$('cueFile').files[0];if(!f||f.size>1e6)throw Error('Pilih JSON hingga 1 MB');cues=JSON.parse(await f.text())}
 else cues=[...(s.visemes||[]),{start:Number($('cueStart').value),end:Number($('cueEnd').value),shape:$('cueShape').value}].sort((a,b)=>a.start-b.start);
 s.visemes=alignment(cues,s.end-s.start);status(s.visemes.length+' viseme tersimpan');draw(Number($('seek').value));
});
$('layerAdd').onclick=guard(async()=>{
 const env=p.environments.find(e=>e.id===$('layerEnv').value),file=$('layerFile').files[0];
 if(!env||!file||!['image/webp','image/png'].includes(file.type)||file.size>8e6)throw Error('Pilih lokasi dan gambar hingga 8 MB');
 const x=Number($('layerX').value),y=Number($('layerY').value),w=Number($('layerW').value);
 if(![x,y,w].every(Number.isFinite)||w<=0||w>4)throw Error('Ukuran atau posisi tidak valid');
 const bitmap=await createImageBitmap(file);bitmap.close();
 (env.layers??=[]).push({id:id(),name:file.name,src:await fileData(file),x,y,w,depth:$('layerDepth').value});
 render();status('Lapisan tersimpan');
});
function blockFields(){
 const scene=p.scenes.find(s=>s.id===$('editScene').value),key=$('blockActor').value;if(!scene||!key)return;
 const actor=direct(scene,scene.end).actors.find(a=>a.id===key);if(!actor)return;
 const block=scene.blocking?.[key]||{};
 option($('gazeTarget'),[{id:'',name:'Otomatis'},...p.characters.filter(c=>scene.cast.includes(c.id)&&c.id!==key)]);$('gazeTarget').value=block.gazeId||'';
 for(const [field,value] of Object.entries({rotation:block.rotation??0,depth:block.depth??actor.y,intensity:block.intensity??1,actionIn:block.actionIn??0,actionOut:block.actionOut??scene.end-scene.start,blend:block.blend??0}))$(field).value=value;
 $('fromX').value=block.fromX??actor.x;$('toX').value=actor.x;$('ground').value=block.y??.86;
 $('actorHeight').value=actor.height;$('blockAction').value=scene.actions?.[key]||'idle';
}
$('blockActor').onchange=blockFields;
$('applyBlock').onclick=guard(()=>{
 const scene=p.scenes.find(s=>s.id===$('editScene').value),key=$('blockActor').value;if(!scene||!key)throw Error('Pilih pemain');
 const [fromX,x,y,height]=['fromX','toX','ground','actorHeight'].map(k=>Number($(k).value));
 if(![fromX,x,y,height].every(Number.isFinite)||height<=0||height>2)throw Error('Blocking tidak valid');
 const extra=Object.fromEntries(['rotation','depth','intensity','actionIn','actionOut','blend'].map(k=>[k,Number($(k).value)]));
 if(!Object.values(extra).every(Number.isFinite)||extra.actionIn<0||extra.actionOut<=extra.actionIn||extra.actionOut>scene.end-scene.start||extra.blend<0||extra.blend>2)throw Error('Periksa waktu aksi dan baur');
 (scene.blocking??={})[key]={...scene.blocking?.[key],fromX,x,y,height,...extra,gazeId:$('gazeTarget').value};(scene.actions??={})[key]=$('blockAction').value;render();status('Blocking tersimpan');
});
let libraryItems=[];
$('assetProject').onchange=()=>{libraryItems=[];$('assetChoice').replaceChildren()};
$('browseAssets').onclick=guard(async()=>{
 const source=await loadProject($('assetProject').value);if(!source)throw Error('Pilih proyek tersimpan');
 libraryItems=['characters','environments'].flatMap(group=>source[group].map(asset=>({group,asset})));
 option($('assetChoice'),libraryItems.map(({asset},i)=>({name:asset.name,id:String(i)})));
});
$('reuseAsset').onclick=guard(()=>{
 const item=libraryItems[Number($('assetChoice').value)];if(!item)throw Error('Pilih aset sumber');
 const copy=structuredClone(item.asset);copy.id=id();if(copy.mouth)copy.mouth.id=id();for(const l of copy.layers||[])l.id=id();
 p[item.group].push(copy);render();status('Aset disalin: '+copy.name);
});
function timelineWindow(){
 const total=p.scenes.at(-1)?.end||0,span=total/Number($('timelineZoom').value);
 const t=Math.max(0,Math.min(total,Number($('timelineTime').value)||0));
 return {total,t,span,start:Math.min(Math.max(0,total-span),span*Math.floor(t/(span||1)))};
}
function paintTimeline(){
 const canvas=$('lanes'),g=canvas.getContext('2d'),{total,t,start,span}=timelineWindow(),label=110,w=canvas.width-label;
 g.fillStyle='#17191d';g.fillRect(0,0,canvas.width,canvas.height);
 const rows=['Adegan','Aksi','Ekspresi','Dialog','Musik','Efek','Kamera','Subtitle'];
 const colors=['#557b9a','#815d8d','#497867','#955948','#3d697a','#805747','#546481','#656047'];
 function clip(row,from,to,title){
  const x=label+Math.max(0,(from-start)/(span||1))*w,end=label+Math.min(1,(to-start)/(span||1))*w;if(end<=x)return;
  g.fillStyle=colors[row];g.fillRect(x,row*32+2,end-x-1,28);g.save();g.beginPath();g.rect(x,row*32,end-x,32);g.clip();g.fillStyle='white';g.fillText(title,x+3,row*32+21);g.restore();
 }
 g.font='15px system-ui';
 rows.forEach((name,i)=>{g.fillStyle='#eee';g.fillText(name,6,i*32+21)});
 for(const [i,s] of p.scenes.entries()){
  for(const [row,name] of [[0,'#'+(i+1)],[1,Object.values(s.actions||{}).join('/')],[2,s.expression],[6,s.shot],[7,s.subtitles!==false&&s.text]])if(name)clip(row,s.start,s.end,name);
  if(!p.tracks?.length&&s.speakerId)clip(3,s.start,s.end,p.characters.find(c=>c.id===s.speakerId)?.name||'Dialog');
 }
 for(const tr of p.tracks||[])clip(({voice:3,music:4,sfx:5})[tr.kind],tr.start,tr.end,tr.kind);
 g.fillStyle='#ffcf64';g.fillRect(label+w*(t-start)/(span||1),0,2,256);$('timelineReadout').textContent=t.toFixed(2)+' / '+total.toFixed(2)+' s';
}
function seekTimeline(value){
 const {total}=timelineWindow();const time=Math.max(0,Math.min(total,value));$('timelineTime').value=time.toFixed(2);$('seek').value=time;$('seek').dispatchEvent(new Event('input'));
 const scene=sceneAt(p,time);if(scene){$('editScene').value=scene.id;editFields()}paintTimeline();
}
$('timelineZoom').onchange=paintTimeline;$('timelineTime').onchange=()=>seekTimeline(Number($('timelineTime').value)||0);
$('lanes').onclick=e=>{const {start,span}=timelineWindow(),box=e.currentTarget.getBoundingClientRect();seekTimeline(start+span*Math.max(0,((e.clientX-box.left)/box.width*640-110)/530))};
$('removeTrack').onclick=guard(async()=>{
 const sceneId=$('trackScene').value,kind=$('trackKind').value,tracks=(p.tracks||[]).filter(tr=>tr.sceneId!==sceneId||tr.kind!==kind);
 if(tracks.length===(p.tracks?.length||0))throw Error('Tidak ada klip pada trek ini');
 if(!confirm('Lepas klip ini?'))return;
 const blob=waveBlob(await mixTracks(tracks,p.scenes.at(-1).end,decode));
 playing=false;generation++;if(audio){audio.pause();URL.revokeObjectURL(audio.src)}audio=new Audio(URL.createObjectURL(blob));p.audioBlob=blob;p.tracks=tracks;if(kind==='voice')delete p.voiceByScene[sceneId];render();status('Klip dilepas');
});
function scheduleDraft(){
 const project=p;project.id??=id();clearTimeout(draftTimers.get(project.id));
 $('autoStatus').textContent='Draf menunggu penyimpanan…';
 draftTimers.set(project.id,setTimeout(()=>persistDraft(project).catch(draftError),300));
}
function draftError(e){$('autoStatus').textContent='Draf gagal disimpan ('+e.name+'). Unduh Backup JSON sebelum menutup.'}
async function persistDraft(project,sessionId){
 project.id??=id();clearTimeout(draftTimers.get(project.id));draftTimers.delete(project.id);
 const key=draftSession+'/'+project.id,time=Date.now();
 const snapshot={...project,modifiedAt:new Date(time).toISOString()};
 if(project===p)snapshot.exportSettings={width:Number($('width').value),fps:Number($('fps').value),format:$('format').value};
 await journal(['drafts','draftIndex','exports'],tx=>{
  tx.objectStore('drafts').put(snapshot,key);
  tx.objectStore('draftIndex').put({id:key,name:project.title||'Tanpa judul',time},key);
  if(sessionId)tx.objectStore('exports').put({key,sessionId},sessionId);
 });
 if(p===project)$('autoStatus').textContent='Draf tersimpan · '+new Date(time).toLocaleTimeString();
 await listDrafts();
}
async function listDrafts(){
 const drafts=await draftIndex();option($('draft'),drafts.map(d=>({...d,name:d.name+' · '+new Date(d.time).toLocaleString()})));
 return drafts;
}
const interrupted=new Map();
async function handleInterruptions(){
 const drafts=await listDrafts();if(drafts.length)$('autoStatus').textContent='Draf tersedia di Proyek.';
 const db=await (await import('../engine/storage.mjs')).openStore();
 let records;
 try{records=await new Promise((ok,fail)=>{const r=db.transaction('exports').objectStore('exports').getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)})}finally{db.close()}
 for(const record of records){
  if(!navigator.locks)continue;
  await navigator.locks.request(record.sessionId,{ifAvailable:true},async lock=>{
   if(!lock)return;
   const dir=await navigator.storage?.getDirectory?.();if(dir)await dir.removeEntry('episode-'+record.sessionId+'.tmp').catch(e=>{if(e.name!=='NotFoundError')throw e});
   interrupted.set(record.sessionId,record.key);$('draft').value=record.key;$('autoStatus').textContent='Ekspor terputus. Pulihkan draf di Proyek, lalu ekspor dari awal.';
  });
 }
}
$('restoreDraft').onclick=guard(async()=>{
 const key=$('draft').value,raw=await loadProject(key,'drafts');if(!raw)throw Error('Draf tidak tersedia');
 if((p.title||p.characters.length)&&!confirm('Pulihkan draf sebagai proyek aktif?'))return;
 const next=migrateProject(raw);playing=false;generation++;if(audio){audio.pause();URL.revokeObjectURL(audio.src)}
 clearCache();p=next;audio=p.audioBlob?new Audio(URL.createObjectURL(p.audioBlob)):null;analyser=null;applySettings();render();status('Draf dipulihkan');
 for(const [sessionId,draft] of interrupted)if(draft===key){await journal(['exports'],tx=>tx.objectStore('exports').delete(sessionId));interrupted.delete(sessionId)}
});
for(const key of ['width','fps','format'])$(key).addEventListener('change',scheduleDraft);
handleInterruptions().catch(draftError);
$('deleteDraft').onclick=guard(async()=>{
 const key=$('draft').value;if(!key||!confirm('Hapus draf ini dari perangkat?'))return;
 await journal(['drafts','draftIndex','exports'],tx=>{
  tx.objectStore('drafts').delete(key);tx.objectStore('draftIndex').delete(key);
  for(const [sessionId,draft] of interrupted)if(draft===key)tx.objectStore('exports').delete(sessionId);
 });
 await listDrafts();status('Draf dihapus');
});
function cameraFields(scene){
 const keys=scene.cameraKeys||[];
 option($('cameraList'),[{id:'',name:'Titik baru'},...keys.map(k=>({id:String(k.time),name:k.time+' s'}))]);
 const key=keys.find(k=>String(k.time)===$('cameraList').value)||{time:0,cx:.5,cy:.5,zoom:1};
 for(const [field,v] of Object.entries({cameraTime:key.time,cameraX:key.cx,cameraY:key.cy,cameraZoom:key.zoom,transition:scene.transition??.45}))$(field).value=v;
}
$('cameraList').onchange=()=>cameraFields(p.scenes.find(s=>s.id===$('editScene').value));
for(const command of ['cameraSet','cameraDelete'])$(command).onclick=guard(()=>{
 const scene=p.scenes.find(s=>s.id===$('editScene').value);if(!scene)throw Error('Pilih adegan');
 const [time,cx,cy,zoom]=['cameraTime','cameraX','cameraY','cameraZoom'].map(k=>Number($(k).value));
 if(!(time>=0&&time<=scene.end-scene.start&&cx>=0&&cx<=1&&cy>=0&&cy<=1&&zoom>=1&&zoom<=3))throw Error('Waktu, pusat atau zoom tidak valid');
 const selected=$('cameraList').value;scene.cameraKeys=(scene.cameraKeys||[]).filter(k=>String(k.time)!==selected&&(command==='cameraDelete'||k.time!==time));
 if(command==='cameraSet')scene.cameraKeys.push({time,cx,cy,zoom});scene.cameraKeys.sort((a,b)=>a.time-b.time);cameraFields(scene);draw(Number($('seek').value));status('Kamera diperbarui');
});
let slowPreview=0;
function setPreview(width){canvas.width=width;canvas.height=width*16/9}
function adaptPreview(ms){
 if($('previewQuality').value!=='auto')return;
 slowPreview=ms>30?slowPreview+1:Math.max(0,slowPreview-1);
 if(slowPreview>=4&&canvas.width>180){setPreview(canvas.width===360?270:180);slowPreview=0}
}
$('previewQuality').onchange=()=>{slowPreview=0;setPreview(Number($('previewQuality').value)||360);draw(Number($('seek').value))};




