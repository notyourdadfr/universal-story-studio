import {test,expect} from '@playwright/test';
import {writeFileSync,mkdirSync} from 'node:fs';

test('measure 3D software rendering at native resolution',async({page})=>{
 test.setTimeout(120000);
 await page.goto('http://127.0.0.1:8080/hybrid.html');
 const results=await page.evaluate(async()=>{
  const {createThreeAdapter}=await import('/engine/three-adapter.mjs');
  const canvas=document.createElement('canvas'),adapter=createThreeAdapter(canvas);
  const c={name:'A',skin:'#e7b08a',hair:'#2a1c18',body:'#e0a82e',pants:'#2f3e5c',accent:'#d9534f',glasses:true,size:1};
  const project={characters:[c,c],environment:{name:'Taman',props:'tree,rock,flower',sky:'#8fd3ff',ground:'#58a55c',light:'#fff1c9',fog:.02,density:18},scenes:[{start:0,end:30,camera:'wide',actions:['walk','idle'],text:''}]};
  const start=performance.now();await adapter.initialize();await adapter.prepare(project);const prepareMs=performance.now()-start;
  const measurements=[];
  for(const width of [360,1080]){
   adapter.resize(width,width*16/9);
   adapter.render(project,0);
   const times=[];
   for(let i=0;i<6;i++){const before=performance.now();adapter.render(project,i/30);times.push(performance.now()-before)}
   measurements.push({width,height:canvas.height,frameMs:times});
  }
  const gl=document.createElement('canvas').getContext('webgl');
  const extension=gl?.getExtension('WEBGL_debug_renderer_info');
  const renderer=extension?gl.getParameter(extension.UNMASKED_RENDERER_WEBGL):'unavailable';
  adapter.dispose();
  const fastCanvas=document.createElement('canvas'),fast=createThreeAdapter(fastCanvas,{antialias:false});
  await fast.initialize();await fast.prepare(project);fast.resize(1080,1920);fast.render(project,0);
  const noAntialiasMs=[];for(let i=0;i<6;i++){const before=performance.now();fast.render(project,i/30);noAntialiasMs.push(performance.now()-before)}
  fast.dispose();gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return {prepareMs,measurements,noAntialiasMs,renderer,userAgent:navigator.userAgent,shadows:'disabled'};
 });
 mkdirSync('evidence/hybrid',{recursive:true});writeFileSync('evidence/hybrid/profile.json',JSON.stringify(results,null,2));
 expect(results.measurements[1].height).toBe(1920);
});
