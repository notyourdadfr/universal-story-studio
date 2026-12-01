import {test,expect} from '@playwright/test';
test('edit rig, dialogue mix, manual mouth cue and invalid image',async({page})=>{
 await page.goto('http://127.0.0.1:8080');await page.locator('#sample').click();await expect(page.locator('#status')).toContainText('Demo dimuat');
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.locator('[data-step="1"]').click();await page.getByText('Editor sendi',{exact:true}).click();
 await page.locator('.joint').selectOption('leftArm');await page.locator('details canvas').click({position:{x:100,y:140}});
 await page.locator('.front').click();
 await page.locator('#charName').fill('bad');await page.locator('#charFile').setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('invalid')});
 await page.locator('#addChar').click();await expect(page.locator('#status')).toContainText('Gagal');
 await page.locator('[data-step="2"]').click();await page.getByText('Audio per adegan',{exact:true}).click();await page.locator('#trackScene').selectOption('s1');
 await page.locator('#trackFile').setInputFiles('sample/dialogue.wav');await page.locator('#trackTrim').fill('5');await page.locator('#addTrack').click();await expect(page.locator('#status')).toContainText('Klip terpasang');
 await page.locator('[data-step="5"]').click();await page.locator('#editScene').selectOption('s1');await page.getByText('Viseme manual',{exact:false}).first().click();
 await page.locator('#cueShape').selectOption('O');await page.locator('#cueAdd').click();await expect(page.locator('#status')).toContainText('1 viseme');
 await page.locator('#splitOffset').fill('1');await page.locator('#splitScene').click();await expect(page.locator('#status')).toContainText('Timeline diperbarui');
 await expect(page.locator('#editScene option')).toHaveCount(7);
 expect(errors).toEqual([]);
});
