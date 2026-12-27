const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
let called=0;
const hexo={base_dir:path.join(root,'..','hexo-core'),extend:{generator:{register:(id,fn)=>{
  called++;assert.equal(id,'ihateit-city');
  const route=fn();
  assert.equal(route.path,'ihateit/index.html');assert(!('layout' in route));
  assert(Buffer.from(route.data).equals(fs.readFileSync(path.join(root,'dist','ihateit','index.html'))));
}}}};
vm.runInNewContext(fs.readFileSync(path.join(hexo.base_dir,'scripts','ihateit.js'),'utf8'),{hexo,require});
assert.equal(called,1);
console.log('Hexo adapter mock OK | raw route matches standalone build');
