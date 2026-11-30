import {Output,BufferTarget,Mp4OutputFormat,WebMOutputFormat,CanvasSource,AudioBufferSource,getFirstEncodableAudioCodec,getFirstEncodableVideoCodec} from '../vendor/mediabunny.min.mjs';

export async function encodeScene({canvas,draw,duration,fps,audio,signal,progress}){
 const bitrate=4_000_000;
 for(const [ext,format,video,audioCodec] of [['mp4',new Mp4OutputFormat(),'avc','aac'],['webm',new WebMOutputFormat(),'vp8','opus']]){
  if(!await getFirstEncodableVideoCodec([video],{width:canvas.width,height:canvas.height,bitrate}))continue;
  if(audio&&!await getFirstEncodableAudioCodec([audioCodec],{numberOfChannels:audio.numberOfChannels,sampleRate:audio.sampleRate,bitrate:128000}))continue;
  const output=new Output({format,target:new BufferTarget()});
  const frames=new CanvasSource(canvas,{codec:video,bitrate});
  output.addVideoTrack(frames,{frameRate:fps});
  const sound=audio&&new AudioBufferSource({codec:audioCodec,bitrate:128000});
  if(sound)output.addAudioTrack(sound);
  try{
   await output.start();
   if(sound){progress('Encoding audio');await sound.add(audio);sound.close()}
   const count=Math.ceil(duration*fps);
   for(let i=0;i<count;i++){
    signal.throwIfAborted();draw(i/fps);await frames.add(i/fps,1/fps);
    progress('Frame '+(i+1)+' / '+count);
   }
   frames.close();progress('Finalisasi '+ext);await output.finalize();
   return {blob:new Blob([output.target.buffer],{type:'video/'+ext}),ext};
  }catch(error){if(output.state==='started')await output.cancel();throw error}
 }
 throw Error('Konfigurasi encoder MP4 dan WebM tidak tersedia');
}
