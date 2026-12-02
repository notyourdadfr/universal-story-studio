"""Original Siaran Lokal puppet and alley artwork. Run with Python 3 and Inkscape."""
from pathlib import Path
import subprocess, json
from urllib.parse import quote
out=Path('fixtures/radio')
out.mkdir(parents=True,exist_ok=True)
ink='#251c29'
def svg(w,h,body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><g stroke="{ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">{body}</g></svg>'
def path(d,color):
    return f'<path d="{d}" fill="{color}"/>'
def png(name,source):
    subprocess.run(['inkscape','--pipe','--export-type=png','--export-filename='+str(out/name)],input=source.encode(),check=True)
for name,skin,coat in [('Ajar','#d4a85e','#53a7a5'),('Ning','#edae89','#ad555c')]:
    parts=[]
    artwork=[]
    anchors={}
    def part(j,w,h,x,y,px,py,body,parent=None):
        src=svg(w,h,body)
        parts.append(dict(id=j,parent=parent,x=x,y=y,pivotX=px,pivotY=py,src='data:image/svg+xml,'+quote(src)))
        ox,oy=anchors.get(parent,(0,0));anchors[j]=(ox+x,oy+y)
        artwork.append(f'<g transform="translate({ox+x-px} {oy+y-py})">{body}</g>')
    for side,x in [('left',22),('right',39)]:
        part(side+'Leg',17,23,x,80,7,3,path('M2 2 Q8 -1 14 3 L13 21 L4 22Z','#495267'))
        part(side+'Shin',16,24,0,17,7,3,path('M3 2 L13 2 L12 22 L4 21Z','#687182'),side+'Leg')
        part(side+'Foot',21,10,0,19,6,4,path('M2 1 L11 2 L18 5 Q24 10 2 9Z','#413543'),side+'Shin')
    part('body',40,45,11,41,0,0,path('M7 4 L26 1 Q34 1 36 15 L39 40 L1 43 L4 19Z',coat)+path('M7 4 L18 16 L25 2 M19 16 L21 40 M25 21 L33 20 L33 28 L26 29','none'))
    for side,x in [('left',13),('right',47)]:
        part(side+'Arm',16,23,x,49,7,4,path('M2 4 Q7 -1 13 4 L15 19 L3 22Z',coat))
        part(side+'Forearm',14,20,0,16,6,3,path('M2 3 Q7 0 11 3 L12 16 L4 19Z',skin),side+'Arm')
        part(side+'Hand',16,13,0,13,6,4,path('M2 3 Q6 0 10 3 L14 7 L12 11 L5 12 L2 8Z',skin),side+'Forearm')
    if name=='Ajar':
        part('receiver',22,25,0,2,12,6,path('M3 5 L17 5 L18 22 L2 23Z','#efc554')+path('M6 10 L14 10 M6 14 L14 14 M7 18 L12 18 M15 5 L19 0','none'),'rightHand')
    else:
        part('foldedUmbrella',20,59,2,6,5,46,path('M5 52 Q2 59 1 51 M5 51 L14 2','none')+path('M13 4 L19 39 L5 42 L2 38Z','#657bad')+path('M12 13 L11 37 M5 34 L17 33','none'),'rightHand')
    hat=(path('M2 25 Q-1 16 11 12 Q18 -4 38 3 Q57 3 58 22 L41 20 Q22 32 2 25Z','#c45447')+path('M12 16 L16 14 M27 10 L32 9 M41 13 L45 14','none') if name=='Ning' else path('M6 24 L8 13 L17 14 L13 4 L27 12 L32 0 L39 12 L48 3 L46 17 L58 15 L50 27Z','#769454'))
    part('head',60,56,31,46,30,48,path('M8 21 Q20 10 45 17 Q54 22 49 34 L56 37 L48 39 Q44 52 27 50 Q9 48 8 21Z',skin)+hat+path('M16 32h5 M35 31h5 M23 42 Q28 44 34 41','none'))
    png(name+'.png',svg(64,120,''.join(artwork)))
    (out/(name+'.rig.json')).write_text(json.dumps(dict(parts=parts,face=dict(joint='head',eyes=[[-12,-15],[8,-16]],mouth=[-2,-6],skin=skin))))
wall=path('M0 0H360V640H0Z','#b1b0a1')+path('M0 110L60 80V75L96 60V190H0Z','#77798b')+path('M218 83L256 46L298 70V50L360 16V201H218Z','#7b8283')
wall+=path('M0 128L360 91V485H0Z','#dda26a')+path('M0 132L360 91V135L0 178Z','#394e54')+path('M0 173L360 133V151L0 191Z','#d7bd84')
wall+=path('M24 220L331 196V394L24 410Z','#46545a')+path('M32 230L322 208V274L32 292Z','#f6d696')
wall+='<text x="45" y="270" font-family="DejaVu Sans" font-weight="bold" font-size="32" fill="#302634" stroke="none" transform="rotate(-4 45 270)">RADIO GANG</text>'
for i in range(17):
    x=i*19
    wall+=path(f'M{x+23} 305 l13 -1 m-13 12 l13 -1 m-13 12 l13 -1','none')
wall+=path('M0 402L360 381V475L0 505Z','#a66a53')+path('M0 494L360 466V640H0Z','#817c83')+path('M0 546L360 519 M80 540L43 640 M245 530L282 640','none')
wall+=path('M0 36 Q110 100 222 15 Q295 69 360 27 M0 49 Q123 108 225 23','none')
png('gang.png',svg(360,640,wall))
