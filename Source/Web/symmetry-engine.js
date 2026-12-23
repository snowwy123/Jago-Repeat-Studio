// SPDX-License-Identifier: MIT
// The seventeen wallpaper symmetries. Each has the moves that fill one cell and the smallest
// patch ("domain") whose copies cover the plane exactly once. Positions are fractions of a cell.
(function(root){
const S='square',R='rect',H='hex',c1=1/6;
// A move turns by `a` degrees, after flipping left to right when `m`, then slides by (x, y).
const mv=(a,m=0,x=0,y=0)=>({a,m:!!m,x,y}),half=list=>list.concat(list.map(o=>({...o,x:o.x+.5,y:o.y+.5})));
const turns=(n,m=0,from=0)=>Array.from({length:n},(_,i)=>mv(from+i*360/n,m));
const box=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const groups=[
 {id:'p1',name:'Slide',note:'Copies side by side, all the same way up.',shape:R,moves:[mv(0)],domain:box(0,0,1,1)},
 {id:'p2',name:'Half turn',note:'Every motif has an upside-down partner.',shape:R,moves:turns(2),domain:box(0,0,1,.5)},
 {id:'pm',name:'Mirror',note:'Upright mirror lines, like paper folded once.',shape:R,moves:[mv(0),mv(0,1)],domain:box(0,0,.5,1)},
 {id:'pg',name:'Footsteps',note:'Left, right, left, right, like tracks in sand.',shape:R,moves:[mv(0),mv(0,1,0,.5)],domain:box(0,0,1,.5)},
 {id:'cm',name:'Leaf',note:'Mirrored pairs in staggered rows.',shape:R,moves:half([mv(0),mv(0,1)]),domain:box(0,0,.5,.5)},
 {id:'pmm',name:'Window',note:'Mirrors both ways, like four panes.',shape:R,moves:[mv(0),mv(180),mv(0,1),mv(180,1)],domain:box(0,0,.5,.5)},
 {id:'pmg',name:'Wave',note:'Mirrored pairs that turn over on the next row.',shape:R,moves:[mv(0),mv(180),mv(0,1,.5),mv(180,1,.5)],domain:box(-.25,0,.5,.5)},
 {id:'pgg',name:'Parquet',note:'Half turns and footsteps together. No mirrors.',shape:R,moves:[mv(0),mv(180),mv(0,1,.5,.5),mv(180,1,.5,.5)],domain:box(0,0,.5,.5)},
 {id:'cmm',name:'Lozenge',note:'Mirrors both ways, staggered into diamonds.',shape:R,moves:half([mv(0),mv(180),mv(0,1),mv(180,1)]),domain:[[0,0],[.5,0],[0,.5]]},
 {id:'p4',name:'Pinwheel',note:'Quarter turns around a corner.',shape:S,moves:turns(4),domain:box(0,0,.5,.5)},
 {id:'p4m',name:'Quilt',note:'Eight folds, like a patchwork star.',shape:S,moves:turns(4).concat(turns(4,1)),domain:[[0,0],[.5,0],[.5,.5]]},
 {id:'p4g',name:'Basket',note:'Pinwheels that spin opposite ways, joined by mirrors.',shape:S,moves:turns(4).concat(turns(4,1).map(o=>({...o,x:.5,y:.5}))),domain:[[0,0],[.5,0],[0,.5]]},
 {id:'p3',name:'Trefoil',note:'Turns in thirds.',shape:H,moves:half(turns(3)),domain:[[0,0],[.5,-c1],[1,0],[.5,c1]]},
 {id:'p3m',name:'Triangle',note:'Thirds with a mirror along every spoke.',shape:H,moves:half(turns(3).concat(turns(3,1))),domain:[[0,0],[.5,-c1],[.5,c1]]},
 {id:'p31',name:'Clover',note:'Thirds with mirrors between the turns.',shape:H,moves:half(turns(3).concat(turns(3,1,60))),domain:[[0,0],[1,0],[.5,c1]]},
 {id:'p6',name:'Whirl',note:'Six turns around a centre.',shape:H,moves:half(turns(6)),domain:[[0,0],[1,0],[.5,c1]]},
 {id:'p6m',name:'Snowflake',note:'Twelve folds. The busiest of them all.',shape:H,moves:half(turns(6).concat(turns(6,1))),domain:[[0,0],[.5,0],[.5,c1]]}
];
const find=id=>groups.find(g=>g.id===id)||groups[0],rad=Math.PI/180;
// Height of a cell compared with its width. Rectangular cells can be any shape.
const ratio=id=>({square:1,hex:Math.sqrt(3)})[find(id).shape]||0;
const turn=(o,x,y)=>{const c=Math.cos(o.a*rad),s=Math.sin(o.a*rad),u=o.m?-x:x;return [c*u-s*y,s*u+c*y]};
const unturn=(o,x,y)=>{const c=Math.cos(o.a*rad),s=Math.sin(o.a*rad),u=c*x+s*y;return [o.m?-u:u,-s*x+c*y]};
// Every copy of a point placed in the first cell: position in pixels, angle and flip.
function orbit(id,point,cols,rows,w,h){
 const cw=w/cols,ch=h/rows,out=[],moves=find(id).moves;
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)moves.forEach((o,i)=>{const [x,y]=turn(o,point.x*cw,point.y*ch),a=point.angle||0;out.push({x:(c+o.x)*cw+x,y:(r+o.y)*ch+y,angle:o.a+(o.m?-a:a),flip:o.m!==!!point.flip,move:i,cell:r*cols+c})});
 return out;
}
const domain=(id,cw,ch)=>find(id).domain.map(([x,y])=>[x*cw,y*ch]);
function centre(points){let a=0,x=0,y=0;points.forEach(([px,py],i)=>{const [qx,qy]=points[(i+1)%points.length],k=px*qy-qx*py;a+=k;x+=(px+qx)*k;y+=(py+qy)*k});return [x/(3*a),y/(3*a)]}
// A tile holds whole cells, so square and triangular groups decide how tall it is.
function fitTile(id,w,cols,rows,most=4096){const k=ratio(id);if(!k)return null;while(rows>1&&w/cols*k*rows>most)rows--;if(w/cols*k*rows>most)w=Math.floor(most*cols/(k*rows));return {w,rows,h:Math.round(w/cols*k*rows)}}
const api={groups,find,ratio,orbit,turn,unturn,domain,centre,fitTile};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RepeatSymmetry=api;
})(globalThis);
