const svg=(w,h,body)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>');
function actor(id,name,shirt,hair){
 const part=(id,x,y,w,h,body,pivotX=0,pivotY=0,parent)=>({id,x,y,pivotX,pivotY,parent,src:svg(w,h,body)});
 const limb=(id,x,y,len,color)=>part(id,x,y,16,len,'<rect x="2" y="2" width="12" height="'+(len-4)+'" rx="6" fill="'+color+'" stroke="#302530" stroke-width="3"/>',8,5);
 const skin='#efb783';
 const parts=[limb('leftLeg',22,81,40,'#41465b'),limb('rightLeg',39,81,40,'#41465b'),part('body',11,43,40,45,'<rect x="2" y="1" width="36" height="42" rx="10" fill="'+shirt+'" stroke="#302530" stroke-width="3"/>'),limb('leftArm',13,51,35,skin),limb('rightArm',50,51,35,skin),part('head',31,47,46,46,'<rect x="3" y="3" width="40" height="40" rx="15" fill="'+skin+'" stroke="#302530" stroke-width="3"/><path d="M3 22Q0 -4 30 3Q47 2 44 20L31 12L24 18L16 13Z" fill="'+hair+'"/><path d="M12 25h4m12 0h4M19 34h9" stroke="#302530" stroke-width="3"/>',23,42)];
 for(const side of ['left','right']){
  const leg=parts.findIndex(p=>p.id===side+'Leg'),oldLeg=parts[leg];
  parts.splice(leg,1,limb(oldLeg.id,oldLeg.x,oldLeg.y,24,'#41465b'),
   {...limb(side+'Shin',0,17,24,'#535a70'),parent:oldLeg.id},
   {...limb(side+'Foot',0,20,19,'#372f38'),parent:side+'Shin',angle:-Math.PI/2});
  const arm=parts.findIndex(p=>p.id===side+'Arm'),oldArm=parts[arm];
  parts.splice(arm,1,limb(oldArm.id,oldArm.x,oldArm.y,23,shirt),
   {...limb(side+'Forearm',0,16,20,skin),parent:oldArm.id},
   {...limb(side+'Hand',0,14,15,skin),parent:side+'Forearm'});
 }
 return {id,name,face:{joint:"head",eyes:[[-9,-17],[9,-17]],mouth:[0,-8],skin},src:svg(62,120,''),rig:{parts}};
}
export async function sample(){
 const characters=[actor('guest','Tamu','#df764e','#423139'),actor('host','Barista','#578d86','#71483b')];
 const bg=svg(360,640,'<rect width="360" height="640" fill="#ecd19d"/><rect x="25" y="70" width="310" height="190" rx="10" fill="#749b99" stroke="#443238" stroke-width="7"/><path d="M180 70v190M25 169h310" stroke="#443238" stroke-width="6"/><path d="M0 333h360v130H0" fill="#9a6450"/><path d="M0 463h360v177H0" fill="#d6a877"/><text x="180" y="307" text-anchor="middle" font-family="serif" font-size="32" fill="#493638">CAFÉ</text>');
 const lines=['','Sorry I am late. I missed the bus.','You live upstairs.','I missed it from the window.','Right. Your coffee is cold.',''];
 const scenes=lines.map((text,i)=>({id:'s'+i,start:i*5,end:(i+1)*5,environmentId:'cafe',cast:['guest','host'],speakerId:text?(i%2?'guest':'host'):null,text,expression:['neutral','nervous','deadpan','embarrassed','annoyed','neutral'][i],blocking:{guest:{x:.27,fromX:i===0?-.17:.27,travelDuration:4,height:.52},host:{x:.74,height:.52}},shot:['wide','medium','close','medium','close','wide'][i],actions:{guest:i===0?'walk':i===3?'wave':i%2?'talk':'idle',host:i===2||i===4?'talk':'idle'}}));
 const response=await fetch(new URL('../sample/dialogue.wav',import.meta.url));if(!response.ok)throw Error('Audio demo gagal dimuat');
 return {version:1,title:'Kopi dingin · demo suara sintetis',characters,environments:[{id:'cafe',name:'Café',src:bg}],scenes,audioBlob:await response.blob()};
}
