import {test,expect} from '@playwright/test';
import {writeFileSync,mkdirSync} from 'node:fs';
test('recover last revision, then export 60s with four actors and 64 library assets',async({page})=>{
 test.setTimeout(120000);
 await page.goto('http://127.0.0.1:8080');
 await page.evaluate(async()=>{
  const {sample}=await import('/studio/sample.mjs'),{storeProject}=await import('/engine/storage.mjs');
  const p=await sample();p.title='Legacy';await storeProject('bench',p);
  p.title='Complex';
  const extras=['left','right'].map((id,i)=>({...structuredClone(p.characters[i]),id}));p.characters.push(...extras);
  const original=p.environments[0];for(let i=1;i<=64;i++)p.environments.push({...original,id:'env'+i});
  for(const s of p.scenes){s.cast.push('left','right');s.blocking.left={x:.08,height:.32};s.blocking.right={x:.90,height:.32}}
  p.scenes.push(...p.scenes.map(s=>({...s,id:s.id+'b',start:s.start+30,end:s.end+30})));
  await storeProject('bench',p);
 });
 await page.reload();await page.locator('[data-step="4"]').click();await page.locator('#projects').selectOption('bench');
 await page.locator('#recover').click();await expect(page.locator('#title')).toHaveValue('Legacy');
 await page.locator('#load').click();await expect(page.locator('#title')).toHaveValue('Complex');
 await page.locator('[data-step="3"]').click();await page.locator('#format').selectOption('webm');
 const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');
 let peak=0;const read=async()=>{const {metrics}=await cdp.send('Performance.getMetrics');peak=Math.max(peak,metrics.find(m=>m.name==='JSHeapUsedSize').value)};
 await read();const baseline=peak,t=Date.now(),timer=setInterval(()=>read().catch(()=>{}),100);
 try{const result=page.waitForEvent('download');await page.locator('#offline').click();const file=await result;expect(await file.failure()).toBeNull()}
 finally{clearInterval(timer)}
 mkdirSync('evidence',{recursive:true});writeFileSync('evidence/complex.json',JSON.stringify({duration:60,actors:4,libraryEnvironments:65,width:360,fps:24,exportMs:Date.now()-t,baselineJsHeap:baseline,sampledPeakJsHeap:peak},null,2));
});
test('a failed IndexedDB transaction preserves the last saved revision',async({page})=>{
 await page.goto('http://127.0.0.1:8080');
 const result=await page.evaluate(async()=>{
  const {storeProject,loadProject}=await import('/engine/storage.mjs');await storeProject('fault',{title:'saved'});
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){const request=put.apply(this,args);if(this.name==='previous')this.transaction.abort();return request};
  try{await storeProject('fault',{title:'lost'});return 'unexpected success'}catch{}finally{IDBObjectStore.prototype.put=put}
  return (await loadProject('fault')).title;
 });
 expect(result).toBe('saved');
});
