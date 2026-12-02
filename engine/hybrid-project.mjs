const colors=['skin','hair','body','pants','accent'];
const validColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
export function validateHybridProject(value){
 if(!value||value.mode!=='3d'||value.version!==1)throw Error('Versi proyek 3D tidak dikenal');
 if(!Array.isArray(value.characters)||value.characters.length<1||value.characters.length>32)throw Error('Jumlah karakter tidak valid');
 for(const character of value.characters){
  if(!character||typeof character.name!=='string'||character.name.length>200||!colors.every(key=>validColor(character[key]))||!Number.isFinite(character.size)||character.size<.1||character.size>5)throw Error('Karakter tidak valid');
 }
 const e=value.environment;
 if(!e||typeof e.name!=='string'||typeof e.props!=='string'||e.props.length>1000||![e.sky,e.ground,e.light].every(validColor)||!Number.isFinite(e.fog)||e.fog<0||e.fog>.1||!Number.isInteger(e.density)||e.density<0||e.density>60)throw Error('Lingkungan tidak valid');
 if(!Array.isArray(value.scenes)||!value.scenes.length||value.scenes.length>200)throw Error('Adegan tidak valid');
 let previous=0;
 for(const scene of value.scenes){
  if(!Number.isFinite(scene.start)||!Number.isFinite(scene.end)||scene.start<previous||scene.end<=scene.start||scene.end>3600||typeof scene.text!=='string'||scene.text.length>10000||!['wide','medium','close','low','top','orbit'].includes(scene.camera)||!Array.isArray(scene.actions)||scene.actions.length>value.characters.length||scene.actions.some(action=>!['idle','walk','talk','wave','jump'].includes(action)))throw Error('Data adegan tidak valid');
  previous=scene.end;
 }
 if(value.audioBlob!=null&&!(value.audioBlob instanceof Blob))throw Error('Audio tidak valid');
 return value;
}
