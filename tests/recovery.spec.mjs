import {test,expect} from '@playwright/test';
const url='http://127.0.0.1:8080';
test('recover durable edits and restart after renderer crash mid-export',async({page,context})=>{
 test.setTimeout(120000);
 await page.goto(url);await page.locator('#sample').click();
 await expect(page.locator('#status')).toContainText('Demo dimuat');
 await page.locator('#title').fill('Crash recovery fixture');
 await expect(page.locator('#draft option').filter({hasText:'Crash recovery fixture'})).toHaveCount(1);
 await page.locator('[data-step="3"]').click();await page.locator('#width').selectOption('1080');await page.locator('#fps').selectOption('30');
 await page.locator('#offline').click();await expect(page.locator('#status')).toContainText('Frame');
 const cdp=await context.newCDPSession(page),crashed=page.waitForEvent('crash');
 cdp.send('Page.crash').catch(()=>{});await crashed;await page.close();
 const recovered=await context.newPage();await recovered.goto(url);
 await expect(recovered.locator('#autoStatus')).toContainText('Ekspor terputus');
 await recovered.locator('[data-step="4"]').click();await recovered.locator('#restoreDraft').click();
 await expect(recovered.locator('#title')).toHaveValue('Crash recovery fixture');
 await recovered.locator('[data-step="3"]').click();await expect(recovered.locator('#width')).toHaveValue('1080');
 for(let attempt=0;attempt<2;attempt++){const download=recovered.waitForEvent('download');await recovered.locator('#offline').click();expect(await (await download).failure()).toBeNull();await expect(recovered.locator('#offline')).toBeEnabled()}
});
test('quota error leaves previous durable draft and backup available',async({page,context})=>{
 await page.goto(url);await page.locator('#title').fill('Durable draft');
 await expect(page.locator('#draft option')).toContainText('Durable draft');
 await page.evaluate(()=>{
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){if(this.name==='drafts')throw new DOMException('disk full','QuotaExceededError');return put.apply(this,args)};
 });
 await page.locator('#title').fill('Still in memory');await expect(page.locator('#autoStatus')).toContainText('QuotaExceededError');
 await page.locator('[data-step="4"]').click();const download=page.waitForEvent('download');await page.locator('#backup').click();expect(await (await download).failure()).toBeNull();
 await page.close();const next=await context.newPage();await next.goto(url);await next.locator('[data-step="4"]').click();await next.locator('#restoreDraft').click();await expect(next.locator('#title')).toHaveValue('Durable draft');
});
