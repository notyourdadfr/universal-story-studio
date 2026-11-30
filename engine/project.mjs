import {validateProject} from './core.mjs';
export const newProject=()=>({version:1,title:'',characters:[],environments:[],scenes:[]});
export function parseProject(raw){const p=JSON.parse(raw);if(p.version!==1)throw Error('Unsupported project version');const errors=validateProject(p);if(errors.length)throw Error(errors.join('\n'));return p;}
export function sceneAt(project,t){return project.scenes.find(s=>s.start<=t&&t<s.end)??null;}
export function referenced(project,id){return project.scenes.some(s=>s.environmentId===id||s.cast.includes(id));}
export function capabilities(scope=globalThis){return {videoEncoder:typeof scope.VideoEncoder==='function',audioEncoder:typeof scope.AudioEncoder==='function',indexedDB:!!scope.indexedDB,secureContext:scope.isSecureContext===true};}
