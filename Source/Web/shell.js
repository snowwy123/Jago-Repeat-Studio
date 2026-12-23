// SPDX-License-Identifier: MIT
// The working surface: tasks, the contextual inspector, dials, thumbnails, menus and Find.
// It presents controls owned by the engine modules and never keeps a second copy of a setting.
(()=>{
const all=(q,root=document)=>[...root.querySelectorAll(q)],icon=d=>`<svg class="i" viewBox="0 0 24 24">${d}</svg>`;
let task='arrange',context='pattern',workView='tile',lastItem=null,moreLayouts=false;

/* ---------- Tasks and context ---------- */
function openTask(name){
 const from=task;task=name;
 if(from==='check')look('normal',false);
 if(from==='motion'&&name!=='motion')scrubPhase=null;
 if(!['check','export'].includes(from)&&view!=='canvas')workView=view;
 if(name==='check')showView('repeat');
 else if(name==='export')showView($('output').value==='canvas'?'canvas':workView);
 else if(['check','export'].includes(from))showView(workView);
 $('panel').scrollTop=0;sync();draw();
 if(name==='explore')exploreRender();if(name==='check')checkRender();
}
const places={arrange:'arrange',edit:'arrange',canvas:'export'};
openToolPanel=name=>{if(name==='arrange')context='pattern';openTask(places[name]||name);if(name==='edit')showView('tile')};
function setContext(next){context=next;if(task!=='arrange'&&next!=='pattern')openTask('arrange');sync()}
all('#tasks [data-task]').forEach(b=>b.onclick=()=>{if(b.dataset.task==='arrange'&&task==='arrange')context='pattern';openTask(b.dataset.task)});
all('[data-back]').forEach(b=>b.onclick=()=>{if(window.JagoRepeatCanvas?.selected.length)JagoRepeatCanvas.action('clear');selectedItem=null;context='pattern';sync();draw()});
$('exportTop').onclick=()=>openTask('export');

/* ---------- Fields ---------- */
function range(input){const soft=input.dataset.soft?.split(',').map(Number);return soft||[Number(input.min||0),Number(input.max||100)]}
function dress(root){for(const input of all('label>input[type=number]:not([data-free])',root))input.parentElement.classList.add('dial')}
function fill(root=document){for(const label of all('.dial',root)){const input=label.querySelector('input'),[a,b]=range(input),p=Math.round(Math.max(0,Math.min(1,(Number(input.value)-a)/((b-a)||1)))*1000)/10;if(label._p!==p){label._p=p;label.style.setProperty('--p',p)}}}
let scrub=null,skipClick=false;
addEventListener('pointerdown',e=>{skipClick=false;const label=e.target.closest?.('.dial');if(!label||e.button)return;const input=label.querySelector('input');if(input.disabled||document.activeElement===input)return;scrub={label,input,x:e.clientX,from:Number(input.value),id:e.pointerId,live:false}});
addEventListener('pointermove',e=>{
 if(!scrub)return;const {label,input}=scrub,dx=e.clientX-scrub.x;
 if(!scrub.live){if(Math.abs(dx)<4)return;scrub.live=true;try{label.setPointerCapture(scrub.id)}catch{}flushHistory();historyGesture=true}
 let [lo,hi]=range(input);lo=Math.min(lo,scrub.from);hi=Math.max(hi,scrub.from);
 const grain=Number(input.step)||1,v=Math.max(lo,Math.min(hi,scrub.from+dx/label.clientWidth*(hi-lo)*(e.shiftKey?.2:1))),next=String(Number((Math.round(v/grain)*grain).toFixed(3)));
 if(next!==scrub.last){scrub.last=next;input.value=next;input.dispatchEvent(new Event('input',{bubbles:true}));fill(label.parentElement)}
});
function endScrub(){if(!scrub)return;const s=scrub;scrub=null;if(!s.live)return;skipClick=true;s.input.dispatchEvent(new Event('change',{bubbles:true}));historyGesture=false;flushHistory()}
addEventListener('pointerup',endScrub);addEventListener('pointercancel',endScrub);
addEventListener('click',e=>{if(skipClick&&e.target.closest?.('.dial')){skipClick=false;e.preventDefault();e.stopPropagation()}},true);
addEventListener('focusin',e=>{if(e.target.matches?.('.fields input[type=number]'))e.target.select()});
addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches?.('.fields input[type=number]'))e.target.blur()});
function choose(select,value){if(select.value===value)return;select.value=value;select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}))}
const segs=all('select[data-seg]').map(select=>{const box=document.createElement('div');box.className='seg';box.setAttribute('role','group');box.setAttribute('aria-label',select.getAttribute('aria-label'));for(const o of select.options){const b=document.createElement('button');b.textContent=o.dataset.short;b.title=o.textContent;b.dataset.value=o.value;b.onclick=()=>choose(select,o.value);box.append(b)}select.hidden=true;select.before(box);return {select,box}});

