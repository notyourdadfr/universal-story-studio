import {newProject,parseProject,capabilities} from '../engine/project.mjs';
import {storeProject,loadProject} from '../engine/storage.mjs';
const el=id=>document.getElementById(id), project=el('project'), status=el('status');
project.value=JSON.stringify(newProject(),null,2);
const action=(id,fn)=>el(id).addEventListener('click',async()=>{try{status.textContent=await fn();}catch(e){status.textContent='Error: '+e.message;}});
action('validate',()=>{parseProject(project.value);return 'Project valid';});
action('save',async()=>{await storeProject('current',parseProject(project.value));return 'Tersimpan lokal';});
action('load',async()=>{const p=await loadProject('current');if(!p)return 'Belum ada project tersimpan';project.value=JSON.stringify(parseProject(JSON.stringify(p)),null,2);return 'Project dimuat';});
action('health',()=>JSON.stringify(capabilities(),null,2));
