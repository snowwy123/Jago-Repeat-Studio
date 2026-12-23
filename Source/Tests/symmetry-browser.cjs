// Drives Symmetry, Kaleidoscope, On things and Print plates in the built page.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path');
const root=path.resolve(__dirname,'../..').replaceAll('\\','/');
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
 const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));
 await p.goto('file:///'+root+'/index.html');await p.waitForFunction(()=>window.JagoRepeatThings&&assets.length);
 const plain=await p.evaluate(()=>JagoSuite.adapter.captureDocument());
 await p.locator('#layoutPicks [data-layout=wallpaper]').click();
 for(const id of await p.evaluate(()=>JagoRepeatSymmetry.groups.map(g=>g.id))){
  await p.locator(`#symPicks [data-group="${id}"]`).click();
  const r=await p.evaluate(id=>({count:placements().length,moves:RepeatSymmetry.find(id).moves.length*n('cols')*n('rows'),shape:Math.abs(n('th')/n('rows')-n('tw')/n('cols')*(RepeatSymmetry.ratio(id)||n('th')/n('rows')/(n('tw')/n('cols'))))<1}),id);
  assert.equal(r.count,r.moves,id);assert(r.shape,id+' cell shape');
 }
 // Moving any copy moves the original, and that copy lands where it was dragged.
 const moved=await p.evaluate(()=>{JagoLook.choose($('symGroup'),'p4g');const all=placements();return all.slice(0,8).map(q=>{const a=placements().find(x=>x.id===q.id);transformItem(a,{dx:9,dy:-5});const z=placements().find(x=>x.id===q.id),d=(v,s)=>((v+s/2)%s+s)%s-s/2;return [d(z.x-a.x,n('tw')),d(z.y-a.y,n('th'))]})});
 for(const [x,y]of moved)assert(Math.abs(x-9)<.01&&Math.abs(y+5)<.01,String([x,y]));
 // Dragging on the canvas is one Undo step.
 const drag=await p.evaluate(()=>{showView('tile');flushHistory();const q=placements()[0],b=draw.bounds,r=$('preview').getBoundingClientRect();return {x:r.x+b.x+q.x*b.s,y:r.y+b.y+q.y*b.s,steps:historyIndex}});
 await p.mouse.move(drag.x,drag.y);await p.mouse.down();await p.mouse.move(drag.x+12,drag.y+7,{steps:4});await p.mouse.up();await p.waitForTimeout(400);assert.equal(await p.evaluate(()=>historyIndex),drag.steps+1);
 // The kaleidoscope covers the tile, survives saving and opening, and turns into loose motifs.
 await p.evaluate(()=>{selectedItem=null;$('bg').value='#ff00ff'});await p.evaluate(async()=>{const c=canvas(200,200),g=c.getContext('2d');g.fillStyle='#208040';g.fillRect(0,0,200,200);assets[0].enabled=false;await loadAsset(c.toDataURL(),'Solid')});
 for(const id of ['p2','cmm','p4m','p3','p31','p6m']){const bare=await p.evaluate(id=>{JagoLook.choose($('symGroup'),id);JagoLook.choose($('symStyle'),'kaleidoscope');const t=rasterTile(1),d=t.getContext('2d').getImageData(0,0,t.width,t.height).data;let k=0;for(let i=0;i<d.length;i+=4)if(d[i]>60)k++;return k},id);assert.equal(bare,0,id+' leaves gaps')}
 const saved=await p.evaluate(()=>JagoSuite.adapter.captureDocument()),look=await p.evaluate(()=>rasterTile(.2).toDataURL());
 await p.evaluate(d=>JagoSuite.adapter.restoreDocument(d),plain);assert.equal(await p.evaluate(()=>$('layout').value),plain.settings?.layout||'grid');
 await p.evaluate(d=>JagoSuite.adapter.restoreDocument(d),saved);assert.equal(await p.evaluate(()=>rasterTile(.2).toDataURL()),look);
 assert((await p.evaluate(async()=>(await svgExport(400,400)).length))<4e6);
 assert(await p.evaluate(()=>{freeze();return $('layout').value==='manual'&&manualItems.length>50}));await p.evaluate(()=>undoAction());
 // Every object renders, and the plates of a flat picture add back up to it.
 assert.equal(await p.evaluate(()=>JagoRepeatThings.things.filter(k=>JagoRepeatThings.render(k).width===1200).length),6);
 const sum=await p.evaluate(()=>{const t=rasterTile(.25),d=t.getContext('2d').getImageData(0,0,t.width,t.height).data,list=JagoRepeatPlates.colours(4),plates=RepeatPlates.split(d,list);return [list.length,plates[0].filter(v=>v>250).length/plates[0].length]});assert.equal(sum[0],2);assert(sum[1]>.99);
 await p.evaluate(()=>JagoRepeatPlates.open());const file=p.waitForEvent('download');await p.locator('#plateSave').click();assert.equal((await file).suggestedFilename(),'jago-repeat-plates.zip');
 assert.deepEqual(errors,[]);console.log('Symmetry checks passed.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