/* ---------- Drawn thumbnails ---------- */
const ground='#ffecc4',tones=['#007f7a','#a34c1f','#f2b12c'];
function mark(g,x,y,r,turn=0,sx=1,sy=1,tone=0){g.save();g.translate(x,y);g.scale(sx,sy);g.rotate(turn);g.fillStyle=tones[tone%3];g.beginPath();g.moveTo(-r*.35,-r);g.bezierCurveTo(r*1.1,-r*.8,r*1.1,r*.7,-r*.35,r);g.bezierCurveTo(r*.25,r*.4,r*.25,-r*.4,-r*.35,-r);g.fill();g.beginPath();g.arc(-r*.42,0,r*.24,0,7);g.fill();g.restore()}
function pick(name,draw,w,h){const b=document.createElement('button'),c=canvas(w*2,h*2),g=c.getContext('2d');b.className='pick';g.scale(2,2);if(draw)draw(g,w,h);b.append(c,name);return b}
function layoutArt(kind){return (g,w,h)=>{
 g.fillStyle=ground;g.fillRect(0,0,w,h);const put=(x,y,...rest)=>{for(const i of [-w,0,w])for(const j of [-h,0,h])mark(g,x+i,y+j,...rest)};
 if(kind.startsWith('symmetry')){const x=kind!=='symmetryY',y=kind!=='symmetryX';for(const [px,py,t]of [[.2,.27,0],[.37,.1,2]])for(const sx of x?[1,-1]:[1])for(const sy of y?[1,-1]:[1])for(const [ox,oy]of [[0,0],...(x?[]:[[.5,0]]),...(y?[]:[[0,.5]])]){const cx=px+ox,cy=py+oy;mark(g,(sx<0?1-cx:cx)*w,(sy<0?1-cy:cy)*h,t?6:10,.5,sx,sy,t)}g.strokeStyle='#14252b';g.setLineDash([3,3]);g.beginPath();if(x){g.moveTo(w/2,0);g.lineTo(w/2,h)}if(y){g.moveTo(0,h/2);g.lineTo(w,h/2)}g.stroke();return}
 if(kind==='sets'){put(w*.36,h*.4,19,.3,1,1,0);for(const [x,y]of [[.8,.2],[.8,.7],[.3,.86]])put(w*x,h*y,7,.9,1,1,1);return}
 if(kind==='manual'){put(w*.3,h*.32,14,-.4,1,1,0);put(w*.72,h*.24,8,.8,1,1,2);put(w*.62,h*.7,17,.5,1,1,1);g.strokeStyle='#14252b';g.setLineDash([3,2]);g.strokeRect(w*.62-18,h*.7-19,36,38);g.setLineDash([]);g.fillStyle='#14252b';g.fillRect(w*.62+15,h*.7+16,6,6);return}
 const spread=['balanced','relaxed','scatter'].includes(kind),points=kind==='balanced'||kind==='relaxed'?RepeatLayout.balanced(9,w,h,kind==='relaxed'?8:5,kind==='relaxed'):RepeatLayout.lattice(3,kind==='brick'||kind==='hex'?4:3,w,h,kind,7,kind==='organic'?55:0);
 points.forEach((p,i)=>put(p.x,p.y,kind==='relaxed'?[11,7,9][i%3]:kind==='brick'||kind==='hex'?7.5:9,spread?i*1.3:.35,kind==='mirror'&&(i+Math.floor(i/3))%2?-1:1,1,spread?i:kind==='brick'||kind==='hex'?Math.floor(i/3)%2:kind==='column'?i%3%2:kind==='mirror'?(i%3+Math.floor(i/3))%2:0));
}}
const layoutOrder=['grid','brick','column','mirror','balanced','organic','relaxed','hex','diagonal','diamond','scatter','sets','symmetryX','symmetryY','symmetryXY','manual'];
const layoutPicks=layoutOrder.map(kind=>{const b=pick(layoutNames[kind],layoutArt(kind),84,84);b.dataset.layout=kind;b.title=$('layout').querySelector(`[value="${kind}"]`).textContent;b.onclick=()=>applyLayout(kind);return b});$('layoutPicks').append(...layoutPicks);
$('moreLayouts').onclick=()=>{moreLayouts=!moreLayouts;sync()};
const motions={none:'Still',left:'Left',right:'Right',up:'Up',down:'Down',diagonal:'Diagonal',turn:'Turn',pulse:'Breathe'};
const motionPicks=Object.entries(motions).map(([kind,name])=>{const b=pick(name,(g,w,h)=>{
 g.fillStyle='#14252b';g.fillRect(0,0,w,h);const d={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],diagonal:[.75,-.65]}[kind],x=w/2,y=h/2;
 if(d)for(let i=3;i>0;i--){g.globalAlpha=i===3?.22:.45;if(i<3||1)mark(g,x-d[0]*i*9,y-d[1]*i*9,11,.35,1,1,0)}g.globalAlpha=1;
 if(kind==='turn')for(const a of [-1.1,-.55]){g.globalAlpha=.35;mark(g,x,y,14,a,1,1,0)}if(kind==='pulse')for(const r of [21,16]){g.globalAlpha=.3;mark(g,x,y,r,.35,1,1,0)}g.globalAlpha=1;mark(g,x+(d?d[0]*6:0),y+(d?d[1]*6:0),kind==='pulse'?9:12,.35,1,1,2)},84,56);b.dataset.motion=kind;b.onclick=()=>{choose($('loopMotion'),kind);if(kind!=='none'&&!$('animate').checked)setPlaying(true)};return b});$('motionPicks').append(...motionPicks);

