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
