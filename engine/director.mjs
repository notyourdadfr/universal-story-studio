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
 return {id,x,y:y+(talking?.003*beat:0),height,angle:talking?.012*beat:0,scaleY:1+(talking?.008*beat:0),talking};
 });
 const focus=actors[speaker>=0?speaker:0];
 const zoom=({close:1.9,reaction:1.75,'medium-close':1.6,shoulder:1.45,medium:1.38})[shot]||1;
 return {actors,zoom,cx:zoom===1?.5:clamp(focus?.x??.5,.5/zoom,1-.5/zoom),cy:zoom===1?.5:clamp((focus?.y??.86)-(focus?.height??.61)*.72,.5/zoom,1-.5/zoom)};
}
