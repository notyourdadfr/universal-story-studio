import {test,expect} from '@playwright/test';
import {mkdirSync} from 'node:fs';
test('produce Siaran Lokal in the 3D editor',async({page})=>{
 test.setTimeout(180000);const dir='evidence/creator';mkdirSync(dir,{recursive:true});
 await page.goto('http://127.0.0.1:8080/dashboard.html');await page.getByRole('link',{name:/Animasi 3D/}).click();
 const q=id=>page.locator('#'+id);
 await q('name').fill('Ajar');await q('editChar').click();await q('name').fill('Ning');await q('body').fill('#cb5665');await q('char-glasses').uncheck();await q('add').click();
 await q('env-name').fill('Taman Radio');await q('env-props').fill('hut,lamp,tree');await q('update').click();
 const lines=[[2.8,0,'walk','wide',''],[5.1,0,'talk','medium','Ning, radionya rusak. Dari tadi bunyinya hujan.'],[4.9,1,'wave','wide','Coba putar antenanya ke kiri, Jar.'],[5,0,'talk','low','Sudah. Kok yang basah malah tanganku?'],[5.2,1,'talk','medium','Itu bukan antena. Itu gagang payungku!'],[4,0,'talk','wide','Pantas. Siarannya lokal sekali.'],[3,1,'wave','orbit','Dan sekarang kita kebagian hujan.']];
 for(const [i,[duration,actor,action,shot,text]] of lines.entries()){if(i)await q('append').click();await q('actor').selectOption(String(actor));await q('duration').fill(String(duration));await q('action').selectOption(action);await q('shot').selectOption(shot);await q('dialog').fill(text);await q('apply').click()}
 await q('audio').setInputFiles('fixtures/radio/siaran.wav');await expect(q('status')).toContainText('Audio dimuat');
 await q('generate').click();await expect(q('prompt')).toHaveValue(/Taman Radio/);
 for(const [id,file] of [['charSheet','character.png'],['envSheet','world.png'],['backup','episode.json'],['export','episode']]){const waiting=page.waitForEvent('download',{timeout:120000});await q(id).click();const download=await waiting;await download.saveAs(dir+'/'+file+(id==='export'?'.'+download.suggestedFilename().split('.').pop():''))}
});
