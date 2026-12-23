'use strict';
// Workflow behaviour that sits between the engine and the shell: choosing a layout,
// framing the output, sliding the tile and keeping older projects compatible.
// The page itself is static (index.html); shell.js decides which panel is showing.

// Changing layout starts from that layout's own looseness and an even count where the rhythm needs one.
function layoutSettings(value){
  const even=id=>n(id)%2?String(Math.min(20,n(id)+1)):$(id).value;
  return {layout:value,jitter:value==='organic'?'40':'0',rotJitter:'0',sizeJitter:'0',
    rows:['brick','hex','diamond'].includes(value)?even('rows'):$('rows').value,
    cols:['column','diamond'].includes(value)?even('cols'):$('cols').value};
}
const layoutNames={grid:'Grid',brick:'Brick',column:'Half drop',mirror:'Flip',balanced:'Scatter',organic:'Loose grid',relaxed:'Even gaps',hex:'Honeycomb',diagonal:'Weave',diamond:'Diamond',scatter:'Random',sets:'Counted',symmetryX:'Mirror across',symmetryY:'Mirror down',symmetryXY:'Four-way',manual:'Freeform'};
function applyLayout(value){
  if(value==='manual'){if($('layout').value!=='manual')freeze();selectedItem=null;update();showView('tile');return}
  for(const [id,v] of Object.entries(layoutSettings(value)))$(id).value=v;
  selectedItem=null;overrides={};renderAssets();update();
}
$('resetVariation').onclick=()=>{$('jitter').value=$('layout').value==='organic'?40:0;$('rotJitter').value=$('sizeJitter').value=0;update()};

// Other modules ask for a place by its working name. The shell replaces this once it has loaded.
let openToolPanel=()=>{};
const workflowModeInput=$('mode').oninput;
let modeWas=$('mode').value,tileBeforeStrip=null;
// A strip sizes the tile to its artwork, so the pattern or texture gets its own tile back afterwards.
$('mode').addEventListener('input',()=>{const now=$('mode').value;if(now==='feed'&&modeWas!=='feed')tileBeforeStrip={tw:$('tw').value,th:$('th').value,owner:$('suiteProjectId')?.value};else if(now!=='feed'&&modeWas==='feed'&&tileBeforeStrip?.owner===$('suiteProjectId')?.value){$('tw').value=tileBeforeStrip.tw;$('th').value=tileBeforeStrip.th;tileBeforeStrip=null}modeWas=now;},true);
$('mode').oninput=e=>{workflowModeInput?.(e);selectedItem=null;renderAssets();openToolPanel('arrange')};

// Sliding the tile moves its boundary through the same pattern. It never changes the artwork.
$('boundaryView').onchange=()=>{const at=({normal:[0,0],x:[50,0],y:[0,50],quarters:[50,50]})[$('boundaryView').value];if(!at)return;[$('ox').value,$('oy').value]=at;update();showView('tile')};

// Canvas framing changes the finished frame only.
const framingIds=['canvasStyle','canvasSource','canvasScale','canvasAngle','canvasX','canvasY'];
const framingDefaults={canvasScale:100,canvasAngle:0,canvasX:0,canvasY:0,canvasStyle:'repeat'};
keys.push(...framingIds);
for(const id of framingIds)$(id).oninput=()=>{const e=$(id);if(e.type==='number'){if(e.value==='')return;e.value=Math.max(Number(e.min),Math.min(Number(e.max),n(id)))}update()};
$('cropCanvas').onclick=()=>{Object.assign($('canvasStyle'),{value:'repeat'});$('canvasScale').value=400;$('canvasX').value=-25;$('canvasY').value=$('canvasAngle').value=0;update()};
$('resetCanvas').onclick=()=>{for(const [k,v] of Object.entries(framingDefaults))$(k).value=v;update()};
const previousOutputInput=$('output').oninput;
$('output').oninput=e=>{previousOutputInput?.(e);showView($('output').value==='tile'?'repeat':'canvas');update()};

