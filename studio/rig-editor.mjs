import {resolveRig} from '../engine/rig.mjs';
export function setupEditor({panel,character,assetURL,guard,drawScene}){
 panel.innerHTML='<summary>Editor sendi</summary><label>Bagian<select class="joint"></select></label><label>Induk<select class="parent"></select></label><label>Nama sendi<input class="name" placeholder="leftArm"></label><label>Gambar bagian<input class="file" type="file" accept="image/png,image/webp"></label><button class="add">Tambah bagian</button><label>Mode sentuh<select class="mode"><option value="joint">Posisi sendi</option><option value="pivot">Titik pivot</option></select></label><canvas width="300" height="320" aria-label="Posisi sendi"></canvas><label>Posisi sendi X<input type="number" class="jx" step=".5"></label><label>Posisi sendi Y<input type="number" class="jy" step=".5"></label><label>Pivot X<input type="number" class="px" step=".5"></label><label>Pivot Y<input type="number" class="py" step=".5"></label><button class="coords">Terapkan koordinat</button><button class="front">Pindah ke depan</button>';
 const el=s=>panel.querySelector(s),canvas=el('canvas'),ctx=canvas.getContext('2d');
 let generation=0,layout;
 async function paint(){
  const g=++generation,c=character(),parts=c?.rig?.parts||[],active=el('.joint').value;
  layout=null;ctx.clearRect(0,0,300,320);
  for(const selector of ['.joint','.parent']){
   const select=el(selector),value=select.value;
   select.replaceChildren(...(selector==='.parent'?[new Option('Root','')]:[]),...parts.map(p=>new Option(p.id,p.id)));
   if(parts.some(p=>p.id===value))select.value=value;
  }
  const current=parts.find(p=>p.id===el('.joint').value);
  if(current)for(const [field,key] of [['jx','x'],['jy','y'],['px','pivotX'],['py','pivotY']])el('.'+field).value=current[key]??0;
  if(!c)return;
  const decode=async a=>{const im=new Image();im.src=assetURL(a);await im.decode();return im};
  const base=await decode(c),images=await Promise.all(parts.map(decode));
  if(g!==generation)return;
  const k=Math.min(280/base.width,300/base.height),x=(300-base.width*k)/2,y=(320-base.height*k)/2;
  const matrices=resolveRig(parts);ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.globalAlpha=.25;ctx.drawImage(base,0,0);ctx.globalAlpha=1;
  parts.forEach((p,i)=>{ctx.save();ctx.transform(...matrices[p.id]);ctx.drawImage(images[i],-(p.pivotX||0),-(p.pivotY||0),p.width||images[i].width,p.height||images[i].height);if(p.id===(active||parts[0]?.id)){ctx.fillStyle='gold';ctx.beginPath();ctx.arc(0,0,4/k,0,2*Math.PI);ctx.fill()}ctx.restore()});
  ctx.restore();layout={k,x,y,matrices};
 }
 panel.ontoggle=()=>{if(panel.open)guard(paint)()};
 el('.joint').onchange=guard(paint);
 el('.add').onclick=guard(async()=>{
  const c=character(),file=el('.file').files[0],id=el('.name').value.trim();
  if(!c||!file||!['image/png','image/webp'].includes(file.type)||file.size>8e6||!id)throw Error('Pilih karakter, nama dan gambar hingga 8 MB');
  const parts=c.rig?.parts||[];
  if(parts.length>=32||parts.some(p=>p.id===id))throw Error('Nama duplikat atau batas 32 sendi');
  const bitmap=await createImageBitmap(file);bitmap.close();
  const src=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>fail(reader.error);reader.readAsDataURL(file)});
  c.rig={parts:[...parts,{id,parent:el('.parent').value||null,x:0,y:0,src}]};await paint();el('.joint').value=id;await paint();drawScene();
 });
 canvas.onclick=guard(async event=>{
  if(!layout)return;
  const p=character()?.rig?.parts.find(p=>p.id===el('.joint').value);if(!p)return;
  const box=canvas.getBoundingClientRect(),{k,x,y,matrices}=layout;
  const point=new DOMPoint(((event.clientX-box.left)*300/box.width-x)/k,((event.clientY-box.top)*320/box.height-y)/k);
  const pivot=el('.mode').value==='pivot',matrix=pivot?matrices[p.id]:matrices[p.parent];
  const local=matrix?point.matrixTransform(new DOMMatrix(matrix).inverse()):point;
  if(pivot){p.pivotX=(p.pivotX||0)+local.x;p.pivotY=(p.pivotY||0)+local.y}else{p.x=local.x;p.y=local.y}
  await paint();drawScene();
 });
 el('.front').onclick=guard(async()=>{const parts=character()?.rig?.parts,i=parts?.findIndex(p=>p.id===el('.joint').value);if(i>=0){parts.push(...parts.splice(i,1));await paint();drawScene()}});
 el('.coords').onclick=guard(async()=>{
  const part=character()?.rig?.parts.find(p=>p.id===el('.joint').value);if(!part)throw Error('Pilih bagian');
  const values=['jx','jy','px','py'].map(k=>Number(el('.'+k).value));if(!values.every(Number.isFinite))throw Error('Koordinat tidak valid');
  [part.x,part.y,part.pivotX,part.pivotY]=values;await paint();drawScene();
 });
 return paint;
}
