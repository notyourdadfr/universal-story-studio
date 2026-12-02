import {createThreeAdapter} from '../engine/three-adapter.mjs';
import {encodeScene} from '../engine/offline.mjs';

const $=id=>document.getElementById(id);
const status=message=>$('status').textContent=message;
const defaultCharacter={name:'Ari',role:'',traits:'',voice:'',skin:'#e7b08a',hair:'#2a1c18',body:'#e0a82e',pants:'#2f3e5c',accent:'#d9534f',glasses:true,size:1};
let project={mode:'3d',version:1,characters:[defaultCharacter],environment:{name:'Taman',props:'tree,rock,flower',sky:'#8fd3ff',ground:'#58a55c',light:'#fff1c9',fog:.02,density:18},scenes:[{start:0,end:30,camera:'wide',actions:['idle'],text:'Halo, dunia!'}]};
const canvas=$('stage'),adapter=createThreeAdapter(canvas);
let controller, audioBuffer;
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
await adapter.initialize();adapter.resize(360,640);await refresh();
$('seek').oninput=()=>draw(Number($('seek').value));
$('add').onclick=async()=>{project.characters.push({...defaultCharacter,name:$('name').value||'Karakter',skin:$('skin').value,body:$('body').value});await refresh()};
$('update').onclick=async()=>{const density=Number($('density').value);if(!Number.isInteger(density)||density<0||density>60){status('Jumlah objek harus 0–60');return}Object.assign(project.environment,{sky:$('sky').value,ground:$('ground').value,density});await refresh()};
$('apply').onclick=()=>{Object.assign(project.scenes[0],{camera:$('shot').value,actions:project.characters.map((_,i)=>i===0?$('action').value:'idle'),text:$('dialog').value});draw(Number($('seek').value))};
$('audio').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const context=new AudioContext();try{audioBuffer=await context.decodeAudioData(await file.arrayBuffer())}finally{await context.close()}status('Audio dimuat')}catch(e){status('Audio gagal dibaca: '+e.message)}};
$('generate').onclick=()=>{$('prompt').value=`Tulis storyboard Bahasa Indonesia untuk ${project.characters.map(c=>c.name).join(', ')} di ${project.environment.name}. Aksi yang tersedia: idle, walk, talk, wave, jump. Kamera: wide, medium, close, low, top, orbit. Durasi 30 detik.`};
$('backup').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(project)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='proyek-3d.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('restore').onchange=async e=>{try{const value=JSON.parse(await e.target.files[0].text());if(value.mode!=='3d'||value.version!==1||!Array.isArray(value.characters)||!value.environment||!Array.isArray(value.scenes)||!value.scenes.length)throw Error('Format proyek tidak dikenal');project=value;await refresh();status('Proyek dipulihkan')}catch(e){status('Gagal memulihkan: '+e.message)}};
$('cancel').onclick=()=>controller?.abort();
$('export').onclick=async()=>{controller=new AbortController();$('export').disabled=true;try{const width=Number($('resolution').value);adapter.resize(width,width*16/9);const result=await encodeScene({canvas,draw,duration:30,fps:30,audio:audioBuffer,signal:controller.signal,progress:status});const url=URL.createObjectURL(result.blob),a=document.createElement('a');a.href=url;a.download='episode-3d.'+result.ext;a.click();setTimeout(async()=>{URL.revokeObjectURL(url);await result.release()},30000);status('Ekspor selesai')}catch(e){status('Ekspor gagal: '+e.message)}finally{adapter.resize(360,640);draw(Number($('seek').value));$('export').disabled=false;controller=null}};
window.addEventListener('pagehide',()=>adapter.dispose());
