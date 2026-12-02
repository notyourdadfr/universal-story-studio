"""Build the local Indonesian production-style fixture audio. Requires espeakng-loader==0.2.4 and numpy."""
from pathlib import Path
import ctypes as C
import wave
import numpy as np
import espeakng_loader as loader

out=Path('fixtures/radio')
out.mkdir(parents=True,exist_ok=True)
engine=loader.load_library()
rate=engine.espeak_Initialize(2,0,str(Path(loader.get_data_path()).parent).encode(),0)
assert rate>0
audio=np.zeros(rate*30,dtype=np.float32)
chunks=[]
@C.CFUNCTYPE(C.c_int,C.POINTER(C.c_short),C.c_int,C.c_void_p)
def collect(samples,count,events):
    if samples and count: chunks.append(np.ctypeslib.as_array(samples,shape=(count,)).copy())
    return 0
engine.espeak_SetSynthCallback(collect)
lines=[
 (2.8,'Ning, radionya rusak. Dari tadi bunyinya hujan.',37),
 (7.9,'Coba putar antenanya ke kiri, Jar.',63),
 (12.8,'Sudah. Kok yang basah malah tanganku?',37),
 (17.8,'Itu bukan antena. Itu gagang payungku!',63),
 (23.0,'Pantas. Siarannya lokal sekali.',37),
 (27.0,'Dan sekarang kita kebagian hujan.',63)]
for start,text,pitch in lines:
    assert engine.espeak_SetVoiceByName(b'id')==0
    engine.espeak_SetParameter(1,168,0)
    engine.espeak_SetParameter(3,pitch,0)
    chunks.clear()
    data=text.encode()+b'\0'
    assert engine.espeak_Synth(data,len(data),0,1,0,1,None,None)==0
    engine.espeak_Synchronize()
    clip=np.concatenate(chunks).astype(np.float32)*.85
    i=int(start*rate)
    assert i+len(clip)<=len(audio),(text,len(clip)/rate)
    audio[i:i+len(clip)]+=clip
# A short tuning chirp and three roof drips.
for start,hz in [(1.2,730),(1.43,450),(21.5,980),(21.8,810),(22.1,690)]:
    t=np.arange(int(.16*rate))/rate
    audio[int(start*rate):int(start*rate)+len(t)]+=2400*np.sin(2*np.pi*hz*t)*np.exp(-25*t)
with wave.open(str(out/'siaran.wav'),'wb') as f:
    f.setparams((1,2,rate,0,'NONE','not compressed'));f.writeframes(np.clip(audio,-32768,32767).astype('<i2').tobytes())
