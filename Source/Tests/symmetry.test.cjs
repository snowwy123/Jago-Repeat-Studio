const test=require('node:test'),assert=require('node:assert/strict'),S=require('../Web/symmetry-engine.js');
const inside=(p,poly)=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>p[1])!==(d>p[1])&&p[0]<(c-a)*(p[1]-b)/(d-b)+a)hit=!hit}return hit};
test('there are seventeen symmetries',()=>assert.equal(new Set(S.groups.map(g=>g.id)).size,17));
for(const g of S.groups)test(g.id+' covers the plane once and repeats across its own tile',()=>{
 const cols=2,rows=2,w=240,h=S.ratio(g.id)?240*S.ratio(g.id):300,cw=w/cols,ch=h/rows,poly=S.domain(g.id,cw,ch);
 // Bring sample points back through every move: exactly one copy of the patch may hold each.
 for(let k=0;k<300;k++){const x=(k*.754877666+.011)%1*cw,y=(k*.569840291+.007)%1*ch;let n=0;for(const o of g.moves)for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)if(inside(S.unturn(o,x-(o.x+i)*cw,y-(o.y+j)*ch),poly))n++;assert.equal(n,1,g.id+' '+[x,y,n])}
 // Copies of a copy land on existing copies, so the moves really form a repeat.
 const key=p=>[p.x,p.y].map((v,i)=>{const m=i?h:w;return (Math.round(((v%m+m)%m)*50)/50%m).toFixed(1)}).join()+'|'+Math.round(((p.angle%360)+360)%360)%360+p.flip,first=S.orbit(g.id,{x:.13,y:.09,angle:0},cols,rows,w,h),keys=new Set(first.map(key));
 assert.equal(keys.size,first.length);for(const p of first)for(const q of S.orbit(g.id,{x:p.x/cw,y:p.y/ch,angle:p.angle,flip:p.flip},cols,rows,w,h))assert(keys.has(key({...q,angle:q.angle})),g.id+' '+key(q));
});
