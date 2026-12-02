import {createThreeAdapter} from '../engine/three-adapter.mjs';
import {encodeScene} from '../engine/offline.mjs';
import {journal,loadProject} from '../engine/storage.mjs';
import {validateHybridProject} from '../engine/hybrid-project.mjs';

const $=id=>document.getElementById(id);
const status=message=>$('status').textContent=message;
const defaultCharacter={name:'Ari',role:'',traits:'',voice:'',skin:'#e7b08a',hair:'#2a1c18',body:'#e0a82e',pants:'#2f3e5c',accent:'#d9534f',glasses:true,size:1};
let project={mode:'3d',version:1,characters:[defaultCharacter],environment:{name:'Taman',props:'tree,rock,flower',sky:'#8fd3ff',ground:'#58a55c',light:'#fff1c9',fog:.02,density:18},scenes:[{start:0,end:30,camera:'wide',actions:['idle'],text:'Halo, dunia!'}]};
const canvas=$('stage'),adapter=createThreeAdapter(canvas);
let controller, audioBuffer, saveTimer;
let saves=Promise.resolve();
const draftKey='hybrid-3d-active-v1', exportKey='hybrid-3d-export-v1';
function queueSave(){
 clearTimeout(saveTimer);
 const snapshot=structuredClone(project);
 saveTimer=setTimeout(()=>{saves=saves.catch(()=>{}).then(()=>journal(['drafts'],tx=>tx.objectStore('drafts').put(snapshot,draftKey))).then(()=>status('Proyek tersimpan otomatis')).catch(error=>status('Penyimpanan gagal: '+error.message))},400);
}
async function decodeAudio(blob){
 if(!blob)return undefined;
 const context=new AudioContext();
 try{return await context.decodeAudioData(await blob.arrayBuffer())}finally{await context.close()}
}
function dataURL(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)})}
async function loadValidated(next){
 validateHybridProject(next);
 const decoded=await decodeAudio(next.audioBlob);
 await adapter.prepare(next);
 project=next;audioBuffer=decoded;
 $('resolution').value=String(project.exportSettings?.width||360);
 $('cast').textContent=project.characters.map(c=>c.name).join(', ');
 draw(Number($('seek').value));
}
function draw(t){
 adapter.render(project,t);
 const scene=project.scenes.find(s=>s.start<=t&&t<s.end);
 if(!scene?.text)return;
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,size=w*.05;
 ctx.font=`bold ${size}px sans-serif`;ctx.textAlign='center';ctx.lineJoin='round';
 const lines=[];let line='';
 for(const word of scene.text.split(/\s+/)){
  const next=line?line+' '+word:word;
  if(line&&ctx.measureText(next).width>w*.82){lines.push(line);line=word}else line=next;
 }
 if(line)lines.push(line);
 const page=Math.min(Math.ceil(lines.length/3)-1,Math.floor((t-scene.start)/(scene.end-scene.start)*Math.ceil(lines.length/3)));
 const visible=lines.slice(page*3,page*3+3);
 const y=h*.82,spacing=size*1.3;
 ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(w*.05,y-(visible.length-1)*spacing-size,w*.9,visible.length*spacing);
 ctx.fillStyle='white';ctx.strokeStyle='black';ctx.lineWidth=w*.006;
 visible.forEach((text,i)=>{const row=y-(visible.length-1-i)*spacing;ctx.strokeText(text,w/2,row,w*.82);ctx.fillText(text,w/2,row,w*.82)});
}
async function refresh(){await adapter.prepare(project);$('cast').textContent=project.characters.map(c=>c.name).join(', ');draw(Number($('seek').value))}
await adapter.initialize();adapter.resize(360,640);
try{const draft=await loadProject(draftKey,'drafts');if(draft){await loadValidated(draft);status('Proyek dan audio dipulihkan')}else await refresh()}catch(error){await refresh();status('Pemulihan gagal: '+error.message)}
try{
 const interrupted=await loadProject(exportKey,'drafts');
 if(interrupted&&navigator.locks)await navigator.locks.request(interrupted,{ifAvailable:true},async lock=>{
  if(!lock)return;
  const dir=await navigator.storage?.getDirectory?.();
  if(dir)await dir.removeEntry('episode-'+interrupted+'.tmp').catch(error=>{if(error.name!=='NotFoundError')throw error});
  await journal(['drafts'],tx=>tx.objectStore('drafts').delete(exportKey));
  status('Ekspor terputus. Proyek dipulihkan, mulai ekspor dari awal.');
 });
}catch(error){status('Pemulihan ekspor gagal: '+error.message)}

