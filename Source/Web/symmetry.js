// SPDX-License-Identifier: MIT
// The Symmetry layout. One motif (or one picture, in Kaleidoscope) is placed in a cell and the chosen
// symmetry fills the plane. Dragging any copy moves them all.
(()=>{
const S=RepeatSymmetry,on=()=>$('mode').value==='pattern'&&$('layout').value==='wallpaper',mirrors=()=>$('symStyle').value==='kaleidoscope';
keys.push('symGroup','symStyle');
layoutNames.wallpaper='Symmetry';layoutNotes.wallpaper='Place artwork once and the whole pattern follows. Drag any copy to change them all.';
const cell=()=>({cols:Math.max(1,n('cols')),rows:Math.max(1,n('rows')),cw:n('tw')/Math.max(1,n('cols')),ch:n('th')/Math.max(1,n('rows'))});
// Artwork that has not been moved starts inside the patch, one after another towards its corners.
function spot(a,i,id){const g=S.find(id),mid=S.centre(g.domain),corner=g.domain[(i*2+1)%g.domain.length],k=i?.5:0;return {x:Number.isFinite(a.symX)?a.symX:mid[0]+(corner[0]-mid[0])*k,y:Number.isFinite(a.symY)?a.symY:mid[1]+(corner[1]-mid[1])*k}}
const tidy=a=>{for(const k of ['symX','symY'])if(k in a&&!(Number.isFinite(a[k])&&Math.abs(a[k])<100))delete a[k]};

/* ---------- Kaleidoscope: the picture seen through one patch ---------- */
const patches=new Map();
function patch(id,active){
 const {cw,ch}=cell(),poly=S.domain(id,cw,ch),xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,mid=S.centre(poly);
 const key=JSON.stringify([id,cw,ch,n('size'),n('rotation'),active.map(a=>[renderSourceId(a.img),a.scale,a.rotate,a.flip,a.opacity,a.symX,a.symY])]);let made=patches.get(key);if(made)return made;
 const bleed=2.6,density=Math.min(4,Math.max(1,1400/Math.max(w,h))),bw=w+bleed*2,bh=h+bleed*2,c=canvas(Math.ceil(bw*density),Math.ceil(bh*density)),g=c.getContext('2d');
 g.imageSmoothingQuality='high';g.scale(c.width/bw,c.height/bh);g.translate(bleed-x,bleed-y);
 // A hair of overlap hides the join between neighbouring copies.
 g.beginPath();poly.forEach(p=>g.lineTo(...p));g.closePath();g.save();g.lineWidth=3.2;g.lineJoin='round';g.fillStyle=g.strokeStyle='#000';g.fill();g.stroke();g.restore();g.globalCompositeOperation='source-in';
 const art=canvas(c.width,c.height),q=art.getContext('2d');q.imageSmoothingQuality='high';q.setTransform(g.getTransform());
 for(const a of active){const k=Math.max(w/a.w,h/a.h)*1.6*n('size')/75*a.scale/100,p=q.createPattern(a.img,'repeat');if(!p)continue;p.setTransform(new DOMMatrix().translate(mid[0]+(a.symX||0)*cw,mid[1]+(a.symY||0)*ch).rotate(n('rotation')+a.rotate).scale(a.flip?-k:k,k).translate(-a.w/2,-a.h/2));q.globalAlpha=a.opacity/100;q.fillStyle=p;q.fillRect(x-bleed,y-bleed,bw,bh)}
 g.setTransform(1,0,0,1,0,0);g.drawImage(art,0,0);
 made={img:c,w:bw,h:bh,x:(x+w/2)/cw,y:(y+h/2)/ch};patches.set(key,made);if(patches.size>12)patches.delete(patches.keys().next().value);return made;
}
const moving=active=>active.includes(assets[selected])?assets[selected]:active[0];

/* ---------- Placement ---------- */
const before=smartPlacements;
smartPlacements=function(){
 if(!on())return before();
 const active=assets.filter(a=>a.enabled&&a.img),id=$('symGroup').value,{cols,rows,cw,ch}=cell(),w=n('tw'),h=n('th');if(!active.length)return [];active.forEach(tidy);
 if(mirrors()){const p=patch(id,active),a=moving(active);return S.orbit(id,{x:p.x,y:p.y},cols,rows,w,h).map(o=>({a,img:p.img,id:'sym-k-'+o.cell+'-'+o.move,setId:'sym-k',symMove:o.move,x:mod(o.x,w),y:mod(o.y,h),width:p.w,height:p.h,angle:o.angle,flip:o.flip,linkX:o.flip?-1:1,linkY:1,opacity:1}))}
 return active.flatMap((a,i)=>{const at=spot(a,i,id),room=Math.min(cw,ch*(S.find(id).shape==='hex'?1/Math.sqrt(3):1))*.5,k=room/Math.max(a.w,a.h)*n('size')/75*a.scale/100;return S.orbit(id,{x:at.x,y:at.y,angle:n('rotation')+a.rotate,flip:a.flip},cols,rows,w,h).map(o=>({a,id:'sym-'+i+'-'+o.cell+'-'+o.move,setId:'sym-'+i,symMove:o.move,x:mod(o.x,w),y:mod(o.y,h),width:a.w*k,height:a.h*k,angle:o.angle,flip:o.flip,linkX:o.flip?-1:1,linkY:1,opacity:a.opacity/100}))});
};
// Moving, sizing or turning one copy changes the original in its cell.
const transformBefore=transformItem;transformItem=function(p,change){
 if(!on()||!p?.a||p.symMove===undefined)return transformBefore(p,change);
 const a=p.a,id=$('symGroup').value,o=S.find(id).moves[p.symMove],{cw,ch}=cell(),i=assets.filter(x=>x.enabled).indexOf(a);
 if(change.dx!==undefined){const [x,y]=S.unturn(o,change.dx,change.dy),at=mirrors()?{x:a.symX||0,y:a.symY||0}:spot(a,i,id);a.symX=at.x+x/cw;a.symY=at.y+y/ch}
 if(change.factor)a.scale=Math.max(1,Math.min(400,a.scale*change.factor));
 if(change.angle!==undefined)a.rotate+=(o.m?-1:1)*change.angle;
 update();
};
const resetBefore=$('resetSelected').onclick;$('resetSelected').onclick=()=>{const p=selectedPlacement();if(!on()||!p)return resetBefore();delete p.a.symX;delete p.a.symY;p.a.scale=100;p.a.rotate=0;renderAssets();update()};
// Turning a kaleidoscope into loose motifs keeps the patch as new artwork.
const freezeBefore=freeze;freeze=function(){
 const active=assets.filter(a=>a.enabled&&a.img);if(!on()||!mirrors()||!active.length)return freezeBefore();
 const p=patch($('symGroup').value,active),a={scale:100,rotate:0,opacity:100,flip:false,enabled:true,src:p.img.toDataURL(),name:'Kaleidoscope piece',img:p.img,w:p.img.width,h:p.img.height},ps=placements();assets.push(a);selected=assets.length-1;
 manualItems=ps.map((q,i)=>({id:'manual-'+Date.now()+'-'+i,asset:selected,x:q.x/n('tw'),y:q.y/n('th'),width:q.width/n('tw'),height:q.height/n('th'),angle:q.angle,flip:q.flip,flipY:false,linkX:1,linkY:1,setId:null,opacity:1}));overrides={};$('layout').value='manual';selectedItem=null;renderAssets();update();
};

/* ---------- Tile shape and controls ---------- */
const spare=['gapx','avoidOverlap','jitter'].map(id=>$(id).closest('details')).filter((e,i,all)=>all.indexOf(e)===i);
const fitTile=()=>{if(on()){const fit=S.fitTile($('symGroup').value,n('tw'),Math.max(1,n('cols')),Math.max(1,n('rows')));if(fit){$('tw').value=fit.w;$('rows').value=fit.rows;$('th').value=fit.h}}};
const updateBefore=update;update=function(){
 fitTile();updateBefore();const now=on(),locked=now&&!!S.ratio($('symGroup').value);
 $('symmetryControls').hidden=!now;for(const d of spare)d.hidden=now;$('th').disabled=$('square').disabled=locked;$('groupScopeLabel').hidden=now||$('groupScopeLabel').hidden;for(const id of ['deleteItem','duplicateItem'])$(id).hidden=now;
 if(now){$('symNote').textContent=S.find($('symGroup').value).note+(mirrors()?' Drag the pattern to look at another part of the picture.':'');for(const b of picks)b.setAttribute('aria-pressed',b.dataset.group===$('symGroup').value)}
};
function backdrop(g,w,h){g.fillStyle='#ffecc4';g.fillRect(0,0,w,h)}
// Thumbnails use the engine itself: a leaf placed once.
function art(id){return (g,w,h)=>{backdrop(g,w,h);const k=S.ratio(id)||1.05,cols=S.find(id).moves.length>8?1.35:2,cw=w/cols,ch=cw*k,mid=S.centre(S.find(id).domain),r=cw*(S.find(id).moves.length>8?.085:.13);
 for(let y=-2;y<4;y++)for(let x=-2;x<4;x++)for(const o of S.orbit(id,{x:mid[0]+.02,y:mid[1]-.02,angle:30},1,1,cw,ch)){g.save();g.translate(o.x+x*cw+w*.12,o.y+y*ch+h*.1);g.rotate(o.angle*Math.PI/180);g.scale(o.flip?-1:1,1);g.fillStyle=o.flip?'#a34c1f':'#007f7a';g.beginPath();g.moveTo(-r*.6,-r*1.3);g.bezierCurveTo(r*1.5,-r,r*1.3,r*.9,-r*.6,r*1.3);g.bezierCurveTo(r*.2,r*.5,r*.2,-r*.5,-r*.6,-r*1.3);g.fill();g.restore()}}}
const box=document.createElement('div');box.id='symmetryControls';box.hidden=true;
box.innerHTML='<select id="symStyle" data-seg aria-label="What repeats"><option value="motif" data-short="Motifs">Motifs in each cell</option><option value="kaleidoscope" data-short="Kaleidoscope">Kaleidoscope of your picture</option></select><div class="grid four" id="symPicks" role="group" aria-label="Symmetry"></div><select id="symGroup" hidden aria-label="Symmetry">'+S.groups.map(g=>'<option value="'+g.id+'">'+g.name+'</option>').join('')+'</select><p class="help" id="symNote"></p>';
$('layoutHelp').after(box);$('layout').append(new Option('Symmetry · all seventeen','wallpaper'));$('symGroup').value='p4m';
const picks=S.groups.map(g=>{const b=JagoLook.pick(g.name,art(g.id),62,62);b.dataset.group=g.id;b.title=g.name+' ('+g.id+'). '+g.note;b.onclick=()=>JagoLook.choose($('symGroup'),g.id);return b});$('symPicks').append(...picks);
for(const id of ['symGroup','symStyle'])$(id).addEventListener('input',()=>{selectedItem=null;patches.clear();update()});
window.JagoRepeatSymmetry={groups:S.groups,patch,on,fit:fitTile};
})();
