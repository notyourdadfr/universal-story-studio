const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function pose(action,t,voice=0){
 const phase=t*Math.PI*2*1.6;
 const walk=action==='walk',talk=action==='talk',wave=action==='wave';
 return {rootY:walk?-.012*Math.abs(Math.sin(phase)):0,head:talk?.035*Math.sin(t*5):0,leftArm:walk?.45*Math.sin(phase):wave?-1.1+.3*Math.sin(t*12):talk?.15*Math.sin(t*4):0,rightArm:walk?-.45*Math.sin(phase):0,leftLeg:walk?-.4*Math.sin(phase):0,rightLeg:walk?.4*Math.sin(phase):0,mouth:talk?clamp(voice,0,1):0,blink:t%3.7>3.55};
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
