import {Output,StreamTarget,BufferTarget,Mp4OutputFormat,WebMOutputFormat,CanvasSource,AudioBufferSource,getFirstEncodableAudioCodec,getFirstEncodableVideoCodec} from '../vendor/mediabunny.min.mjs';

export async function encodeScene({canvas,draw,duration,fps,audio,signal,progress,preferred='auto',sessionId=crypto.randomUUID()}){
 const bitrate=4_000_000;
 for(const [ext,format,video,audioCodec] of [['mp4',new Mp4OutputFormat({fastStart:false}),'avc','aac'],['webm',new WebMOutputFormat(),'vp8','opus']]){
  if(preferred==='webm'&&ext!=='webm')continue;
  if(!await getFirstEncodableVideoCodec([video],{width:canvas.width,height:canvas.height,bitrate}))continue;
  const audioOptions=audio&&{numberOfChannels:audio.numberOfChannels,sampleRate:audio.sampleRate,bitrate:128000};
  if(ext==='mp4'&&audio&&!await getFirstEncodableAudioCodec(['aac'],audioOptions)){
   try{const {registerAacEncoder}=await import('../vendor/aac.min.mjs');registerAacEncoder()}catch{continue}
  }
  if(audio&&!await getFirstEncodableAudioCodec([audioCodec],{numberOfChannels:audio.numberOfChannels,sampleRate:audio.sampleRate,bitrate:128000}))continue;
  const dir=await navigator.storage?.getDirectory?.().catch(()=>null);
  const name='episode-'+sessionId+'.tmp';
  let file,writable;
  const release=async()=>{if(file)await dir.removeEntry(name).catch(()=>{})};
  if(dir){
   file=await dir.getFileHandle(name,{create:true});
   try{writable=await file.createWritable()}catch(e){await release();throw e}
  }
  const target=writable?new StreamTarget(writable,{chunked:true,chunkSize:1024*1024}):new BufferTarget();
  const output=new Output({format,target});
  const frames=new CanvasSource(canvas,{codec:video,bitrate});
  output.addVideoTrack(frames,{frameRate:fps});
  const sound=audio&&new AudioBufferSource({codec:audioCodec,bitrate:128000});
  if(sound)output.addAudioTrack(sound);
  try{
   await output.start();
   if(sound){progress('Encoding audio');await sound.add(audio);sound.close()}
   const count=Math.ceil(duration*fps);
   for(let i=0;i<count;i++){
    signal.throwIfAborted();await draw(i/fps);await frames.add(i/fps,1/fps);
    progress('Frame '+(i+1)+' / '+count);
   }
   frames.close();progress('Finalisasi '+ext);await output.finalize();
   const blob=file?await file.getFile():new Blob([target.buffer],{type:'video/'+ext});
   return {blob,ext,release};
  }catch(error){if(output.state==='started')await output.cancel();await writable?.abort().catch(()=>{});await release();throw error}
 }
 throw Error('Konfigurasi encoder MP4 dan WebM tidak tersedia');
}
