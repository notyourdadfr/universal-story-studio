import test from 'node:test';import assert from 'node:assert/strict';import {newProject,parseProject,sceneAt,referenced,capabilities} from '../engine/project.mjs';
test('empty project roundtrip',()=>assert.deepEqual(parseProject(JSON.stringify(newProject())),newProject()));
test('unsupported version',()=>assert.throws(()=>parseProject('{"version":99}')));
test('scene boundary',()=>{const p={scenes:[{start:0,end:2},{start:2,end:4}]};assert.equal(sceneAt(p,2),p.scenes[1]);assert.equal(sceneAt(p,4),null)});
test('asset references',()=>{const p={scenes:[{environmentId:'e',cast:['c']}]};assert.equal(referenced(p,'c'),true);assert.equal(referenced(p,'x'),false)});
test('capability detection',()=>assert.equal(capabilities({}).videoEncoder,false));
test('legacy projects retain content and gain export settings',()=>{const p=parseProject(JSON.stringify({version:1,title:'Legacy',characters:[],scenes:[],environments:[]}));assert.equal(p.version,2);assert.equal(p.title,'Legacy');assert.equal(p.exportSettings.fps,24);assert.throws(()=>parseProject('{"version":2}'))});
