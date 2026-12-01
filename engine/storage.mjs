export function openStore(factory=globalThis.indexedDB){return new Promise((resolve,reject)=>{if(!factory)return reject(Error('IndexedDB unavailable'));const r=factory.open('universal-story-studio',3);r.onupgradeneeded=()=>{for(const name of ['drafts','draftIndex','exports'])if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name);if(!r.result.objectStoreNames.contains('previous'))r.result.createObjectStore('previous');if(!r.result.objectStoreNames.contains('projects'))r.result.createObjectStore('projects');};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Database blocked'));r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result)};});}
export async function storeProject(key,value){const db=await openStore();try{await new Promise((resolve,reject)=>{const tx=db.transaction(['projects','previous'],'readwrite');const store=tx.objectStore('projects'),old=store.get(key);old.onsuccess=()=>{store.put(value,key);if(old.result)tx.objectStore('previous').put(old.result,key)};tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
export async function loadProject(key,store='projects'){const db=await openStore();try{return await new Promise((resolve,reject)=>{const r=db.transaction(store).objectStore(store).get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}}
export async function projectKeys(){
 const db=await openStore();
 try{return await new Promise((resolve,reject)=>{
  const r=db.transaction('projects').objectStore('projects').getAllKeys();
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 })}finally{db.close()}
}
export async function removeProject(key){
 const db=await openStore();
 try{await new Promise((resolve,reject)=>{
  const tx=db.transaction(['projects','previous'],'readwrite');tx.objectStore('previous').delete(key);
  tx.objectStore('projects').delete(key);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
 })}finally{db.close()}
}
export async function journal(stores,write){
 const db=await openStore();
 try{await new Promise((ok,fail)=>{
  const tx=db.transaction(stores,'readwrite',{durability:'strict'});
  tx.oncomplete=ok;tx.onabort=()=>fail(tx.error||Error('Transaksi dibatalkan'));
  try{write(tx)}catch(e){tx.abort();fail(e)}
 })}finally{db.close()}
}
export async function draftIndex(){
 const db=await openStore();
 try{return await new Promise((ok,fail)=>{const r=db.transaction('draftIndex').objectStore('draftIndex').getAll();r.onsuccess=()=>ok(r.result.sort((a,b)=>b.time-a.time));r.onerror=()=>fail(r.error)})}finally{db.close()}
}