/* ---------- Artwork rail ---------- */
let railKey=[];
function rail(){
 const key=assets.flatMap(a=>[a.src,a.name,a.enabled]);
 if(key.length!==railKey.length||key.some((v,i)=>v!==railKey[i])){railKey=key;$('railChips').replaceChildren(...assets.map((a,i)=>{const b=document.createElement('button'),img=new Image();b.className='chip'+(a.enabled?'':' off');b.title=a.name;b.setAttribute('aria-label',a.name);img.src=a.src;img.alt='';b.append(img);b.onclick=()=>{const again=task==='arrange'&&context==='artwork'&&selected===i;selected=i;selectedItem=lastItem=null;renderAssets();setContext(again?'pattern':'artwork');draw()};return b}))}
 [...$('railChips').children].forEach((b,i)=>b.setAttribute('aria-pressed',task==='arrange'&&selected===i&&(context==='artwork'||context==='motif')));
}
$('drop').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('upload').click()}};$('emptyAdd').onclick=()=>$('upload').click();
$('motifArtwork').onclick=()=>{selectedItem=lastItem=null;setContext('artwork');draw()};$('motifMotion').onclick=()=>JagoRepeatMotion.open();

/* ---------- Everything that follows the project ---------- */
function sync(){
 const mode=$('mode').value,pattern=mode==='pattern',playing=$('animate').checked;
 if(context==='artwork'&&!assets[selected]||context==='motif'&&!selectedItem)context='pattern';
 document.body.dataset.task=task;
 for(const s of all('#panel>section'))s.hidden=s.dataset.panel!==task||!!s.dataset.ctx&&s.dataset.ctx!==context;
 for(const b of all('#tasks button'))b.setAttribute('aria-current',b.dataset.task===task);
 for(const {select,box}of segs)for(const b of box.children)b.setAttribute('aria-pressed',b.dataset.value===select.value);
 for(const b of all('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view);
 $('tileFrame').setAttribute('aria-pressed',view==='tile');
 const current=$('layout').value,visible=moreLayouts?layoutOrder:layoutOrder.slice(0,6);if(!visible.includes(current))visible[5]=current;
 for(const b of layoutPicks){b.hidden=!visible.includes(b.dataset.layout);b.setAttribute('aria-pressed',b.dataset.layout===current)}
 $('moreLayouts').textContent=moreLayouts?'Fewer layouts':'10 more layouts';$('moreLayouts').setAttribute('aria-expanded',moreLayouts);
 for(const b of motionPicks){b.setAttribute('aria-pressed',b.dataset.motion===$('loopMotion').value);b.disabled=mode==='texture'&&['turn','pulse'].includes(b.dataset.motion)}
 $('feedMotionLabel').hidden=$('speedLabel').hidden=mode!=='feed';
 $('seedControls').hidden=!$('independentSeeds').checked;$('clearance').closest('label').hidden=!$('avoidOverlap').checked;$('snapStepLabel').hidden=!$('snap').checked;
 $('handActions').hidden=!pattern;$('freeClear').hidden=current!=='manual';$('resetArrangement').hidden=current==='manual'||!Object.keys(overrides).length;$('addRepeatSet').hidden=!pattern;$('motifMotion').hidden=!pattern;
 $('surprise').hidden=!pattern||['export','check'].includes(task);
 $('emptyStage').hidden=assets.some(a=>a.enabled)||mode==='feed'&&!!$('feedText').value.trim();
 $('qualityLabel').hidden=!['jpeg','webp'].includes($('format').value);
 const timed=task==='motion'||playing;$('timeStrip').hidden=!timed;$('stage').classList.toggle('timed',timed);
 if($('tilePlay').dataset.on!==String(playing)){$('tilePlay').dataset.on=playing;$('tilePlay').innerHTML=icon(playing?'<path d="M8 5v14M16 5v14"/>':'<path d="M7 5v14l12-7z" fill="currentColor"/>')}
 rail();if(task==='colour')JagoRepeatPalette.render();fill();clock();
}
function clock(){const s=n('loopSeconds'),p=$('animate').checked?liveLoopPhase:scrubPhase||0;$('scrub').value=p;$('clock').textContent=(p*s).toFixed(1)+' / '+Number(s.toFixed(1))+' s'}
$('scrub').oninput=()=>{const p=Math.min(.999,n('scrub'));$('animate').checked=false;scrubPhase=p;sync();draw()};
const updateBefore=update;update=function(){updateBefore();sync()};
const renderBefore=renderAssets;renderAssets=function(){renderBefore();dress($('assets'));fill($('assets'));rail()};
const selectionBefore=updateSelection;updateSelection=function(){
 selectionBefore();const many=(window.JagoRepeatCanvas?.selected.length||0)>1,item=many?null:selectedItem;
 if(item!==lastItem){lastItem=item;if(item&&$('mode').value!=='texture')context='motif';else if(context==='motif')context='pattern';sync()}else if(context==='motif')fill($('selectionPanel'));
};
const showBefore=showView;showView=function(v){showBefore(v);if(v!=='tile'&&JagoRepeatCanvas.active===false)JagoRepeatCanvas.stop();if(!['check','export'].includes(task)&&v!=='canvas')workView=v;sync()};
all('[data-view]').forEach(b=>b.onclick=()=>showView(b.dataset.view));
$('tileFrame').onclick=()=>showView(view==='tile'?'repeat':'tile');

/* ---------- Stage ---------- */
const zoomBy=f=>{const v=Math.round(n('zoom')*f);setViewZoom(v,previewView.mode)};
$('zoomIn').onclick=()=>zoomBy(1.25);$('zoomOut').onclick=()=>zoomBy(.8);$('zoomVal').onclick=()=>$('fitView').click();
// The tile frame has handles. Dragging one changes the tile while its top-left corner stays put.
let frameDrag=null;
function frameHandles(){const b=draw.bounds,w=n('tw')*b.s,h=n('th')*b.s;return [['xy',b.x+w,b.y+h],['x',b.x+w,b.y+h/2],['y',b.x+w/2,b.y+h]].filter(([k])=>!(k.includes('x')&&$('tw').disabled||k.includes('y')&&$('th').disabled))}
function frameHit(e){if(view!=='tile'||!draw.bounds||previewView.panTool||previewView.space||$('mode').value==='texture'&&($('tool').value!=='none'||movingTexture))return null;const r=$('preview').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;return frameHandles().find(([,a,b])=>Math.hypot(a-x,b-y)<13)?.[0]||null}
const drawBefore=draw;draw=function(){
 drawBefore();if($('animate').checked)clock();if(view!=='tile'||!draw.bounds)return;
 const g=$('preview').getContext('2d'),b=draw.bounds,d=previewView.dpr;g.save();g.setTransform(d,0,0,d,0,0);g.lineWidth=4;g.strokeStyle='#14252b88';g.strokeRect(b.x,b.y,n('tw')*b.s,n('th')*b.s);g.lineWidth=2;g.strokeStyle='#f2b12c';g.strokeRect(b.x,b.y,n('tw')*b.s,n('th')*b.s);
 for(const [k,x,y]of frameHandles()){g.beginPath();g.roundRect(x-(k==='y'?11:k==='x'?4:7),y-(k==='x'?11:k==='y'?4:7),k==='y'?22:k==='x'?8:14,k==='x'?22:k==='y'?8:14,4);g.fillStyle='#f2b12c';g.fill();g.strokeStyle='#14252b';g.stroke()}g.restore();
};
$('stage').addEventListener('pointerdown',e=>{
 if(e.target!==$('preview')||e.button||exportBusy)return;const kind=frameHit(e);if(!kind)return;e.stopPropagation();e.preventDefault();flushHistory();historyGesture=true;$('animate').checked=false;scrubPhase=null;
 const b={...draw.bounds},fit=previewView.mode==='fit';previewView.mode='actual';$('zoom').value=b.s*(devicePixelRatio||1)*100;frameDrag={kind,fit,x:e.clientX,y:e.clientY,w:n('tw'),h:n('th'),left:b.x,top:b.y};hold();$('preview').setPointerCapture(e.pointerId);
},true);
function hold(){draw();previewView.panX+=frameDrag.left-draw.bounds.x;previewView.panY+=frameDrag.top-draw.bounds.y;draw()}
$('stage').addEventListener('pointermove',e=>{
 if(!frameDrag){if(!e.buttons&&e.target===$('preview')){const k=frameHit(e);$('preview').style.cursor=k?{x:'ew-resize',y:'ns-resize',xy:'nwse-resize'}[k]:previewView.panTool||previewView.space?'grab':view==='tile'?'default':'grab'}return}
 e.stopPropagation();const d=frameDrag,s=draw.bounds.s,snap=v=>Math.max(64,Math.min(4096,e.altKey?Math.round(v):Math.round(v/16)*16));let w=d.w+(e.clientX-d.x)/s,h=d.h+(e.clientY-d.y)/s;if(d.kind==='xy'&&e.shiftKey)h=w*d.h/d.w;
 if(d.kind.includes('x'))$('tw').value=snap(w);if(d.kind.includes('y'))$('th').value=snap(h);update();hold();
},true);
function endFrame(e){if(!frameDrag)return;e.stopPropagation();const fit=frameDrag.fit;frameDrag=null;if(fit)$('fitView').click();historyGesture=false;flushHistory();toast(n('tw')+' × '+n('th')+' px tile')}
$('stage').addEventListener('pointerup',endFrame,true);$('stage').addEventListener('pointercancel',endFrame,true);
// Without the tile frame there is nothing to select, so dragging moves the view.
$('stage').addEventListener('pointerdown',e=>{if(e.target===$('preview')&&view!=='tile'&&!e.button&&!previewView.panTool){previewView.panTool=true;addEventListener('pointerup',()=>{previewView.panTool=false;sync()},{once:true,capture:true})}},true);

/* ---------- Surprise, Explore and Check ---------- */
const newSeed=()=>$('variationSeed').value=crypto.getRandomValues(new Uint32Array(1))[0]%1000000;
function surprise(){if($('surprise').hidden)return;try{const manual=$('layout').value==='manual',now=JSON.stringify(JagoRepeatVariations.getSettings());newSeed();const options=JagoRepeatVariations.propose(true);JagoRepeatVariations.apply(options.find(v=>JSON.stringify(v)!==now)||options[0]);if(manual)toast('New arrangement. Undo brings yours back.');if(task==='explore')exploreRender()}catch(e){toast(e.message)}}
$('surprise').onclick=surprise;
let turn=0;const related=()=>$('exploreReach').querySelector('[aria-pressed=true]').dataset.related==='true';
async function exploreRender(){
 const mine=++turn,grid=$('exploreGrid');let values;try{values=JagoRepeatVariations.propose(related())}catch(e){grid.innerHTML='<p class="help"></p>';grid.firstChild.textContent=e.message;return}
 const picks=values.map(v=>{const b=pick(layoutNames[v.layout],null,128,96);b.title=v.cols+' × '+v.rows;b.onclick=()=>{JagoRepeatVariations.apply(v);picks.forEach(p=>p.setAttribute('aria-pressed',p===b))};return b});grid.replaceChildren(...picks);
 for(const [i,v]of values.entries()){await new Promise(r=>setTimeout(r));if(mine!==turn||task!=='explore')return;const thumb=JagoRepeatRefresh.thumb(JagoRepeatVariations.preview(v),256,192);picks[i].querySelector('canvas').replaceWith(thumb)}
}
$('exploreMore').onclick=()=>{newSeed();exploreRender()};$('compareVariations').onclick=()=>JagoRepeatVariations.compare(related()).catch(e=>toast(e.message));
$('exploreReach').onclick=e=>{const b=e.target.closest('button');if(!b)return;for(const x of $('exploreReach').children)x.setAttribute('aria-pressed',x===b);$('familyLabel').hidden=related();exploreRender()};$('familyLabel').hidden=true;
for(const e of [$('variationLocks'),$('repeatExploreFamily'),$('variationSeed')])e.addEventListener('change',()=>exploreRender());
const looks={normal:['Normal','Your pattern as people will see it.'],seams:['Seams','Lines mark every join, with four corners in the middle. Look for breaks and hard edges.'],far:['Far away','Zoomed out. Look for stripes, clumps or gaps you didn’t plan.'],squint:['Squint','Blurred. Anything that still jumps out will dominate from across a room.']};
let looking='normal';
function look(kind,paint=true){
 looking=kind;$('stage').classList.toggle('squint',kind==='squint');guides=kind==='seams'||$('showEdges').checked;previewView.panX=previewView.panY=0;previewView.mode='fit';$('zoom').value=kind==='far'?20:kind==='seams'?110:75;
 if(kind==='seams'){drawBefore();previewView.panX=n('tw')*draw.bounds.s/2;previewView.panY=n('th')*draw.bounds.s/2}
 for(const b of checkPicks)b.setAttribute('aria-pressed',b.dataset.look===kind);$('checkText').textContent=looks[kind][1];if(paint)draw();
}
const checkPicks=Object.entries(looks).map(([kind,[name]])=>{const b=pick(name,null,128,96);b.dataset.look=kind;b.onclick=()=>look(kind);return b});$('checkPicks').append(...checkPicks);
function checkRender(){
 const factor=Math.min(1,384/Math.max(n('tw'),n('th'))),held=loopPhase;let tile;try{loopPhase=null;tile=rasterTile(factor)}finally{loopPhase=held}
 for(const b of checkPicks){const c=b.querySelector('canvas'),g=c.getContext('2d'),w=c.width,h=c.height,kind=b.dataset.look,s=w/(kind==='far'?7:kind==='seams'?1.6:2.4)/tile.width,x=kind==='seams'?w/2:0,y=kind==='seams'?h/2:0,p=g.createPattern(tile,'repeat');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);p.setTransform(new DOMMatrix().translate(x,y).scale(s));g.filter=kind==='squint'?'blur(9px)':'none';g.fillStyle=p;g.fillRect(-20,-20,w+40,h+40);g.filter='none';if(kind==='seams'){g.strokeStyle='#f2b12c';g.lineWidth=4;g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.moveTo(0,y);g.lineTo(w,y);g.stroke()}}
 const mode=$('mode').value,layout=$('layout').value,odd=(layout==='brick'||layout==='hex'||layout==='diamond')&&n('rows')%2||(layout==='column'||layout==='diamond')&&n('cols')%2||layout==='mirror'&&(n('rows')%2||n('cols')%2);
 $('edgeScore').textContent=mode==='pattern'?odd?'This layout has an odd row or column count, so its rhythm breaks at a join. Even counts fix it.':'Motifs that cross an edge carry on from the opposite side.':mode==='texture'?'Average difference between opposite edges: '+Math.round(JagoTileTools.measure(rasterTile(1))/2.55)+'%. Lower is smoother.':'';
 look(looking);
}

/* ---------- Menus ---------- */
for(const menu of all('[popover]')){
 menu.addEventListener('beforetoggle',e=>{if(e.newState!=='open')return;const r=document.querySelector(`[popovertarget="${menu.id}"]`).getBoundingClientRect(),up=r.top>innerHeight/2;Object.assign(menu.style,{left:Math.max(8,Math.min(innerWidth-272,r.left))+'px',top:up?'auto':r.bottom+6+'px',bottom:up?innerHeight-r.top+10+'px':'auto'})});
 if(menu.id!=='viewMenu')menu.addEventListener('click',e=>{if(e.target.closest('button'))menu.hidePopover()});
}
// The suite bridge adds Send and Resources to the app menu; Send earns a place in the bar.
function placeSend(){const send=$('sendToStudio');if(send&&send.parentElement!==$('sendSlot')){send.textContent='Send…';send.title='Send to another Jago studio';$('sendSlot').append(send)}$('helpBtn').textContent='Help and shortcuts'}
requestAnimationFrame(()=>requestAnimationFrame(placeSend));setTimeout(placeSend,800);

all('[data-press]').forEach(b=>b.onclick=()=>$(b.dataset.press)?.click());

/* ---------- Find ---------- */
const own=e=>[...e.childNodes].filter(c=>c.nodeType===3).map(c=>c.textContent).join(' ').trim().replace(/…$/,''),taskName=s=>s[0].toUpperCase()+s.slice(1),modeOf=e=>e.closest('#patternControls')?'pattern':e.closest('#textureControls')?'texture':e.closest('#feedControls')?'feed':null;
let entries=[],at=0;
function reveal(e){const s=e.closest('#panel>section'),mode=modeOf(e);if(mode&&$('mode').value!==mode)choose($('mode'),mode);if(s.dataset.ctx==='motif'&&!selectedItem)return toast('Click a motif on the tile first.');if(s.dataset.ctx==='artwork'&&!assets[selected])return toast('Choose artwork on the left first.');if(s.dataset.ctx)context=s.dataset.ctx;openTask(s.dataset.panel);for(let d=e.closest('details');d;d=d.parentElement.closest('details'))d.open=true;const box=e.closest('label')||e;box.scrollIntoView({block:'center'});box.classList.remove('flash');void box.offsetWidth;box.classList.add('flash');(e.matches('label')?e.querySelector('input,select,textarea'):e)?.focus({preventScroll:true})}
function collect(){
 const list=[],add=(name,where,run)=>{if(name&&!list.some(x=>x.name===name&&x.where===where))list.push({name,where,run})};
 for(const b of layoutPicks)add(layoutNames[b.dataset.layout]+' layout','Layout',()=>{if($('mode').value!=='pattern')choose($('mode'),'pattern');applyLayout(b.dataset.layout)});
 for(const o of $('mode').options)add(o.dataset.short+' mode','Arrange',()=>choose($('mode'),o.value));
 for(const s of all('#panel>section')){const where=s.dataset.ctx==='motif'?'Motif':s.dataset.ctx==='artwork'?'Artwork':taskName(s.dataset.panel);for(const l of all('label',s))if(!l.closest('#assets')||assets[selected])add(own(l),modeOf(l)==='texture'?'Texture':modeOf(l)==='feed'?'Strip':where,()=>reveal(l));for(const b of all('.btn,.go,#textureToolbar button',s))add(b.textContent.trim().replace(/…$/,''),modeOf(b)==='texture'?'Texture':where,()=>{if(b.closest('#textureToolbar'))reveal(b);b.click()})}
 for(const b of all('#appMenu button:not(.narrow),#sendSlot button,.bar-tools .flat'))add(b.textContent.trim().replace(/…$/,''),'Repeat menu',()=>b.click());
 for(const b of all('#viewMenu button'))add(b.textContent.trim(),'View',()=>b.click());for(const l of all('#viewMenu label'))add(own(l),'View',()=>{const c=l.querySelector('input[type=checkbox]');if(c)c.click();else $('viewBtn').click()});
 for(const o of $('theme').options)add(o.textContent+' appearance','Appearance',()=>choose($('theme'),o.value));
 add('Surprise me','Explore',surprise);add('Undo','',undoAction);add('Redo','',redoAction);return list;
}
function showFinds(){
 const words=$('finderQuery').value.toLowerCase().split(/\s+/).filter(Boolean),score=e=>{const name=e.name.toLowerCase(),text=name+' '+e.where.toLowerCase();return words.every(w=>text.includes(w))?name.startsWith(words[0]||'')?0:name.includes(words[0]||'')?1:2:9};
 const hits=entries.map(e=>[score(e),e]).filter(([s])=>s<9).sort((a,b)=>a[0]-b[0]).slice(0,40).map(([,e])=>e);at=0;
 $('finderResults').replaceChildren(...hits.map((e,i)=>{const b=document.createElement('button'),w=document.createElement('small');b.append(e.name,w);w.textContent=e.where;b.className=i?'':'at';b.onclick=()=>{$('finder').close();e.run()};return b}));if(!hits.length)$('finderResults').innerHTML='<p>Nothing matches. Try a shorter word.</p>';
}
function find(){if(document.querySelector('dialog[open]')||exportBusy)return;entries=collect();$('finderQuery').value='';$('finder').showModal();showFinds();$('finderQuery').focus()}
$('findTool').onclick=find;$('finderQuery').oninput=showFinds;$('finder').onclick=e=>{if(e.target===$('finder'))$('finder').close()};
$('finder').onkeydown=e=>{const rows=[...$('finderResults').querySelectorAll('button')];if(!rows.length)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();rows[at].className='';at=mod(at+(e.key==='ArrowDown'?1:-1),rows.length);rows[at].className='at';rows[at].scrollIntoView({block:'nearest'})}else if(e.key==='Enter'){e.preventDefault();rows[at].click()}};
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();e.stopImmediatePropagation();$('finder').open?$('finder').close():find()}},true);
addEventListener('keydown',e=>{if(isTyping(e.target)||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||document.querySelector('dialog[open]'))return;const k=e.key.toLowerCase();if(k==='t')$('tileFrame').click();else if(k==='r')surprise();else if(k==='p')$('tilePlay').click();else if(k==='escape'&&document.body.classList.contains('repeat-canvas-focus'))$('repeatFocusCanvas').click()});

