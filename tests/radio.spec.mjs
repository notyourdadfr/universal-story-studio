import {test,expect} from '@playwright/test';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
test('produce Siaran Lokal through the mobile workspace',async({page})=>{
 test.setTimeout(180000);await page.setViewportSize({width:360,height:740});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));const q=id=>page.locator('#'+id);
 const tab=n=>page.locator('[data-step="'+n+'"]').click();
 await page.goto('http://127.0.0.1:8080');await q('title').fill('Siaran Lokal · fixture produksi');await q('audio').setInputFiles('fixtures/radio/siaran.wav');await expect(q('status')).toContainText('Audio');
 await tab(1);
 for(const name of ['Ajar','Ning']){
  await q('charName').fill(name);await q('charFile').setInputFiles('fixtures/radio/'+name+'.png');await q('addChar').click();
  await expect(q('assets')).toContainText(name);
  if(name==='Ajar')await page.locator('summary').filter({hasText:'Rig mulut'}).click();
  await q('rigChar').selectOption({label:name});await q('rigFile').setInputFiles('fixtures/radio/'+name+'.rig.json');await q('rigImport').click();await expect(q('status')).toContainText('Rig diimpor');
 }
 await q('bgName').fill('Studio gang');await q('bgFile').setInputFiles('fixtures/radio/gang.png');await q('addEnv').click();await expect(q('assets')).toContainText('Studio gang');
 const scenes=[
 [2.8,'','', 'wide','walk','neutral'],[5.1,'Ajar','Ning, radionya rusak. Dari tadi bunyinya hujan.','medium','talk','confused'],
 [4.9,'Ning','Coba putar antenanya ke kiri, Jar.','wide','point','neutral'],[5,'Ajar','Sudah. Kok yang basah malah tanganku?','medium','react','surprised'],
 [5.2,'Ning','Itu bukan antena. Itu gagang payungku!','medium','point','annoyed'],[4,'Ajar','Pantas. Siarannya lokal sekali.','medium','shrug','embarrassed'],
 [3,'Ning','Dan sekarang kita kebagian hujan.','wide','nod','deadpan']];
 await tab(2);for(const b of await page.locator('#cast input').all())await b.check();
 for(const [duration,speaker,line,shot] of scenes){
  await q('duration').fill(String(duration));if(speaker)await q('speaker').selectOption({label:speaker});
  await q('shot').selectOption(shot);await q('dialog').fill(line);await q('addScene').click();await expect(q('status')).toContainText('Adegan ditambahkan');
 }
 await tab(5);await q('applyBlock').locator('xpath=ancestor::details/summary').click();
 for(let i=0;i<scenes.length;i++){
  const [duration,speaker,,,acting,expression]=scenes[i];await q('editScene').selectOption({index:i});
  await q('expression').selectOption(expression);await q('applyScene').click();await expect(q('status')).toContainText('Timeline diperbarui');
  for(const [name,x,other] of [['Ajar',.33,'Ning'],['Ning',.72,'Ajar']]){
   await q('blockActor').selectOption({label:name});await q('fromX').fill(String(!i&&name==='Ajar'?.10:x));await q('toX').fill(String(x));await q('actorHeight').fill('.40');
   await q('blockAction').selectOption(name===(speaker||'Ajar')?acting:'listen');await q('gazeTarget').selectOption({label:other});await q('actionOut').fill(String(Math.floor(duration*100)/100-.001));await q('blend').fill('.15');await q('applyBlock').click();await expect(q('status')).toContainText('Blocking tersimpan');
  }
 }
 await q('cameraSet').locator('xpath=ancestor::details/summary').click();
 for(const index of [1,3,4,5]){
  await q('editScene').selectOption({index});await q('cameraTime').fill('0');await q('cameraX').fill('.52');await q('cameraY').fill('.58');await q('cameraZoom').fill(index===4?'1.22':'1.14');await q('cameraSet').click();
 }
 await q('editScene').selectOption({index:6});
 for(const [t,z] of [[0,1.22],[2.8,1]]){await q('cameraTime').fill(String(t));await q('cameraZoom').fill(String(z));await q('cameraSet').click();await expect(q('status')).toContainText('Kamera diperbarui')}
 await tab(3);await q('width').selectOption('1080');await q('fps').selectOption('30');await tab(4);await q('save').click();await expect(q('status')).toContainText('Tersimpan');
 mkdirSync('evidence/radio',{recursive:true});
 const backup=page.waitForEvent('download');await q('backup').click();const file='evidence/radio/siaran-lokal.json';await (await backup).saveAs(file);
 const project=JSON.parse(readFileSync(file));expect(project.scenes).toHaveLength(7);expect(project.characters.every(c=>c.rig.parts.length>=14)).toBe(true);
 await page.reload();await tab(4);await page.getByText('JSON lanjutan',{exact:true}).click();await q('projectFile').setInputFiles(file);await q('import').click();await expect(q('status')).toContainText('JSON valid');
 for(const [w,h] of [[320,640],[740,360]]){await page.setViewportSize({width:w,height:h});for(const n of [0,1,2,3,4,5]){await tab(n);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)}}
 await page.setViewportSize({width:390,height:844});await tab(3);await q('seek').fill('14');await q('stage').screenshot({path:'evidence/radio/preview.png'});
 const video=page.waitForEvent('download',{timeout:120000});await q('offline').click();const result=await video;await result.saveAs('evidence/radio/siaran-lokal.'+result.suggestedFilename().split('.').pop());
 writeFileSync('evidence/radio/output.json',JSON.stringify({filename:'siaran-lokal.'+result.suggestedFilename().split('.').pop()}));expect(errors).toEqual([]);
});
