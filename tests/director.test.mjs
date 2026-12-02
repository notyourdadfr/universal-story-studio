import test from 'node:test';import assert from 'node:assert/strict';import {direct} from '../engine/director.mjs';
const s={start:0,end:5,cast:['a','b','c'],speakerId:'b'};
test('dynamic cast',()=>assert.equal(direct(s,0).actors.length,3));
test('speaker isolation',()=>assert.deepEqual(direct(s,2).actors.filter(a=>a.talking).map(a=>a.id),['b']));
test('automatic camera',()=>{assert.equal(direct(s,0).zoom,1);assert.ok(direct(s,2).zoom>1)});
test('deterministic',()=>assert.deepEqual(direct(s,2),direct(s,2)));
test('blocking',()=>assert.equal(direct({...s,blocking:{a:{x:.4}}},0).actors[0].x,.4));
test('close framing',()=>{const p=direct({...s,shot:'close'},2);assert.ok(p.cx>=.5/p.zoom&&p.cx<=1-.5/p.zoom)});
test('keyframes interpolate in scene-local time and keep the view on stage',()=>{
 const keys=[{time:0,cx:.4,cy:.5,zoom:1.5},{time:2,cx:.6,cy:.5,zoom:2.5}];
 const shot={...s,start:10,end:14,cameraKeys:keys,blocking:{a:{depth:3,rotation:90,gazeId:'b'}}};
 const frame=direct(shot,11);assert.equal(frame.zoom,2);assert.equal(frame.cx,.5);
 assert.equal(frame.actors[0].angle,Math.PI/2);assert.equal(frame.actors[0].depth,3);assert.equal(frame.actors[0].gazeId,'b');
 const edge=direct({...shot,cameraKeys:[{time:0,cx:0,cy:1,zoom:2}]},12);
 assert.equal(edge.cx,.25);assert.equal(edge.cy,.75);
});
