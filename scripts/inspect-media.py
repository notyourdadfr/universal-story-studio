"""Verify a browser download against the 30-second cafe project (requires ffmpeg, numpy)."""
import json
import subprocess
import sys
from pathlib import Path
import numpy as np

path = Path(sys.argv[1])
def probe(*options):
    data = subprocess.check_output(['ffprobe','-v','error',*options,'-of','json',str(path)])
    return json.loads(data)

metadata = probe('-show_streams','-show_format')
video, audio = [next(s for s in metadata['streams'] if s['codec_type'] == typ) for typ in ['video','audio']]
expected = ('h264','aac') if path.suffix == '.mp4' else ('vp8','opus')
assert (video['codec_name'],audio['codec_name']) == expected
fps = int(video['r_frame_rate'].split('/')[0])
pts = [float(f['best_effort_timestamp_time']) for f in probe('-select_streams','v','-show_frames','-show_entries','frame=best_effort_timestamp_time')['frames']]
assert len(pts) == 30*fps
max_error = max(abs(t-i/fps) for i,t in enumerate(pts))
assert max_error < .0011
assert abs(float(metadata['format']['duration'])-30) <= 1/fps
subprocess.run(['ffmpeg','-xerror','-v','error','-i',str(path),'-f','null','-'],check=True)
def pcm(filename):
    data = subprocess.check_output(['ffmpeg','-v','error','-i',str(filename),'-ar','8000','-ac','1','-f','f32le','-'])
    return np.frombuffer(data,dtype='<f4')

reference = pcm(sys.argv[2] if len(sys.argv)>2 else 'sample/dialogue.wav')
decoded = pcm(path)
offsets = []
correlations = []
markers = [float(x) for x in sys.argv[3:]] or [6,11,16,21]
for second in markers:
    i = round(second*8000)
    assert np.linalg.norm(reference[i:i+4000]) > .01, f'Silent reference marker at {second}'
    template = reference[i:i+4000].astype(np.float64)
    window = decoded[i-800:i+4800].astype(np.float64)
    energies = np.r_[0., np.cumsum(window * window)]
    norms = np.sqrt(np.maximum(1e-18, energies[len(template):] - energies[:-len(template)]) * np.dot(template, template))
    scores = np.correlate(window, template, mode='valid') / norms
    peak = int(np.argmax(scores))
    assert scores[peak] > .85, f'Weak audio match at {second}: {scores[peak]}'
    offsets.append((peak-800)/8)
    correlations.append(float(scores[peak]))
assert max(map(abs,offsets)) <= 1000/fps
report = dict(file=str(path),streams=[video,audio],duration=metadata['format']['duration'],frames=len(pts),maxFrameErrorSeconds=max_error,audioMarkerOffsetMs=offsets,audioMarkerCorrelation=correlations)
path.with_suffix('.inspection.json').write_text(json.dumps(report,indent=2))
print({k:v for k,v in report.items() if k!='streams'})

