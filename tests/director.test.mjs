import test from 'node:test';import assert from 'node:assert/strict';import {direct} from '../engine/director.mjs';
const s={start:0,end:5,cast:['a','b','c'],speakerId:'b'};
test('dynamic cast',()=>assert.equal(direct(s,0).actors.length,3));
test('speaker isolation',()=>assert.deepEqual(direct(s,2).actors.filter(a=>a.talking).map(a=>a.id),['b']));
test('automatic camera',()=>{assert.equal(direct(s,0).zoom,1);assert.ok(direct(s,2).zoom>1)});
test('deterministic',()=>assert.deepEqual(direct(s,2),direct(s,2)));
test('blocking',()=>assert.equal(direct({...s,blocking:{a:{x:.4}}},0).actors[0].x,.4));
test('close framing',()=>{const p=direct({...s,shot:'close'},2);assert.ok(p.cx>=.5/p.zoom&&p.cx<=1-.5/p.zoom)});
