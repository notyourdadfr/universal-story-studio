export function openStore(factory=globalThis.indexedDB){return new Promise((resolve,reject)=>{if(!factory)return reject(Error('IndexedDB unavailable'));const r=factory.open('universal-story-studio',2);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('previous'))r.result.createObjectStore('previous');if(!r.result.objectStoreNames.contains('projects'))r.result.createObjectStore('projects');};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Database blocked'));r.onsuccess=()=>resolve(r.result);});}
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