$('resolution').value=String(project.exportSettings?.width||360);
$('resolution').onchange=()=>{project.exportSettings={...project.exportSettings,width:Number($('resolution').value),fps:30};queueSave()};
$('seek').oninput=()=>draw(Number($('seek').value));
$('add').onclick=async()=>{project.characters.push({...defaultCharacter,name:$('name').value||'Karakter',skin:$('skin').value,body:$('body').value});await refresh();queueSave()};
$('update').onclick=async()=>{const density=Number($('density').value);if(!Number.isInteger(density)||density<0||density>60){status('Jumlah objek harus 0–60');return}Object.assign(project.environment,{sky:$('sky').value,ground:$('ground').value,density});await refresh();queueSave()};
$('apply').onclick=()=>{Object.assign(project.scenes[0],{camera:$('shot').value,actions:project.characters.map((_,i)=>i===0?$('action').value:'idle'),text:$('dialog').value});draw(Number($('seek').value));queueSave()};
$('audio').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const decoded=await decodeAudio(file);project.audioBlob=file;audioBuffer=decoded;queueSave();status('Audio dimuat')}catch(e){status('Audio gagal dibaca: '+e.message)}};
$('generate').onclick=()=>{$('prompt').value=`Tulis storyboard Bahasa Indonesia untuk ${project.characters.map(c=>c.name).join(', ')} di ${project.environment.name}. Aksi yang tersedia: idle, walk, talk, wave, jump. Kamera: wide, medium, close, low, top, orbit. Durasi 30 detik.`};
$('save').onclick=()=>{queueSave();status('Menyimpan proyek...')};
$('backup').onclick=async()=>{try{const portable={...project,audioBlob:undefined,audioSrc:project.audioBlob?await dataURL(project.audioBlob):undefined};const url=URL.createObjectURL(new Blob([JSON.stringify(portable)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='proyek-3d.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(error){status('Backup gagal: '+error.message)}};
$('restore').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>100*1024*1024)throw Error('Backup terlalu besar');const value=JSON.parse(await file.text());if(value.audioSrc){if(typeof value.audioSrc!=='string'||!/^data:audio\//i.test(value.audioSrc))throw Error('Audio backup tidak valid');value.audioBlob=await (await fetch(value.audioSrc)).blob();delete value.audioSrc}await loadValidated(value);queueSave();status('Proyek dan audio dipulihkan')}catch(error){status('Gagal memulihkan: '+error.message)}finally{e.target.value=''}};
$('cancel').onclick=()=>controller?.abort();
$('export').onclick=async()=>{
 controller=new AbortController();
 const locked=[...document.querySelectorAll('input,select,button')].filter(e=>e.id!=='cancel');
 locked.forEach(e=>e.disabled=true);
 const sessionId=crypto.randomUUID();
 const perform=async()=>{
  clearTimeout(saveTimer);await saves.catch(()=>{});
  await journal(['drafts'],tx=>{tx.objectStore('drafts').put(structuredClone(project),draftKey);tx.objectStore('drafts').put(sessionId,exportKey)});
  try{
   const width=Number($('resolution').value);adapter.resize(width,width*16/9);
   const result=await encodeScene({sessionId,canvas,draw,duration:project.scenes.at(-1).end,fps:30,audio:audioBuffer,signal:controller.signal,progress:status});
   const url=URL.createObjectURL(result.blob),a=document.createElement('a');a.href=url;a.download='episode-3d.'+result.ext;a.click();
   setTimeout(async()=>{URL.revokeObjectURL(url);await result.release()},30000);status('Ekspor selesai');
  }finally{await journal(['drafts'],tx=>tx.objectStore('drafts').delete(exportKey))}
 };
 try{if(navigator.locks)await navigator.locks.request(sessionId,perform);else await perform()}
 catch(e){status('Ekspor gagal: '+e.message)}
 finally{adapter.resize(360,640);draw(Number($('seek').value));locked.forEach(e=>e.disabled=false);controller=null}
};
window.addEventListener('pagehide',()=>adapter.dispose());
