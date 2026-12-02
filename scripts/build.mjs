import {mkdir,cp} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const path of ['index.html','hybrid.html','dashboard.html','manifest.webmanifest','studio-icon.svg','sw.js','engine','studio','sample','vendor'])await cp(path,'dist/'+path,{recursive:true});

await mkdir('dist/evidence/creator',{recursive:true});
await cp('evidence/creator/episode.json','dist/evidence/creator/episode.json');