/* ---------- Adding files by dropping or pasting ---------- */
async function take(list){const files_=[...list],project=files_.find(f=>/\.jagorepeat$/i.test(f.name));if(project)return $('projectFile').onchange({target:{files:[project],value:''}});if(files_.length)await files(files_)}
let depth=0;const carries=e=>[...e.dataTransfer?.types||[]].includes('Files')&&!document.querySelector('dialog[open]');
addEventListener('dragenter',e=>{if(carries(e)){depth++;$('stage').classList.add('dropping')}});addEventListener('dragleave',e=>{if(carries(e)&&--depth<=0){depth=0;$('stage').classList.remove('dropping')}});
addEventListener('dragover',e=>{if(carries(e))e.preventDefault()});addEventListener('drop',e=>{depth=0;$('stage').classList.remove('dropping');if(!carries(e)||e.defaultPrevented)return;e.preventDefault();take(e.dataTransfer.files)});
addEventListener('paste',e=>{if(isTyping(e.target)||document.querySelector('dialog[open]')||e.defaultPrevented)return;const images=[...e.clipboardData.files].filter(f=>f.type.startsWith('image/'));if(images.length){e.preventDefault();files(images.map((f,i)=>/\.(png|jpe?g|webp|svg)$/i.test(f.name)?f:new File([f],'Pasted '+(i+1)+'.'+(f.type.split('/')[1]||'png').replace('jpeg','jpg'),{type:f.type})))}});

dress(document);showView('tile');renderAssets();update();
window.JagoRepeatShell={openTask,setContext,get task(){return task},get context(){return context},find};
})();
