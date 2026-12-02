import {mkdir,cp} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const path of ['index.html','hybrid.html','manifest.webmanifest','studio-icon.svg','sw.js','engine','studio','sample','vendor'])await cp(path,'dist/'+path,{recursive:true});
