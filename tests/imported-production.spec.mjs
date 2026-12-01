import {test,expect} from '@playwright/test';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

test('imported station storyboard, custom rigs and eight large unique backgrounds',async({page,browser})=>{
 test.setTimeout(180000);
 await page.goto('http://127.0.0.1:8080');await page.setViewportSize({width:390,height:844});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.locator('[data-step="4"]').click();await page.getByText('JSON lanjutan',{exact:true}).click();
 const storyboard=await page.evaluate(()=>{
  function png(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));return c.toDataURL()}
  function block(w,h,color){return png(w,h,g=>{g.fillStyle='#202334';g.fillRect(0,0,w,h);g.fillStyle=color;g.fillRect(2,2,w-4,h-4)})}
  function rig(id,color){const parts=[];
   for(const [side,x] of [['left',22],['right',39]]){
    for(const [name,parent,y,len] of [['Leg',null,74,20],['Shin',side+'Leg',18,22],['Foot',side+'Shin',20,9]]){
     parts.push({id:side+name,parent,x:parent?0:x,y,pivotX:5,pivotY:2,src:block(name==='Foot'?18:12,len,color)});
    }
   }
   parts.push({id:'body',x:11,y:37,src:block(41,40,color)},{id:'head',x:15,y:6,src:png(34,34,g=>{g.fillStyle='#d5ae73';g.fillRect(0,0,34,34);g.fillStyle='#223';g.fillRect(2,0,32,9);g.fillRect(8,16,4,3);g.fillRect(22,16,4,3);g.fillRect(14,25,10,2)})});
   for(const [side,x] of [['left',11],['right',47]])for(const [n,parent,y,len] of [['Arm',null,41,17],['Forearm',side+'Arm',15,14],['Hand',side+'Forearm',12,8]])parts.push({id:side+n,parent,x:parent?0:x,y,pivotX:4,pivotY:2,src:block(10,len,color)});
   return {id,name:id,src:png(64,120,()=>{}),rig:{parts}};
  }
  const characters=[rig('Marshal','#8cbcc6'),rig('Courier','#c98772'),rig('Porter','#a8ab71')];
  const environments=Array.from({length:8},(_,i)=>({id:'platform'+i,name:'Platform '+i,src:png(2048,1536,g=>{
   g.fillStyle='hsl('+i*13+' 33% 71%)';g.fillRect(0,0,2048,1536);
   for(let j=0;j<80;j++){g.fillStyle='hsl('+((j*7+i*29)%360)+' 22% '+(30+j%25)+'%)';g.fillRect(j*37%2048,250+(j*13+i*17)%500,27+i,850)}
   g.fillStyle='#494953';g.fillRect(0,1170,2048,366);g.fillStyle='#d6b986';g.fillRect(0,1210,2048,18);
  })}));
  const scenes=environments.map((env,i)=>({id:'scene'+i,start:i*15,end:(i+1)*15,cast:characters.map(c=>c.id),environmentId:env.id,speakerId:'Courier',shot:'wide',text:'Peron '+(i+1),actions:{Marshal:i%2?'stand':'sit',Courier:'walk',Porter:'listen'},blocking:{Marshal:{x:.18,height:.32},Courier:{fromX:.40,x:.58,height:.40,travelDuration:12},Porter:{x:.80,height:.35}}}));
  return JSON.stringify({version:1,title:'Stasiun · imported rig fixture',characters,environments,scenes});
 });
 await page.locator('#projectFile').setInputFiles({name:'station.json',mimeType:'application/json',buffer:Buffer.from(storyboard)});
 await page.locator('#import').click();await expect(page.locator('#status')).toContainText('JSON valid');
 await page.locator('[data-step="0"]').click();await page.locator('#audio').setInputFiles('sample/dialogue.wav');await expect(page.locator('#status')).toContainText('Audio');
 await page.locator('[data-step="1"]').click();await page.getByText('Editor sendi',{exact:true}).click();await expect(page.locator('.joint option')).toHaveCount(14);await page.locator('.joint').selectOption('leftHand');await page.locator('.front').click();
 await page.locator('[data-step="4"]').click();await page.locator('#save').click();await expect(page.locator('#status')).toContainText('Tersimpan');
 await page.reload();await page.locator('[data-step="4"]').click();await page.locator('#load').click();await expect(page.locator('#status')).toContainText('Dimuat');
 await page.locator('[data-step="3"]').click();await page.locator('#seek').fill('6');
 mkdirSync('evidence',{recursive:true});await page.locator('#stage').screenshot({path:'evidence/imported-preview.png'});
 const cdp=await browser.newBrowserCDPSession();let peak=0,complete=0;
 async function memory(){
  const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');let sum=0;
  for(const {id} of processInfo){try{const m=readFileSync('/proc/'+id+'/smaps_rollup','utf8').match(/^Pss:\s+(\d+)/m);sum+=Number(m[1])*1024}catch{return}}
  peak=Math.max(peak,sum);complete++;
 }
 const start=Date.now();await memory();const baseline=peak,timer=setInterval(()=>memory().catch(()=>{}),500);
 try{const d=page.waitForEvent('download',{timeout:120000});await page.locator('#offline').click();const result=await d;
 const path='evidence/imported-120s.'+result.suggestedFilename().split('.').pop();await result.saveAs(path);
 const n=execFileSync('ffprobe',['-v','error','-select_streams','v','-count_frames','-show_entries','stream=nb_read_frames','-of','csv=p=0',path]).toString().trim();expect(n).toBe('2880');
 writeFileSync('evidence/imported-benchmark.json',JSON.stringify({path,frames:Number(n),elapsedMs:Date.now()-start,processPssBaselineBytes:baseline||null,sampledPeakProcessPssBytes:peak||null,completeProcessSamples:complete,uniqueImages:[8,2048,1536],rigs:3},null,2));
 }finally{clearInterval(timer);await cdp.detach()}
 expect(errors).toEqual([]);
});
