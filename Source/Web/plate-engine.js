// SPDX-License-Identifier: MIT
// Splits flat artwork into one plate per ink. Every pixel is read as one colour, or as the soft
// edge between two, so anti-aliased edges stay smooth on each plate.
(function(root){
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
// Coverage of each colour (paper first, then inks) for one pixel, as a short list of [index, amount].
function mixer(colours){
 const c=colours.map(rgb),memo=new Map();
 return (r,g,b)=>{const key=r>>1<<16|g>>1<<8|b>>1;let best=memo.get(key);if(best)return best;let low=Infinity;
  for(let i=0;i<c.length;i++){const d=(r-c[i][0])**2+(g-c[i][1])**2+(b-c[i][2])**2;if(d<low){low=d;best=[[i,1]]}}
  if(low>12)for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++){const x=c[j][0]-c[i][0],y=c[j][1]-c[i][1],z=c[j][2]-c[i][2],len=x*x+y*y+z*z;if(!len)continue;const t=Math.max(0,Math.min(1,((r-c[i][0])*x+(g-c[i][1])*y+(b-c[i][2])*z)/len)),d=(r-c[i][0]-t*x)**2+(g-c[i][1]-t*y)**2+(b-c[i][2]-t*z)**2;if(d+4<low){low=d;best=[[i,1-t],[j,t]]}}
  if(memo.size<300000)memo.set(key,best);return best};
}
// Returns one 0-255 coverage array per ink. Transparent pixels count as paper.
function split(data,colours){
 const mix=mixer(colours),paper=rgb(colours[0]),n=data.length/4,plates=colours.slice(1).map(()=>new Uint8ClampedArray(n));
 for(let i=0,p=0;i<n;i++,p+=4){const a=data[p+3]/255;if(!a)continue;const at=k=>data[p+k]*a+paper[k]*(1-a);for(const [k,v] of mix(at(0),at(1),at(2)))if(k)plates[k-1][i]=Math.round(v*255)}
 return plates;
}
// The main colours of a picture, for photographs and textures without named inks.
function find(data,count){
 const bins=new Map();for(let p=0;p<data.length;p+=4){if(data[p+3]<128)continue;const k=data[p]>>4<<8|data[p+1]>>4<<4|data[p+2]>>4,e=bins.get(k)||[0,0,0,0];e[0]+=data[p];e[1]+=data[p+1];e[2]+=data[p+2];e[3]++;bins.set(k,e)}
 const all=[...bins.values()].map(e=>[e[0]/e[3],e[1]/e[3],e[2]/e[3],e[3]]).sort((a,b)=>b[3]-a[3]).filter((e,i)=>!i||e[3]>data.length/4*.0015);if(!all.length)return [];
 const dist=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2,picks=[all[0]];
 while(picks.length<Math.min(count,all.length)){let best=null,score=0;for(const e of all){const s=Math.min(...picks.map(q=>dist(e,q)))*Math.sqrt(e[3]);if(s>score){score=s;best=e}}if(!best||Math.min(...picks.map(q=>dist(best,q)))<1200)break;picks.push(best)}
 for(let turn=0;turn<8;turn++){const sums=picks.map(()=>[0,0,0,0]);for(const e of all){let k=0;picks.forEach((q,i)=>{if(dist(e,q)<dist(e,picks[k]))k=i});for(let j=0;j<3;j++)sums[k][j]+=e[j]*e[3];sums[k][3]+=e[3]}sums.forEach((s,i)=>{if(s[3])picks[i]=[s[0]/s[3],s[1]/s[3],s[2]/s[3],s[3]]})}
 return picks.sort((a,b)=>b[3]-a[3]).map(q=>'#'+q.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''));
}
const api={split,find,rgb};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RepeatPlates=api;
})(globalThis);
