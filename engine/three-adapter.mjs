import * as THREE from '../vendor/three.module.js';

const M=(g,c,p)=>{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:.9}));m.castShadow=m.receiveShadow=true;if(p)m.position.set(...p);return m};
const G=THREE;
function mkChar(c){const g=new G.Group(),r=new G.Group();g.add(r);const u=g.userData={rig:r};
r.add(M(new G.CylinderGeometry(.32,.4,.8,7),c.body,[0,1.05,0]));
const leg=x=>{const p=new G.Group();p.position.set(x,.65,0);p.add(M(new G.BoxGeometry(.24,.65,.26),c.pants,[0,-.32,0]),M(new G.BoxGeometry(.28,.12,.4),'#3a2a22',[0,-.62,.06]));r.add(p);return p};
u.ll=leg(-.15);u.rl=leg(.15);
const arm=x=>{const p=new G.Group();p.position.set(x,1.38,0);p.add(M(new G.CylinderGeometry(.1,.09,.62,6),c.body,[0,-.3,0]),M(new G.IcosahedronGeometry(.11,0),c.skin,[0,-.64,0]));r.add(p);return p};
u.la=arm(-.47);u.ra=arm(.47);
const h=new G.Group();h.position.set(0,1.75,0);r.add(h);u.hd=h;
h.add(M(new G.IcosahedronGeometry(.42,1),c.skin),M(new G.SphereGeometry(.45,8,6,0,6.283,0,1.75),c.hair,[0,.03,-.03]),M(new G.BoxGeometry(.14,.03,.04),'#7a3b2e',[0,-.2,.4]));
[-.15,.15].forEach(x=>{h.add(M(new G.BoxGeometry(.07,.13,.04),'#1b1b1b',[x,-.02,.4]));if(c.glasses)h.add(M(new G.TorusGeometry(.12,.018,5,12),'#222',[x,-.02,.42]))});
const sc=M(new G.TorusGeometry(.3,.07,5,9),c.accent,[0,1.5,0]);sc.rotation.x=Math.PI/2;r.add(sc);
g.scale.setScalar(c.size);return g}
function mkEnv(e){const g=new G.Group();let s=11;const rn=()=>(s=s*16807%2147483647)/2147483647;
g.add(M(new G.CylinderGeometry(15,15,.6,14),e.ground,[0,-.3,0]));
const dk=new G.Color(e.ground).offsetHSL(0,0,-.14),L=e.props.split(',').map(x=>x.trim()).filter(Boolean);
for(let i=0;i<e.density&&L.length;i++){const p=L[i%L.length],a=rn()*6.283,d=3.2+rn()*10.5,o=new G.Group(),k=.8+rn()*.6;
if(p=='tree')o.add(M(new G.CylinderGeometry(.14,.2,1.1,5),'#7a5233',[0,.55,0]),M(new G.ConeGeometry(.9,1.6,6),dk,[0,1.6,0]),M(new G.ConeGeometry(.65,1.3,6),dk,[0,2.4,0]));
else if(p=='rock')o.add(M(new G.DodecahedronGeometry(.5,0),'#8d8b86',[0,.3,0]));
else if(p=='hut')o.add(M(new G.BoxGeometry(1.4,1,1.2),'#c9a272',[0,.5,0]),M(new G.ConeGeometry(1.1,.8,4),'#9c4b34',[0,1.4,0]));
else if(p=='flower')o.add(M(new G.CylinderGeometry(.03,.03,.4,4),'#3f8a3f',[0,.2,0]),M(new G.IcosahedronGeometry(.13,0),'#ff7aa8',[0,.45,0]));
else if(p=='lamp')o.add(M(new G.CylinderGeometry(.05,.06,1.6,5),'#333',[0,.8,0]),M(new G.SphereGeometry(.16,6,5),'#ffe08a',[0,1.7,0]));
else o.add(M(new G.BoxGeometry(.7,.7,.7),'#b98f5a',[0,.35,0]));
o.position.set(Math.cos(a)*d,0,Math.sin(a)*d-1);o.rotation.y=rn()*6.283;o.scale.setScalar(k);g.add(o)}
for(let i=0;i<5;i++){const c=M(new G.IcosahedronGeometry(1.2+rn(),0),'#fff',[(rn()-.5)*30,9+rn()*3,-12-rn()*8]);c.castShadow=false;g.add(c)}
return g}

