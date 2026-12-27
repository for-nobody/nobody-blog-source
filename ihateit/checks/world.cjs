// Load only the geometry/physics modules of this trusted source tree.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'),vm=require('node:vm');
const read=k=>fs.readFileSync(path.join(__dirname,'..','src',k),'utf8').replace(/\r\n/g,'\n');
const src=read('score.js').split('const worlds=')[0]+['world','harbor','streets'].map(k=>read(k+'.js')).join('\n');
const tests=`
let view;
for(view=0;view<3;view++){
  clearWorld();Object.assign(avatar,{x:0,z:5,yaw:0});stream(true);
  const origin=blocks.get('0,0'),a=origin.data.slice();
  let tri=0;
  for(const m of blocks.values()){
    assert(m.data.every(Number.isFinite));
    assert.equal(m.data.length%30,0);tri+=m.data.length/30;
  }
  if(view===1){
    // Recover threshold centers from the forward face of each 1.50 m granite
    // step. Exercise actual capsule collisions on both axes for all near plots.
    let doors=0;
    for(const m of blocks.values())if(m.near){
      const v=m.data;
      for(let k=0;k<v.length;k+=30){
        if(v[k+5]!==3||Math.abs(v[k+1]-.23)>.001||Math.abs(v[k+11]-.23)>.001||v[k+21]!==0)continue;
        if(Math.abs(Math.hypot(v[k]-v[k+10],v[k+2]-v[k+12])-1.5)>.001)continue;
        const x=(v[k]+v[k+10])*.5,z=(v[k+2]+v[k+12])*.5;
        const dx=x===v[k]?Math.sign(20-x):0,dz=z===v[k+2]?Math.sign(20-z):0;
        const target={x:m.ox+x,z:m.oz+z};
        const p={x:target.x-3*dx,z:target.z-3*dz};
        for(let n=0;n<66;n++)moveAxis(p,dx*.05,dz*.05);
        assert((p.x-target.x)*dx+(p.z-target.z)*dz>.24,'blocked doorstep '+JSON.stringify(target));
        doors++;
      }
    }
    assert(doors>=90);console.log('snow thresholds reached',doors);
  }
  function step(dx,dz,n){
    for(let i=0;i<n;i++){moveAxis(avatar,dx,dz);stream();assert.equal(blocks.size,25)}
  }
  step(0,.1,2000);assert(Math.abs(avatar.z-205)<.01);
  assert(!blocks.has('0,0'));
  step(0,-.1,2000);assert(Math.abs(avatar.z-5)<.01);
  const rebuilt=blocks.get('0,0');
  assert.notEqual(origin,rebuilt);
  assert(rebuilt.data.length===a.length&&rebuilt.data.every((v,i)=>v===a[i]),'street changed on return');
  assert.deepEqual(rebuilt.hits,origin.hits);
  step(0,-.1,50);step(-.1,0,900);
  assert(Math.abs(avatar.x+90)<.01);
  console.log('world',view,'OK | 200 m each way, reproducible origin, 90 m cross street, 25 chunks, triangles',tri);
}`;
vm.runInNewContext(src+tests,{console,assert,document:{body:{}},$:()=>({getContext:()=>({})}),all:()=>[],prefs:{motion:false},tau:2*Math.PI});
