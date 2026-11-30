import test from 'node:test';import assert from 'node:assert/strict';import {alignment,shapeAt} from '../engine/alignment.mjs';
test('manual cues close in gaps and change at explicit boundaries',()=>{
 const cues=alignment([{start:.1,end:.3,shape:'A'},{start:.3,end:.6,shape:'MBP'}],1);
 assert.equal(shapeAt(cues,.05),'closed');assert.equal(shapeAt(cues,.1),'A');assert.equal(shapeAt(cues,.3),'MBP');assert.equal(shapeAt(cues,.6),'closed');
 assert.throws(()=>alignment([...cues,cues[0]],1));
});
