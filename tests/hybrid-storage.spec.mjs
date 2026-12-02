import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

test('3D audio survives reload, backup import and a malformed import',async({page},testInfo)=>{
 await page.goto('http://127.0.0.1:8080/hybrid.html');
 await page.locator('#name').fill('Sari');
 await page.locator('#add').click();
 await page.locator('#audio').setInputFiles('fixtures/radio/siaran.wav');
 await expect(page.locator('#status')).toContainText('tersimpan otomatis');
 await page.reload();
 await expect(page.locator('#status')).toContainText('Proyek dan audio dipulihkan');
 await expect(page.locator('#cast')).toContainText('Sari');
 const download=page.waitForEvent('download');await page.locator('#backup').click();
 const backup=testInfo.outputPath('backup.json');await (await download).saveAs(backup);
 expect(JSON.parse(readFileSync(backup)).audioSrc).toMatch(/^data:audio\//);
 await page.locator('#restore').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"mode":"3d","version":1,"characters":[]}')});
 await expect(page.locator('#status')).toContainText('Gagal memulihkan');
 await expect(page.locator('#cast')).toContainText('Sari');
 await page.locator('#restore').setInputFiles(backup);
 await expect(page.locator('#status')).toContainText('Proyek dan audio dipulihkan');
 await page.reload();
 await expect(page.locator('#status')).toContainText('Proyek dan audio dipulihkan');
 await expect(page.locator('#cast')).toContainText('Sari');
});

test('storage failure is reported without clearing the active project',async({page})=>{
 await page.addInitScript(()=>{indexedDB.open=()=>{throw new DOMException('quota unavailable','QuotaExceededError')}});
 await page.goto('http://127.0.0.1:8080/hybrid.html');
 await page.locator('#name').fill('Bima');await page.locator('#add').click();
 await expect(page.locator('#status')).toContainText('Penyimpanan gagal');
 await expect(page.locator('#cast')).toContainText('Bima');
});

test('cancelled 3D export retains project and can restart',async({page})=>{
 test.setTimeout(90000);
 await page.goto('http://127.0.0.1:8080/hybrid.html');
 await page.locator('#name').fill('Raka');await page.locator('#add').click();
 await page.locator('#export').click();
 await expect(page.locator('#status')).toContainText('Frame', {timeout:30000});
 await page.locator('#cancel').click();
 await expect(page.locator('#status')).toContainText('Ekspor gagal', {timeout:30000});
 await page.reload();
 await expect(page.locator('#cast')).toContainText('Raka');
 await page.locator('#export').click();
 await expect(page.locator('#status')).toContainText('Frame', {timeout:30000});
 await page.locator('#cancel').click();
 await expect(page.locator('#status')).toContainText('Ekspor gagal', {timeout:30000});
});

test('3D project recovers after a renderer crash during export',async({page,context})=>{
 test.setTimeout(90000);
 await page.goto('http://127.0.0.1:8080/hybrid.html');
 await page.locator('#name').fill('Nara');await page.locator('#add').click();
 await page.locator('#audio').setInputFiles('fixtures/radio/siaran.wav');
 await expect(page.locator('#status')).toContainText('tersimpan otomatis');
 await page.locator('#export').click();
 await expect(page.locator('#status')).toContainText('Frame',{timeout:30000});
 const cdp=await context.newCDPSession(page),crashed=page.waitForEvent('crash');
 cdp.send('Page.crash').catch(()=>{});await crashed;await page.close();
 const recovered=await context.newPage();await recovered.goto('http://127.0.0.1:8080/hybrid.html');
 await expect(recovered.locator('#status')).toContainText('Ekspor terputus');
 await expect(recovered.locator('#cast')).toContainText('Nara');
 const download=recovered.waitForEvent('download');await recovered.locator('#backup').click();
 const backup=await download;expect(JSON.parse(readFileSync(await backup.path())).audioSrc).toMatch(/^data:audio\//);
});
