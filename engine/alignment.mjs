export const shapes=['closed','neutral','A','E','I','O','U','MBP','FV','other'];
export function alignment(value,duration){
 if(!Array.isArray(value)||value.length>20000)throw Error('Daftar viseme tidak valid');
 let end=0;
 for(const cue of value){
  if(!cue||!Number.isFinite(cue.start)||!Number.isFinite(cue.end)||cue.start<end||cue.end<=cue.start||cue.end>duration||!shapes.includes(cue.shape))throw Error('Periksa interval dan bentuk mulut');
  end=cue.end;
 }
 return value;
}
export function shapeAt(cues,time){
 if(!cues?.length)return null;
 let lo=0,hi=cues.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(cues[mid].end<=time)lo=mid+1;else hi=mid}
 return cues[lo]?.start<=time?cues[lo].shape:'closed';
}
const sizes={closed:[5,.65],neutral:[5,1.5],A:[5,5],E:[6,2.5],I:[6,1.5],O:[3.5,4.5],U:[2.5,3],MBP:[4.5,.65],FV:[5,1.7],other:[4,2]};
export function mouthSize(cues,t,voice){
 if(!cues?.length)return [5,Math.max(.65,voice*5)];
 const current=shapeAt(cues,t),size=sizes[current];if(current==='closed'||current==='MBP')return size;
 const previous=sizes[shapeAt(cues,t-.025)];return size.map((v,i)=>v*.78+previous[i]*.22);
}