const updateBeforeWorkspace=update;
update=function(){
  updateBeforeWorkspace();modeWas=$('mode').value;
  const tileOutput=$('output').value==='tile',manual=$('layout').value==='manual',offset=mod(n('ox'),100)+','+mod(n('oy'),100);
  $('canvasFramingControls').hidden=tileOutput;
  $('generatedControls').hidden=manual;
  $('cols').closest('.pair').hidden=$('layout').value==='sets';
  $('boundaryView').value=({'0,0':'normal','50,0':'x','0,50':'y','50,50':'quarters'})[offset]||'custom';
  const source=$('canvasSource'),value=source.value,signature=assets.map(a=>a.name).join('|');
  if(source.dataset.signature!==signature){source.innerHTML=assets.map((a,i)=>`<option value="${i}">${esc(a.name)}</option>`).join('');source.value=assets[Number(value)]?value:'0';source.dataset.signature=signature}
  $('canvasSourceLabel').hidden=$('canvasStyle').value!=='single';
  const counted=$('layout').value==='sets';
  document.querySelectorAll('.source-copy-controls').forEach(box=>{box.hidden=$('mode').value!=='pattern';box.querySelectorAll('label').forEach(l=>l.hidden=!counted);box.querySelector('button').hidden=counted});
};

// A linked selection says what will move with it.
const selectionBeforeWorkspace=updateSelection;
updateSelection=function(){
  selectionBeforeWorkspace();
  const p=selectedPlacement(),target=$('editTarget').value,related=p?placements().filter(q=>q.a===p.a&&(target==='linked'||q.setId===p.setId)):[];
  const reflected=related.some(q=>(q.linkX||1)!==(p.linkX||1)||(q.linkY||1)!==(p.linkY||1));
  $('linkedHelp').hidden=!p||!['set','linked'].includes(target)||related.length<2;
  $('linkedHelp').textContent=reflected?'Mirrored partners move and turn symmetrically.':'These copies move, resize and turn together.';
};

// Starting points.
for(const button of document.querySelectorAll('[data-preset]')){const handler=button.onclick;button.onclick=async()=>{await handler();if($('layout').value==='brick'&&n('rows')%2)$('rows').value=Math.min(20,n('rows')+1);renderAssets();update();openToolPanel('arrange')}}

// Projects saved before canvas framing existed open with neutral framing.
const openCompatibleProject=$('projectFile').onchange;
$('projectFile').onchange=async e=>{
  let settings=null;try{settings=JSON.parse(await e.target.files[0].text()).settings||{}}catch{}
  if(settings)for(const [k,v] of Object.entries({...framingDefaults,canvasSource:0,repeatColourways:'[]'}))if(settings[k]===undefined)$(k).value=v;
  await openCompatibleProject(e);
  if(settings){if(settings.canvasScale===undefined&&settings.layout==='organic'&&n('jitter')===0)$('jitter').value=40;update()}
};

// Group counts live with the artwork they belong to.
const renderBeforeWorkspace=renderAssets;
renderAssets=function(){
  renderBeforeWorkspace();
  document.querySelectorAll('.asset-settings').forEach(settings=>{
    const label=key=>settings.querySelector(`[data-key="${key}"]`).closest('label'),box=document.createElement('div'),counted=$('layout').value==='sets';
    box.className='source-copy-controls';box.hidden=$('mode').value!=='pattern';
    const use=document.createElement('button');use.className='btn';use.textContent='Set exact counts';use.title='Use a set number of groups from each artwork, such as three leaves and one flower';use.hidden=counted;
    use.onclick=()=>{$('mode').value='pattern';applyLayout('sets')};
    box.append(label('repeatCount'),label('repeatStyle'),use);
    box.querySelectorAll('label').forEach(l=>l.hidden=!counted);
    settings.append(box);
  });
};
