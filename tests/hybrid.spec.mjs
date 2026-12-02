import {test,expect} from '@playwright/test';
import {mkdirSync} from 'node:fs';

test('3D preview and offline export',async({page})=>{
 test.setTimeout(process.env.HYBRID_1080 ? 600000 : 240000);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/hybrid.html');
 await page.locator('#name').fill('Nina');
 await page.locator('#add').click();
 await expect(page.locator('#cast')).toContainText('Nina');
 await page.locator('#action').selectOption('walk');
 await page.locator('#apply').click();
 await page.locator('#audio').setInputFiles('fixtures/radio/siaran.wav');
 await expect(page.locator('#status')).toContainText('Audio dimuat');
 await page.locator('#seek').fill('5');
 mkdirSync('evidence/hybrid',{recursive:true});
 await page.locator('#stage').screenshot({path:'evidence/hybrid/preview.png'});
 if(process.env.HYBRID_1080)await page.locator('#resolution').selectOption('1080');
 const download=page.waitForEvent('download',{timeout:process.env.HYBRID_1080 ? 540000 : 180000});
 await page.locator('#export').click();
 const result=await download;
 await result.saveAs((process.env.HYBRID_1080?'evidence/hybrid/episode-3d-1080.':'evidence/hybrid/episode-3d.')+result.suggestedFilename().split('.').pop());
 expect(errors).toEqual([]);
});
