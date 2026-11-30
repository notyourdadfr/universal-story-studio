import test from 'node:test';import assert from 'node:assert/strict';import {pose,jointMatrix,resolveRig} from '../engine/rig.mjs';
test('idle mouth closed',()=>assert.equal(pose('idle',0).mouth,0));
test('voice clamped',()=>assert.equal(pose('talk',0,2).mouth,1));
test('walk opposing legs',()=>assert.ok(Math.abs(pose('walk',.1).leftLeg+pose('walk',.1).rightLeg)<1e-9));
test('hierarchy',()=>assert.equal(resolveRig([{id:'a',x:2,y:3},{id:'b',parent:'a',x:4,y:5}]).b[4],6));
test('rotation',()=>assert.ok(Math.abs(jointMatrix([1,0,0,1,0,0],0,0,Math.PI/2)[1]-1)<1e-9));
test('cycle rejected',()=>assert.throws(()=>resolveRig([{id:'a',parent:'a',x:0,y:0}])));