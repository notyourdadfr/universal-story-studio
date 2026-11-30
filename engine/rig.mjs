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
