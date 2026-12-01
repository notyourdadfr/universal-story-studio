import {validateProject} from './core.mjs';
export const newProject=()=>({version:2,aspectRatio:'9:16',exportSettings:{width:360,fps:24,format:'auto'},title:'',characters:[],environments:[],scenes:[]});
export function migrateProject(value){
 if(![1,2].includes(value?.version))throw Error('Unsupported project version');
 const invalid=validateProject(value);if(invalid.length)throw Error(invalid.join('; '));
 const p={...newProject(),...value,version:2};
 if(![360,540,720,1080].includes(p.exportSettings?.width)||![24,30].includes(p.exportSettings.fps)||!['auto','webm'].includes(p.exportSettings.format))throw Error('Invalid export settings');
 const errors=validateProject(p);if(errors.length)throw Error(errors.join('\n'));return p;
}
export function parseProject(raw){return migrateProject(JSON.parse(raw))}
export function sceneAt(project,t){return project.scenes.find(s=>s.start<=t&&t<s.end)??null;}
export function referenced(project,id){return project.scenes.some(s=>s.environmentId===id||s.cast.includes(id));}
export function capabilities(scope=globalThis){return {videoEncoder:typeof scope.VideoEncoder==='function',audioEncoder:typeof scope.AudioEncoder==='function',indexedDB:!!scope.indexedDB,secureContext:scope.isSecureContext===true};}
