const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function pose(action,t,voice=0){
 const phase=t*Math.PI*2*1.6;
 const walk=['walk','run','enter','exit'].includes(action),cycle=Math.sin(phase*(action==='run'?1.7:1));
 const gesture=Math.sin(t*5),lift=action==='shrug'?-.7:0;
 const talking=action==='talk';
 const arm=walk?.52*cycle:action==='wave'?-2.35+.28*Math.sin(t*9):action==='point'?-1.45:lift;
 const leg=action==='sit'?-1.1:walk?.5*cycle:0;
 return {rootY:action==='sit'?.09:walk?-.012*Math.abs(cycle):0,
 head:action==='nod'?.14*gesture:action==='shake'?.11*Math.sin(t*9):action==='react'?-.15:talking?.035*gesture:0,
 leftArm:arm+(talking?.15*gesture:0),rightArm:walk?-.52*cycle:-lift,leftLeg:-leg,rightLeg:leg,
 mouth:talking?clamp(voice,0,1):0,blink:t%3.7>3.55};
}
export function jointMatrix(parent,x,y,angle){
 const [a,b,c,d,e,f]=parent,C=Math.cos(angle),S=Math.sin(angle);
 return [a*C+c*S,b*C+d*S,-a*S+c*C,-b*S+d*C,a*x+c*y+e,b*x+d*y+f];
}
export function resolveRig(parts,angles={}){
 const out={},visiting=new Set(),byId=new Map(parts.map(p=>[p.id,p]));
 if(byId.size!==parts.length)throw Error('Duplicate joint');
 function visit(id){if(out[id])return out[id];if(visiting.has(id))throw Error('Cyclic rig');const p=byId.get(id);if(!p)throw Error('Missing joint');visiting.add(id);const m=jointMatrix(p.parent?visit(p.parent):[1,0,0,1,0,0],p.x,p.y,(p.angle||0)+(angles[id]||0));visiting.delete(id);return out[id]=m;}
 for(const p of parts)visit(p.id);return out;
}
/** Two-link IK: foot coordinates are relative to the hip in artwork pixels (Y down). */
export function solveLeg(x,y,upper,lower){
 const d=clamp(Math.hypot(x,y),Math.abs(upper-lower)+.001,upper+lower-.001);
 const hip=-Math.atan2(x,y)-Math.acos(clamp((upper*upper+d*d-lower*lower)/(2*upper*d),-1,1));
 const knee=Math.PI-Math.acos(clamp((upper*upper+lower*lower-d*d)/(2*upper*lower),-1,1));
 return {hip,knee,ankle:-hip-knee};
}
export function articulate(motion,parts,action,travel,elapsed){
 for(const [side,offset] of [['left',0],['right',.5]]){
  motion[side+'Forearm']=action==='wave'&&!offset?-.55+.35*Math.sin(elapsed*9):action==='talk'&&!offset?-.65+.25*Math.sin(elapsed*3):-.15;
  motion[side+'Hand']=action==='wave'&&!offset?.3*Math.sin(elapsed*10):.06*Math.sin(elapsed*2+offset*3);
  const shin=parts.find(p=>p.id===side+'Shin'),foot=parts.find(p=>p.id===side+'Foot');
  if(!(shin?.y>0&&foot?.y>0))continue;
  const length=shin.y+foot.y,stride=length*.85,phase=((Math.abs(travel)/stride+offset)%1);
  const moving=['walk','run','enter','exit'].includes(action);
  const x=action==='sit'?length*.55:moving?(phase<.5?.25-phase:.25-phase+smooth((phase-.5)*2))*stride*Math.sign(travel):0;
  const lift=moving&&phase>.5?Math.sin((phase-.5)*2*Math.PI)*length*.22:0;
  const joint=solveLeg(x,action==='sit'?length*.58:length*.96-lift,shin.y,foot.y);
  motion[side+'Leg']=joint.hip;motion[side+'Shin']=joint.knee;motion[side+'Foot']=joint.ankle;
  motion.rootY=action==='sit'?.12:0;
 }
 return motion;
}
function smooth(x){return x*x*(3-2*x)}
export function blendPose(previous,next,elapsed,seconds=.36){
 const alpha=smooth(clamp(elapsed/seconds,0,1));
 for(const key of Object.keys(next)){
  if(typeof next[key]==='number'&&Number.isFinite(previous[key]))next[key]=previous[key]+(next[key]-previous[key])*alpha;
 }
 return next;
}
