import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
test('measure scheduled preview frames on a mobile viewport',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:8080');
 await page.locator('#sample').click();await expect(page.locator('#status')).toContainText('Demo dimuat');await page.locator('[data-step="3"]').click();
 await page.locator('#seek').fill('5');
 await page.evaluate(()=>{
  window.frameMarks=[];const ctx=document.querySelector('#stage').getContext('2d'),fill=ctx.fillRect.bind(ctx);
  ctx.fillRect=(...args)=>{if(args[2]===360&&args[3]===640)window.frameMarks.push(performance.now());return fill(...args)};
 });
 await page.locator('#play').click();await page.waitForTimeout(3000);await page.locator('#play').click();
 const metrics=await page.evaluate(()=>({frames:frameMarks.length,fps:(frameMarks.length-1)*1000/(frameMarks.at(-1)-frameMarks[0]),viewport:[innerWidth,innerHeight],resolution:[360,640]}));
 expect(metrics.frames).toBeGreaterThan(2);mkdirSync('evidence',{recursive:true});writeFileSync('evidence/preview-performance.json',JSON.stringify(metrics,null,2));
});
