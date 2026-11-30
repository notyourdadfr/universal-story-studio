export async function mixTracks(tracks,duration,decode){
 const mix=new OfflineAudioContext(2,Math.ceil(duration*48000),48000);
 const sources=[];
 const buffers=new Map();
 for(const t of tracks){
  if(!buffers.has(t.blob))buffers.set(t.blob,await decode(t.blob));
  const buffer=buffers.get(t.blob),end=Math.min(t.end,duration);
  const length=Math.min(buffer.duration-t.trim,end-t.start);
  if(length<=0)continue;
  const source=mix.createBufferSource(),gain=mix.createGain();
  gain.gain.value=t.volume;source.buffer=buffer;source.connect(gain).connect(mix.destination);
  sources.push({source,start:t.start,trim:t.trim,length});
 }
 for(const s of sources)s.source.start(s.start,s.trim,s.length);
 return mix.startRendering();
}
export function waveBlob(buffer){
 const n=buffer.length,c=buffer.numberOfChannels,data=new ArrayBuffer(44+n*c*2),v=new DataView(data);
 const str=(at,s)=>[...s].forEach((ch,i)=>v.setUint8(at+i,ch.charCodeAt(0)));
 str(0,'RIFF');v.setUint32(4,data.byteLength-8,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,c,true);
 v.setUint32(24,buffer.sampleRate,true);v.setUint32(28,buffer.sampleRate*c*2,true);v.setUint16(32,c*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*c*2,true);
 for(let ch=0;ch<c;ch++){const samples=buffer.getChannelData(ch);for(let i=0;i<n;i++)v.setInt16(44+(i*c+ch)*2,Math.max(-1,Math.min(1,samples[i]))*32767,true)}
 return new Blob([data],{type:'audio/wav'});
}
