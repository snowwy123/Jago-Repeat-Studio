// Drives the working surface: tasks, dials, layouts, tile frame, colour, motion, Find, Check and Undo.
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const repo=path.resolve(__dirname,'../..'),shots=process.env.JAGO_SHOTS;
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.stack));p.on('dialog',d=>d.accept('Test'));
 await p.goto(pathToFileURL(path.join(repo,'index.html')).href);await p.waitForFunction(()=>window.JagoRepeatShell);await p.evaluate(()=>window.initialAssetLoad);
 const val=id=>p.$eval('#'+id,e=>e.type==='checkbox'?e.checked:e.value),shot=async n=>{if(shots)await p.screenshot({path:path.join(shots,n+'.png')})},task=t=>p.click(`#tasks [data-task=${t}]`),undo=()=>p.click('#undoAction');
 const settings=()=>p.evaluate(()=>JSON.stringify(Object.fromEntries(keys.map(k=>[k,$(k).type==='checkbox'?$(k).checked:$(k).value]))));
 const example=async f=>{const data=JSON.parse(fs.readFileSync(path.join(__dirname,'Fixtures',f),'utf8'));await p.evaluate(d=>JagoSuite.adapter.restoreDocument(d),data);await p.waitForTimeout(400)};
 await example('Botanical-stationery.jagorepeat');await shot('10-botanical');

 // A dial drag is one Undo step and a click types an exact value.
 const before=await val('size'),dial=p.locator('label:has(#size)'),box=await dial.boundingBox();
 await p.mouse.move(box.x+100,box.y+18);await p.mouse.down();for(let i=1;i<9;i++)await p.mouse.move(box.x+100+i*6,box.y+18);await p.mouse.up();
 const dragged=await val('size');assert.notEqual(dragged,before);await undo();assert.equal(await val('size'),before,'one drag is one Undo step');
 await dial.click();await p.keyboard.type('91');await p.keyboard.press('Enter');assert.equal(await val('size'),'91');

 // Every layout is reachable and Undo returns.
 await p.click('#moreLayouts');await shot('11-layouts');
 for(const l of ['brick','column','mirror','balanced','organic','relaxed','hex','diagonal','diamond','scatter','sets','symmetryX','symmetryY','symmetryXY','manual','grid']){await p.click(`#layoutPicks [data-layout=${l}]`);assert.equal(await val('layout'),l)}
 await undo();assert.equal(await val('layout'),'manual');await p.click('#layoutPicks [data-layout=brick]');await p.click('#moreLayouts');

 // Dragging the tile frame resizes the tile and leaves the artwork's other settings alone.
 const old=[await val('tw'),await val('th')],at=await p.evaluate(()=>{const r=$('preview').getBoundingClientRect(),b=draw.bounds;return {x:r.x+b.x+n('tw')*b.s,y:r.y+b.y+n('th')*b.s}});
 await p.mouse.move(at.x,at.y);await p.mouse.down();await p.mouse.move(at.x-40,at.y-20);await p.mouse.move(at.x-70,at.y-35);await shot('12-resize');await p.mouse.up();
 assert(+await val('tw')<+old[0]);assert(+await val('th')<+old[1]);await undo();assert.deepEqual([await val('tw'),await val('th')],old);

 // Click a motif, move it, use its handles.
 const motif=await p.evaluate(()=>{const r=$('preview').getBoundingClientRect(),b=draw.bounds,q=placements().find(q=>q.a&&q.x>n('tw')*.25&&q.x<n('tw')*.75&&q.y>n('th')*.25&&q.y<n('th')*.75);return {x:r.x+b.x+q.x*b.s,y:r.y+b.y+q.y*b.s}});
 await p.mouse.click(motif.x,motif.y);await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>JagoRepeatShell.context),'motif');await shot('13-motif');
 const x0=await val('itemX');await p.mouse.move(motif.x,motif.y);await p.mouse.down();await p.mouse.move(motif.x+30,motif.y+12,{steps:4});await p.mouse.up();assert.notEqual(await val('itemX'),x0);await undo();
 await p.click('[data-panel=arrange][data-ctx=motif] [data-back]');assert.equal(await p.evaluate(()=>JagoRepeatShell.context),'pattern');

 // Select several, change them, leave.
 await p.click('#repeatCanvasEdit');await shot('14-byhand');await p.keyboard.press('Control+a');assert(await p.evaluate(()=>JagoRepeatCanvas.selected.length)>1);await shot('15-selected');
 await p.keyboard.press('Escape');await p.click('#selectionBar [data-select=clear]');assert(await p.isHidden('#selectionBar'));

 // Colour: change an ink, use a colourway, make your own, restore the original exactly.
 await task('colour');const src=()=>p.evaluate(()=>assets.map(a=>a.src).join()),original=await src(),inks=await p.locator('#inks input').count();assert(inks>1);await shot('16-colour');
 await p.$eval('#inks input',e=>{e.value='#123456';e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))});await p.waitForTimeout(400);assert.notEqual(await src(),original);await undo();await p.waitForTimeout(100);assert.equal(await src(),original,'Undo restores inks');
 await p.click('#ways .way:nth-child(3)');await p.waitForTimeout(500);assert.equal(await val('bg'),'#14252b');await shot('17-colourway');
 await p.click('#makeWay');await p.fill('#wayName','Mine');await p.fill('#wayCodes','#fff0d8, 203040 #c33 2a9d8f');await shot('18-make');await p.click('#waySave');await p.waitForTimeout(500);
 assert.equal(await val('bg'),'#fff0d8');assert.equal(await p.locator('#myWays .own-way').count(),1);assert.match(await val('repeatColourways'),/"Mine".*#cc3333/);assert.equal(await p.getAttribute('#myWays .way','aria-pressed'),'true');await shot('19-own');
 const doc=await p.evaluate(()=>JagoSuite.adapter.captureDocument());await p.evaluate(()=>localStorage.removeItem('jago-repeat-colourways'));await p.evaluate(d=>JagoSuite.adapter.restoreDocument(d),doc);await p.waitForTimeout(300);assert.equal(await p.locator('#myWays .own-way').count(),1,'colourways travel in the project');assert.equal(await p.getAttribute('#myWays .way','aria-pressed'),'true','ink maps travel too');
 await p.click('#myWays .sq');assert.equal(await p.locator('#myWays .own-way').count(),0);
 await p.click('#ways .way:first-child');await p.waitForTimeout(500);assert.equal(await src(),original,'Original restores the exact source');

 // Motion plays, pauses in place and scrubs without marking the project.
 await task('motion');await p.click('[data-motion=diagonal]');assert.equal(await val('loopMotion'),'diagonal');assert.equal(await val('animate'),true);await p.waitForTimeout(700);await shot('20-motion');await p.click('#tilePlay');assert.equal(await val('animate'),false);assert(+await val('scrub')>0);
 await p.$eval('#scrub',e=>{e.value=.5;e.dispatchEvent(new Event('input'))});assert.equal(await p.evaluate(()=>scrubPhase),.5);
 await task('arrange');assert.equal(await p.evaluate(()=>scrubPhase),null);

 // Explore, surprise and check.
 await task('explore');await p.waitForTimeout(1500);await shot('21-explore');const s0=await settings();await p.click('#exploreGrid .pick:nth-child(2)');assert.notEqual(await settings(),s0);await undo();
 await p.click('#exploreReach [data-related=false]');await p.waitForTimeout(1200);await shot('22-further');await p.click('#surprise');
 await task('check');for(const l of ['seams','far','squint','normal']){await p.click(`#checkPicks [data-look=${l}]`);await p.waitForTimeout(150);await shot('23-'+l)}
 await task('arrange');assert.equal(await p.evaluate(()=>$('stage').classList.contains('squint')),false);

 // Texture and Strip keep their tools.
 await p.click('.seg [data-value=texture]');await p.waitForTimeout(200);assert(await p.locator('#textureToolbar button').count()>=5);await shot('24-texture');for(const t of ['paint','stamp','clone'])if(await p.locator(`#textureToolbar [data-texture-tool=${t}]`).count()){await p.click(`#textureToolbar [data-texture-tool=${t}]`);await shot('25-'+t)}
 const size=[await val('tw'),await val('th')];await p.click('.seg [data-value=feed]');await p.waitForTimeout(200);await shot('26-strip');await p.click('.seg [data-value=pattern]');assert.deepEqual([await val('tw'),await val('th')],size,'a strip gives the tile back');

 // Find reaches settings and commands.
 await p.keyboard.press('Control+k');await p.keyboard.type('key col');await shot('27-find');await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>JagoRepeatShell.task),'colour');
 await p.keyboard.press('Control+k');await p.keyboard.type('columns');await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'cols');await p.keyboard.press('Escape');

 // Menus, themes and export.
 await p.click('#benchBtn');await shot('28-menu');for(const t of ['dark','paper','plum','candy','sketchbook']){await p.selectOption('#theme',t);await p.waitForTimeout(100);await shot('29-'+t)}await p.keyboard.press('Escape');
 await p.click('#viewBtn');await shot('30-view');await p.keyboard.press('Escape');
 await p.click('#exportTop');await p.click('.seg [data-value=canvas]');await p.waitForTimeout(200);await shot('31-export');
 for(const id of ['patternStudies','newProject','helpBtn']){await p.click('#benchBtn');await p.click('#'+id);await p.waitForTimeout(500);await shot('32-'+id);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()))}

 // Smaller windows never scroll sideways and keep a usable stage.
 await task('arrange');for(const [w,h]of [[1180,760],[940,720],[800,900],[390,800]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(250);await shot('40-'+w);const m=await p.evaluate(()=>({over:document.documentElement.scrollWidth-innerWidth,stage:$('stage').clientHeight,off:[...document.querySelectorAll('#bar button')].filter(b=>b.offsetParent&&(b.getBoundingClientRect().right>innerWidth+1||b.getBoundingClientRect().left<-1)).map(b=>b.id||b.textContent)}));assert(m.over<=0,w+' overflows');assert.deepEqual(m.off,[],w+' clips the bar');assert(m.stage>=250);await p.click('#benchBtn');assert.equal(await p.isVisible('#saveProject')||await p.isVisible('[data-press=saveProject]'),true);assert.equal(await p.isVisible('#sendToStudio')||await p.isVisible('[data-press=sendToStudio]'),true);await p.keyboard.press('Escape')}
 assert.deepEqual(errors,[]);console.log('Workspace browser checks passed.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
