'use strict';
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
const {Script}=require('node:vm');
module.exports=function render(){
  const read = file => readFileSync(new URL('src/'+file,pathToFileURL(__filename)),'utf8').replace(/\r\n?/g,'\n');
  let result = read('index.template.html');
  const replace = (name,value) => {
    const tag='@@'+name+'@@';
    if(result.split(tag).length!==2)throw Error('Missing or duplicate '+tag);
    result=result.replace(tag,()=>value);
  };
  const order='score audio ink player world materials streets harbor scenery gl raster effects controls locale boot'.split(' ');
  const js='(()=>{\n'+order.map(n=>read(n+'.js')).join('\n')+'\n})();';
  new Script(js);
  if(/<\/script\b/i.test(js))throw Error('Unexpected script delimiter');
  replace('JS',js);
  replace('CSS',read('style.css')+'\n'+read('locale.css'));
  for(const name of ['dusk','snow','alley']){
    const data=readFileSync(new URL('src/'+name+'.webp',pathToFileURL(__filename)));
    if(data.toString('ascii',8,12)!=='WEBP')throw Error(name);
    replace(name,'data:image/webp;base64,'+data.toString('base64'));
  }
  if(/@@\w+@@/.test(result)||/\bsrc\s*=\s*["'](?!data:)/i.test(result))throw Error('Unresolved asset reference');
  return result;
};
