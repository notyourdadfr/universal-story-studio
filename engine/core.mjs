export function validateProject(p) {
 const errors=[];
 if (!p || typeof p !== 'object') return ['Invalid project'];
 const collections=['characters','environments','scenes'];
 for(const k of collections) if(!Array.isArray(p[k])) errors.push(k+' must be an array');
 if(errors.length) return errors;
 const index=(items,label)=>{const ids=new Set();for(const x of items){if(!x||typeof x.id!=='string'||!x.id.trim()||ids.has(x.id)) errors.push('Invalid or duplicate '+label+' ID');else ids.add(x.id);}return ids;};
 const chars=index(p.characters,'character'), envs=index(p.environments,'environment');index(p.scenes,'scene');
 let end=0;
 for(const s of p.scenes){if(!s)continue;
 if(!Number.isFinite(s.start)||!Number.isFinite(s.end)||s.start<end||s.end<=s.start)errors.push('Invalid scene timing: '+s.id);else end=s.end;
 if(s.cameraKeys!=null){
  let last=-1;
  if(!Array.isArray(s.cameraKeys)||s.cameraKeys.some(k=>{
   if(!k||![k.time,k.cx,k.cy,k.zoom].every(Number.isFinite)||k.time<=last||k.time<0||k.time>s.end-s.start||k.cx<0||k.cx>1||k.cy<0||k.cy>1||k.zoom<1||k.zoom>3)return true;
   last=k.time;return false;
  }))errors.push('Invalid camera keyframes: '+s.id);
 }
 if(!envs.has(s.environmentId))errors.push('Unknown environment: '+s.id);
 if(!Array.isArray(s.cast)||s.cast.some(id=>!chars.has(id))||new Set(s.cast).size!==s.cast.length)errors.push('Invalid cast: '+s.id);
 if(s.speakerId!=null&&(!Array.isArray(s.cast)||!s.cast.includes(s.speakerId)))errors.push('Speaker absent: '+s.id);
 }
 return errors;
}
export function frameTime(index,fps){if(!Number.isSafeInteger(index)||index<0||!Number.isFinite(fps)||fps<=0)throw new RangeError('Invalid frame');return index/fps;}