const disposeTree = root => {
 root.traverse(item => {
  item.geometry?.dispose();
  if (Array.isArray(item.material)) item.material.forEach(material => material.dispose());
  else item.material?.dispose();
 });
};
function anim(g,t,a){const u=g.userData,s=Math.sin;let y=0,ll=0,rl=0,la=0,ra=0,lz=-.08,rz=.08,hd=0;
if(a=='walk'){ll=s(t*7)*.6;rl=-ll;la=ll;ra=-ll;y=Math.abs(s(t*7))*.07}
else if(a=='wave'){rz=2.5+s(t*9)*.35;y=s(t*2)*.02}
else if(a=='jump'){y=Math.abs(s(t*5))*.7;rz=2.4;lz=-2.4;ll=rl=-.3}
else if(a=='talk'){hd=s(t*5)*.08;rz=.5+s(t*3)*.3;ra=-.4;la=s(t*2)*.15}
else{y=s(t*2)*.02;la=s(t*2)*.08;ra=-la}
u.ll.rotation.x=ll;u.rl.rotation.x=rl;u.la.rotation.x=la;u.ra.rotation.x=ra;u.la.rotation.z=lz;u.ra.rotation.z=rz;u.hd.rotation.x=hd;u.rig.position.y=y}


export function createThreeAdapter(canvas,{antialias=true}={}) {
 const renderer = new THREE.WebGLRenderer({antialias,preserveDrawingBuffer:true});
 renderer.setPixelRatio(1);
 const scene = new THREE.Scene();
 const camera = new THREE.PerspectiveCamera(38,1,.1,200);
 const hemi = new THREE.HemisphereLight(0xffffff,0x556655,.85);
 const sun = new THREE.DirectionalLight(0xffffff,.95);
 sun.position.set(6,10,6);
 scene.add(hemi,sun);
 let environment, actors=[];
 const ctx=canvas.getContext('2d');
 return {
  async initialize(){},
  async prepare(project){
   if(environment){scene.remove(environment);disposeTree(environment)}
   for(const actor of actors){scene.remove(actor);disposeTree(actor)}
   environment=mkEnv(project.environment);
   scene.add(environment);
   scene.background=new THREE.Color(project.environment.sky);
   scene.fog=new THREE.FogExp2(project.environment.sky,project.environment.fog);
   sun.color.set(project.environment.light);
   actors=project.characters.map(character=>{const actor=mkChar(character);scene.add(actor);return actor});
  },
  resize(width,height){canvas.width=width;canvas.height=height;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix()},
  render(project,time,view){
   const entry=project.scenes.find(s=>s.start<=time&&time<s.end) || project.scenes.at(-1);
   const elapsed=Math.max(0,time-(entry?.start||0));
   const duration=entry?entry.end-entry.start:1;
   actors.forEach((actor,i)=>{
    const action=entry?.actions?.[i]||'idle';
    actor.position.set((i-(actors.length-1)/2)*1.25,0,action==='walk'?-2+Math.min(elapsed/duration,1)*2:0);
    anim(actor,elapsed,action);
    actor.visible=!view || (view.kind==='character' && view.index===i);
    actor.rotation.y=view?.angle||0;
    if(view)actor.position.set(0,0,0);
   });
   const shots={wide:[0,3.6,9,0,1,0],medium:[0,1.9,5,0,1.3,0],close:[0,1.8,3,0,1.65,0],low:[1.5,.6,4,0,1.4,0],top:[0,13,.5,0,0,0]};
   const shot=entry?.camera==='orbit'?[Math.sin(elapsed*.5)*6,2.6,Math.cos(elapsed*.5)*6,0,1.2,0]:(shots[entry?.camera]||shots.wide);
   environment.visible=view?.kind!=='character';
   const position=view?.kind==='character'?[0,1.2,4,0,1.1,0]:view?.kind==='environment'?[5,6,10,0,.6,0]:shot;
   camera.position.set(...position.slice(0,3));camera.lookAt(...position.slice(3));
   renderer.render(scene,camera);
   ctx.drawImage(renderer.domElement,0,0,canvas.width,canvas.height);
  },
  dispose(){if(environment)disposeTree(environment);actors.forEach(disposeTree);renderer.dispose()}
 };
}
