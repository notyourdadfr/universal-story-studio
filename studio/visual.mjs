import {alignment,shapeAt} from '../engine/alignment.mjs';
import {mixTracks,waveBlob} from '../engine/mixer.mjs';
import {setupEditor} from './rig-editor.mjs';
import {pose,resolveRig} from '../engine/rig.mjs';
import {direct} from '../engine/director.mjs';
import {validateProject} from '../engine/core.mjs';
import {newProject,parseProject,sceneAt,capabilities} from '../engine/project.mjs';
import {storeProject,loadProject,projectKeys,removeProject} from '../engine/storage.mjs';
const $=id=>document.getElementById(id);let exporting=false;let analyser=null,audioContext=null,voiceLevel=0;let p=newProject(),audio=null,playing=false,epoch=0,images=new Map(),urls=new Map(),generation=0;
const canvas=$('stage'),ctx=canvas.getContext('2d');
const id=()=>crypto.randomUUID();const status=t=>$('status').textContent=t;
function guard(fn){return async(ev)=>{const b=ev?.currentTarget;if(b)b.disabled=true;try{await fn(ev)}catch(e){status('Gagal: '+e.message)}finally{if(b)b.disabled=false}}}
function option(select,items){const old=select.value;select.replaceChildren(...items.map(x=>new Option(x.name,x.id)));if(items.some(x=>x.id===old))select.value=old}
function render(){ option($('layerEnv'),p.environments);option($('editScene'),p.scenes.map((s,i)=>({id:s.id,name:(i+1)+'. '+(s.text||'Adegan')})));editFields();option($('trackScene'),p.scenes.map((s,i)=>({id:s.id,name:(i+1)+'. '+(s.text||s.id)}))); $('title').value=p.title;option($('env'),p.environments);option($('rigChar'),p.characters);const selected=new Set(Array.from($('cast').querySelectorAll('input:checked'),x=>x.value));$('cast').replaceChildren(...p.characters.map(c=>{const l=document.createElement('label'),b=document.createElement('input');b.type='checkbox';b.value=c.id;b.checked=selected.has(c.id);l.append(b,document.createTextNode(' '+c.name));return l}));option($('speaker'),[{id:'',name:'Tanpa dialog'},...p.characters]);$('list').replaceChildren(...p.scenes.map(s=>{const d=document.createElement('div');d.textContent=s.start+'–'+s.end+'s | '+(p.environments.find(e=>e.id===s.environmentId)?.name||'?')+' | '+(s.text||'');const b=document.createElement('button');b.textContent='Hapus';b.onclick=()=>{if(!confirm('Hapus adegan ini?'))return;p.scenes=p.scenes.filter(x=>x.id!==s.id);render()};d.append(b);return d}));$('assets').replaceChildren(...[...p.characters.map(x=>({...x,kind:'Karakter'})),...p.environments.map(x=>({...x,kind:'Lokasi'}))].map(x=>{const d=document.createElement('div'),im=document.createElement('img');im.loading='lazy';im.src=assetURL(x)||'';im.style.cssText='width:56px;height:56px;object-fit:contain;vertical-align:middle;margin:6px';d.append(im,document.createTextNode(x.kind+': '+x.name));return d}));if($('json').closest('details')?.open)$('json').value=JSON.stringify(p,(k,v)=>k==='blob'||k==='audioBlob'?undefined:v,2);$('seek').max=p.scenes.at(-1)?.end||0;draw(Number($('seek').value))}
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
function assetURL(a){if(!a)return null;if(a.blob instanceof Blob){if(!urls.has(a.id))urls.set(a.id,URL.createObjectURL(a.blob));return urls.get(a.id)}return a.src||null}function clearCache(){for(const u of urls.values())URL.revokeObjectURL(u);urls.clear();images.clear()}function image(src){if(!src)return null;if(!images.has(src)){const im=new Image();im.onload=()=>{if(!playing&&!exporting)requestAnimationFrame(()=>draw(Number($('seek').value)))};im.src=src;images.set(src,im);if(images.size>40)images.delete(images.keys().next().value)}const im=images.get(src);return im.complete&&im.naturalWidth?im:null}
function draw(t,target=canvas){
const canvas=target,ctx=canvas.getContext("2d");
const W=canvas.width,H=canvas.height;ctx.fillStyle='#17191d';ctx.fillRect(0,0,W,H);const s=sceneAt(p,t);if(!s)return;
const plan=direct(s,t);voiceLevel=p.voiceByScene?.[s.id]?.[Math.floor((t-s.start)*50)]??p.envelope?.[Math.floor(t*50)]??0;ctx.save();ctx.translate(W/2,H/2);ctx.scale(plan.zoom,plan.zoom);ctx.translate(-plan.cx*W,-plan.cy*H);
const bg=image(assetURL(p.environments.find(e=>e.id===s.environmentId)));if(bg){const k=Math.max(W/bg.width,H/bg.height);ctx.drawImage(bg,(W-bg.width*k)/2,(H-bg.height*k)/2,bg.width*k,bg.height*k)}
const layers=p.environments.find(e=>e.id===s.environmentId)?.layers||[];
function paintLayers(depth){for(const layer of layers){if(layer.depth!==depth)continue;const bitmap=image(assetURL(layer));if(bitmap)ctx.drawImage(bitmap,layer.x*W,layer.y*H,layer.w*W,layer.w*W*bitmap.height/bitmap.width)}}
paintLayers('back');
for(const actor of [...plan.actors].sort((a,b)=>a.y-b.y)){const character=p.characters.find(c=>c.id===actor.id);const im=image(assetURL(character));if(!im)continue;const k=H*actor.height/im.height;ctx.save();ctx.translate(actor.x*W,actor.y*H);ctx.rotate(actor.angle);ctx.scale(1,actor.scaleY);const rig=character.rig;const action=s.actions?.[actor.id]||(actor.talking?'talk':'idle');const motion=pose(action,t-s.start,voiceLevel);let rendered=false;if(Array.isArray(rig?.parts)&&rig.parts.length){try{const matrices=resolveRig(rig.parts,motion);const layers=rig.parts.map(part=>({part,img:image(assetURL(part))}));if(layers.every(l=>l.img)){ctx.save();ctx.translate(-im.width*k/2,-im.height*k+motion.rootY*im.height*k);ctx.scale(k,k);for(const {part,img} of layers){const m=matrices[part.id];ctx.save();ctx.transform(...m);ctx.drawImage(img,-(part.pivotX||0),-(part.pivotY||0),part.width||img.width,part.height||img.height);if(character.face?.joint===part.id)drawFace(ctx,character.face,actor.talking?s.expression:'neutral',motion.blink,actor.talking?voiceLevel:0,actor.talking?shapeAt(s.visemes,t-s.start):null);ctx.restore()}ctx.restore();rendered=true}}catch(e){console.warn('Invalid rig',e)}}if(!rendered)ctx.drawImage(im,-im.width*k/2,-im.height*k+motion.rootY*im.height*k,im.width*k,im.height*k);const mouth=character.mouth;if(mouth&&actor.talking&&voiceLevel>.12){const mi=image(assetURL(mouth));if(mi)ctx.drawImage(mi,(mouth.x-.5)*im.width*k,(mouth.y-1)*im.height*k,mouth.w*im.width*k,mouth.h*im.height*k)}ctx.restore()}
paintLayers('front');ctx.restore();if(s.subtitles===false)return;const txt=s.text||'';if(!txt)return;ctx.font='bold '+Math.round(W*.043)+'px sans-serif';ctx.textAlign='center';ctx.lineJoin='round';ctx.fillStyle='white';ctx.strokeStyle='black';ctx.lineWidth=4;const lines=[];let line='';for(const word of txt.split(/\s+/)){const next=line?line+' '+word:word;if(ctx.measureText(next).width>W*.86&&line){lines.push(line);line=word}else line=next}if(line)lines.push(line);const page=Math.min(Math.ceil(lines.length/3)-1,Math.floor((t-s.start)/(s.end-s.start)*Math.ceil(lines.length/3)));const visible=lines.slice(page*3,page*3+3);visible.forEach((l,i)=>{const y=H*.91-(visible.length-1-i)*W*.055;ctx.strokeText(l,W/2,y,W*.9);ctx.fillText(l,W/2,y,W*.9)});
}
$('rigSave').onclick=guard(async()=>{const c=p.characters.find(x=>x.id===$('rigChar').value);if(!c)throw Error('Pilih karakter');const file=$('mouthFile').files[0];if(!file)throw Error('Pilih sprite mulut terbuka');const x=Number($('mouthX').value),y=Number($('mouthY').value),w=Number($('mouthW').value),h=Number($('mouthH').value);if(![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||x+w>1||y+h>1)throw Error('Koordinat mulut harus dalam gambar (0–1)');c.mouth={id:id(),src:await fileData(file),x,y,w,h};status('Mouth rig tersimpan');});
$('rigImport').onclick=guard(async()=>{const c=p.characters.find(x=>x.id===$('rigChar').value);if(!c)throw Error('Pilih karakter');const file=$('rigFile').files[0];if(!file)throw Error('Pilih JSON rig');const rig=JSON.parse(await file.text());if(!Array.isArray(rig.parts)||!rig.parts.length||rig.parts.length>32)throw Error('Rig harus memiliki 1–32 bagian');for(const part of rig.parts){if(typeof part.id!=='string'||!Number.isFinite(part.x)||!Number.isFinite(part.y)||typeof part.src!=='string'||!part.src.startsWith('data:image/'))throw Error('Bagian rig tidak valid')}resolveRig(rig.parts);c.rig=rig;status('Rig diimpor');draw(Number($('seek').value))});
$('addChar').onclick=guard(()=>imageAsset('char'));$('addEnv').onclick=guard(()=>imageAsset('bg'));
$('title').oninput=()=>{p.title=$('title').value};
$('addScene').onclick=guard(()=>{const start=p.scenes.at(-1)?.end||0,end=start+Number($('duration').value);const s={id:id(),start,end,environmentId:$('env').value,cast:Array.from($('cast').querySelectorAll('input:checked'),o=>o.value),speakerId:$('speaker').value||null,actions:Object.fromEntries(Array.from($('cast').querySelectorAll('input:checked'),o=>[o.value,o.value===$('speaker').value?'talk':$('action').value])),text:$('dialog').value,shot:$('shot').value,subtitles:$('subtitles').checked};if(!s.environmentId)throw Error('Tambahkan dan pilih lokasi dulu');if(!s.cast.length)throw Error('Centang minimal satu karakter');const next={...p,scenes:[...p.scenes,s]};const errors=validateProject(next);if(errors.length)throw Error(errors.join('\n'));p=next;render();$('seek').value=s.start;draw(s.start);status('Adegan ditambahkan')});
$('save').onclick=guard(async()=>{await saveActive();status('Tersimpan lokal')});
$('load').onclick=guard(async()=>{const v=await loadProject($('projects').value||'visual');if(!v)throw Error('Belum ada proyek');const errors=validateProject(v);if(errors.length)throw Error(errors.join('; '));playing=false;generation++;clearCache();p=v;p.id??=$('projects').value||'visual';if(audio){audio.pause();URL.revokeObjectURL(audio.src)}audio=p.audioBlob?new Audio(URL.createObjectURL(p.audioBlob)):null;analyser=null;render();status('Dimuat')});
$('import').onclick=guard(async()=>{const raw=$('json').value;if(raw.length>80e6)throw Error('Backup melebihi 80 MB');const next=parseProject(raw);for(const a of [...next.characters,...next.environments]){const old=[...p.characters,...p.environments].find(x=>x.id===a.id);if(!a.src&&old?.blob)a.blob=old.blob;if(!a.src&&!a.blob&&old?.src)a.src=old.src;}for(const t of next.tracks||[]){if(!/^data:audio\//i.test(t.src))throw Error('Klip tidak valid');t.blob=await (await fetch(t.src)).blob();delete t.src}
 const inputs=[...next.environments.flatMap(e=>e.layers||[]),...next.characters,...next.environments,...next.characters.flatMap(c=>[...(c.rig?.parts||[]),...(c.mouth?[c.mouth]:[])])];
 for(const c of next.characters)if(c.rig)resolveRig(c.rig.parts);
 for(const a of inputs){
  if(!a.blob&&!/^data:image\/(?:png|jpeg|webp|svg\+xml)[;,]/i.test(a.src||''))throw Error('Gambar harus tertanam di backup');
  const src=a.blob?URL.createObjectURL(a.blob):a.src,im=new Image();
  try{im.src=src;await im.decode()}finally{if(a.blob)URL.revokeObjectURL(src)}
 }
 if(next.audioSrc){if(!/^data:audio\//i.test(next.audioSrc))throw Error('Audio harus tertanam di backup');next.audioBlob=await (await fetch(next.audioSrc)).blob();delete next.audioSrc;next.envelope=envelope(await decode(next.audioBlob));}playing=false;generation++;next.id=id();if(audio){audio.pause();URL.revokeObjectURL(audio.src)}audio=next.audioBlob?new Audio(URL.createObjectURL(next.audioBlob)):null;analyser=null;p=next;clearCache();render();status('JSON valid')});
async function portable(){const convert=async a=>{if(!a.blob)return a;const {blob,...rest}=a;return {...rest,src:await fileData(blob)}};return {...p,tracks:await Promise.all((p.tracks||[]).map(convert)),audioBlob:undefined,audioSrc:p.audioBlob?await fileData(p.audioBlob):undefined,characters:await Promise.all(p.characters.map(convert)),environments:await Promise.all(p.environments.map(convert))}}
$('backup').onclick=guard(async()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(await portable())],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='studio-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)});
$('audio').onchange=guard(async()=>{const f=$('audio').files[0];if(f){const decoded=await decode(f);const levels=envelope(decoded);if(audio){audio.pause();URL.revokeObjectURL(audio.src)}delete p.tracks;delete p.voiceByScene;p.envelope=levels;audio=new Audio(URL.createObjectURL(f));p.audioBlob=f;analyser=null;}status('Audio dimuat; simpan proyek untuk menyimpan audio')});
$('seek').oninput=()=>{epoch=performance.now()-Number($('seek').value)*1000;if(audio)audio.currentTime=Number($('seek').value);draw(Number($('seek').value))};
$('play').onclick=guard(async()=>{if(playing){playing=false;generation++;audio?.pause();return}const end=p.scenes.at(-1)?.end||0;if(!end)throw Error('Tambahkan adegan');let start=Number($('seek').value);if(start>=end)start=0;if(audio){audio.currentTime=start;await audio.play()}playing=true;const g=++generation;epoch=performance.now()-start*1000;function tick(){if(!playing||g!==generation)return;const t=audio&&!audio.ended?audio.currentTime:(performance.now()-epoch)/1000;$('seek').value=Math.min(t,end);draw(Math.min(t,Math.max(0,end-.001)));if(t>=end){playing=false;audio?.pause();return}setTimeout(tick,66)}tick()});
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
 const controller=new AbortController();
 const locked=[...document.querySelectorAll('button,input,textarea,select')].filter(e=>!e.disabled&&e!==$('cancelExport'));
 locked.forEach(e=>e.disabled=true);
 exporting=true;playing=false;audio?.pause();$('cancelExport').disabled=false;
 $('cancelExport').onclick=()=>controller.abort();
 try{
  const {encodeScene}=await import('../engine/offline.mjs');
  const target=document.createElement('canvas');target.width=Number($('width').value);target.height=target.width*16/9;
  const needed=[...p.environments.flatMap(e=>e.layers||[]),...p.environments,...p.characters,...p.characters.flatMap(c=>[...(c.rig?.parts||[]),...(c.mouth?[c.mouth]:[])])];
  const sources=[...new Set(needed.map(assetURL))];
  if(sources.length>40)throw Error('Batas cache ekspor 40 gambar');
  for(const src of sources){if(!src)throw Error('Aset gambar hilang');image(src);await images.get(src).decode()}
  let mixed=null;
  if(p.audioBlob){
   const decoded=await decode(p.audioBlob);if(!p.tracks?.length)p.envelope=envelope(decoded);
   const mix=new OfflineAudioContext(decoded.numberOfChannels,Math.ceil(duration*48000),48000);
   const source=mix.createBufferSource();source.buffer=decoded;source.connect(mix.destination);source.start();mixed=await mix.startRendering();
  }
  const {ext,blob}=await encodeScene({canvas:target,draw:t=>draw(t,target),duration,fps:Number($('fps').value),audio:mixed,signal:controller.signal,progress:status});
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='episode.'+ext;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status('Ekspor selesai · '+ext);
 }finally{exporting=false;locked.forEach(e=>e.disabled=false);$('cancelExport').disabled=true;draw(Number($('seek').value))}
});
async function refreshProjects(selected){
 const keys=await projectKeys();
 const items=[];
 for(const key of keys){const item=await loadProject(key);items.push({id:key,name:item.title||'Tanpa judul'})}
 option($('projects'),items);if(selected)$('projects').value=selected;
}
async function saveActive(){
 p.id??=id();p.createdAt??=new Date().toISOString();p.modifiedAt=new Date().toISOString();
 await storeProject(p.id,p);await refreshProjects(p.id);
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
const refreshEditor=setupEditor({panel:editor,character:()=>p.characters.find(c=>c.id===$('rigChar').value),assetURL,guard,drawScene:()=>draw(Number($('seek').value))});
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
 option($('blockActor'),p.characters.filter(c=>s.cast.includes(c.id)));blockFields();$('expression').value=s.expression||'neutral';$('editDuration').value=s.end-s.start;$('editText').value=s.text||'';$('editShot').value=s.shot||'auto';
 option($('editSpeaker'),[{id:'',name:'Tanpa dialog'},...p.characters.filter(c=>s.cast.includes(c.id))]);$('editSpeaker').value=s.speakerId||'';
 const c=$('waveform'),g=c.getContext('2d');g.fillStyle='#181a1e';g.fillRect(0,0,c.width,c.height);g.fillStyle='#dbb967';
 for(let x=0;x<c.width;x++){const t=s.start+x/c.width*(s.end-s.start),v=p.voiceByScene?.[s.id]?.[Math.floor((t-s.start)*50)]??p.envelope?.[Math.floor(t*50)]??0;g.fillRect(x,50-48*v,1,Math.max(1,96*v))}
}
$('editScene').onchange=editFields;
for(const action of ['applyScene','copyScene','raiseScene'])$(action).onclick=guard(()=>{
 const scenes=p.scenes.map(s=>({...s})),i=scenes.findIndex(s=>s.id===$('editScene').value),s=scenes[i];if(!s)throw Error('Pilih adegan');
 const duration=Number($('editDuration').value);
 if(!(duration>=.1&&Number.isFinite(duration)))throw Error('Durasi tidak valid');
 if(p.tracks?.length&&(action!=='applyScene'||duration!==s.end-s.start))throw Error('Perubahan timing klip terpasang belum didukung');
 if(action==='applyScene'){s.end=s.start+duration;s.speakerId=$('editSpeaker').value||null;s.expression=$('expression').value;s.text=$('editText').value;s.shot=$('editShot').value}
 if(action==='copyScene')scenes.splice(i+1,0,{...s,id:id()});
 if(action==='raiseScene'&&i>0)[scenes[i-1],scenes[i]]=[s,scenes[i-1]];
 let time=0;for(const scene of scenes){const length=scene.end-scene.start;scene.start=time;time+=length;scene.end=time}
 const errors=validateProject({...p,scenes});if(errors.length)throw Error(errors.join('; '));p.scenes=scenes;render();status('Timeline diperbarui');
});
function drawFace(g,face,expression='neutral',blink,voice,shape){
 const slopes={neutral:0,happy:-1,sad:2,angry:-3,confused:3,surprised:0,nervous:2,tired:1,annoyed:-2,embarrassed:2,deadpan:0};
 const slope=slopes[expression]??0;
 for(const [x,y] of face.eyes){
  g.fillStyle=face.skin;g.fillRect(x-6,y-7,12,12);
  g.fillStyle='#302530';g.fillRect(x-2,y,4,blink||expression==='deadpan'?1:3);
  g.beginPath();g.moveTo(x-4,y-3);g.lineTo(x+4,y-3+Math.sign(x)*slope);g.strokeStyle='#302530';g.lineWidth=1.5;g.stroke();
 }
 const [x,y]=face.mouth;g.fillStyle=face.skin;g.fillRect(x-9,y-4,18,11);g.fillStyle='#512932';
 g.beginPath();const size={closed:[5,.7],neutral:[5,1.5],A:[5,5],E:[6,2.5],I:[6,1.5],O:[3.5,4.5],U:[2.5,3],MBP:[4.5,.7],FV:[5,1.7],other:[4,2]}[shape]||[5,Math.max(1,voice*5)];g.ellipse(x,y+1,...size,0,0,2*Math.PI);g.fill();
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
 $('fromX').value=block.fromX??actor.x;$('toX').value=actor.x;$('ground').value=block.y??.86;
 $('actorHeight').value=actor.height;$('blockAction').value=scene.actions?.[key]||'idle';
}
$('blockActor').onchange=blockFields;
$('applyBlock').onclick=guard(()=>{
 const scene=p.scenes.find(s=>s.id===$('editScene').value),key=$('blockActor').value;if(!scene||!key)throw Error('Pilih pemain');
 const [fromX,x,y,height]=['fromX','toX','ground','actorHeight'].map(k=>Number($(k).value));
 if(![fromX,x,y,height].every(Number.isFinite)||height<=0||height>2)throw Error('Blocking tidak valid');
 (scene.blocking??={})[key]={fromX,x,y,height};(scene.actions??={})[key]=$('blockAction').value;render();status('Blocking tersimpan');
});




