import {test,expect} from '@playwright/test';
test('mobile production workflow',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080');
 await page.locator('[data-step="1"]').click();
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWZkAAAAASUVORK5CYII=','base64');
 for(const [kind,name,button] of [['char','Actor A','addChar'],['char','Actor B','addChar'],['bg','Room','addEnv']]){
 await page.locator('#'+kind+'Name').fill(name);await page.locator('#'+kind+'File').setInputFiles({name:'asset.png',mimeType:'image/png',buffer:png});await page.locator('#'+button).click();await expect(page.locator('#assets')).toContainText(name);
 }
 await page.locator('[data-step="2"]').click();await page.locator('#cast input').nth(0).check();await page.locator('#cast input').nth(1).check();await page.locator('#duration').fill('1');await page.locator('#dialog').fill('Hello');await page.locator('#addScene').click();await expect(page.locator('#list')).toContainText('Hello');
 await page.locator('[data-step="4"]').click();await page.locator('#save').click();await expect(page.locator('#status')).toContainText('Tersimpan');await page.reload();await page.locator('[data-step="4"]').click();await page.locator('#load').click();await expect(page.locator('#status')).toContainText('Dimuat');
 await page.locator('[data-step="3"]').click();await page.locator('#play').click();await page.waitForTimeout(1300);expect(Number(await page.locator('#seek').inputValue())).toBeGreaterThan(.9);
 expect(errors).toEqual([]);
});