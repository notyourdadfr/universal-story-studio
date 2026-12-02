const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function direct(scene,t){
 const elapsed=Math.max(0,t-scene.start),duration=scene.end-scene.start;
 const cast=scene.cast, speaker=cast.indexOf(scene.speakerId);
 const mode=scene.shot||'auto';
 const shot=mode==='auto'?(speaker>=0&&duration>=3&&elapsed>=Math.min(1,duration*.25)?'medium':'wide'):mode;
 const actors=cast.map((id,i)=>{
 const custom=scene.blocking?.[id]||{};
 const talking=i===speaker;
 const endX=custom.x??(cast.length===1?.5:.22+.56*i/(cast.length-1));
 const travel=Math.min(1,elapsed/Math.max(.01,custom.travelDuration??duration));
 const x=Number.isFinite(custom.fromX)?custom.fromX+(endX-custom.fromX)*travel:endX;
 const y=custom.y??.86;
 const height=custom.height??(cast.length>2?.47:.61);
 const beat=Math.sin(elapsed*7)*Math.sin(elapsed*2.3);
 return {id,depth:custom.depth??y,gazeId:custom.gazeId,x,y:y+(talking?.003*beat:0),height,angle:(custom.rotation??0)*Math.PI/180+(talking?.012*beat:0),scaleY:1+(talking?.008*beat:0),talking};
 });
 const focus=actors[speaker>=0?speaker:0];
 const zoom=({close:1.9,reaction:1.75,'medium-close':1.6,shoulder:1.45,medium:1.38})[shot]||1;
 const camera={actors,zoom,cx:zoom===1?.5:clamp(focus?.x??.5,.5/zoom,1-.5/zoom),cy:zoom===1?.5:clamp((focus?.y??.86)-(focus?.height??.61)*.72,.5/zoom,1-.5/zoom)};
 const keys=scene.cameraKeys;
 if(keys?.length){
  const {zoom,cx,cy}=cameraKeyAt(keys,elapsed);
  Object.assign(camera,{zoom,cx,cy});
 }
 const margin=.5/camera.zoom;
 camera.cx=clamp(camera.cx,margin,1-margin);camera.cy=clamp(camera.cy,margin,1-margin);
 return camera;
}

function cameraKeyAt(keys,elapsed){
  const right=keys.findIndex(k=>k.time>elapsed);
  const a=right===0?keys[0]:keys[right<0?keys.length-1:right-1],b=right<0?a:keys[right];
  const u=clamp((elapsed-a.time)/(b.time-a.time||1),0,1),ease=u*u*(3-2*u);
  const key={time:elapsed};
  for(const field of ['zoom','cx','cy'])key[field]=a[field]+(b[field]-a[field])*ease;
  return key;
}

export function trimCameraKeys(keys,start,end){
 if(!keys?.length)return keys;
 const kept=keys.filter(k=>k.time>=start&&k.time<=end);
 if(start>0&&!kept.some(k=>k.time===start))kept.unshift(cameraKeyAt(keys,start));
 if(end<keys.at(-1).time&&!kept.some(k=>k.time===end))kept.push(cameraKeyAt(keys,end));
 return kept.map(k=>({...k,time:k.time-start}));
}
