// SPDX-License-Identifier: MIT
// Recolour SVG artwork. Each asset keeps its original source and an ink map, so
// colours can always be separated again; the rendered source still travels everywhere.
(()=>{
const probe=canvas(1,1).getContext('2d'),found=new Map();
function normal(value){
 probe.fillStyle='#000001';probe.fillStyle=value;const a=probe.fillStyle;probe.fillStyle='#000002';probe.fillStyle=value;
 return a===probe.fillStyle&&/^#[0-9a-f]{6}$/.test(a)?a:null;
}
// Visits every paint colour, leaving url(#id) and href="#id" references alone.
const token=/(url\(\s*['"]?#[^)]*\)|href\s*=\s*["']#[^"']*["'])|(#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgb\([^)]*\))|((?:fill|stroke|stop-color|flood-color)\s*[=:]\s*["']?\s*)([a-z]+)(?=["';\s}])/gi;
function walk(text,change){return text.replace(token,(all,ref,code,lead,name)=>{if(ref)return all;const raw=code||name,ink=normal(raw);if(!ink)return all;const next=change(ink);return next===ink?all:(lead||'')+next})}
const isSVG=src=>/^data:image\/svg\+xml/i.test(src||'');
function read(src){const i=src.indexOf(',');return /;base64/i.test(src.slice(0,i))?decodeURIComponent(escape(atob(src.slice(i+1)))):decodeURIComponent(src.slice(i+1))}
const write=text=>'data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(text)));
// Project files are untrusted, so a stored map only counts when it has the right shape.
function base(a){const k=a.inks;return k&&isSVG(k.src)&&k.map&&typeof k.map==='object'&&Object.entries(k.map).every(p=>p.every(c=>/^#[0-9a-f]{6}$/.test(c)))?k:{src:a.src,map:{}}}
function counts(src){let c=found.get(src);if(!c){c=new Map();try{walk(read(src),ink=>{c.set(ink,(c.get(ink)||0)+1);return ink})}catch{}found.set(src,c);if(found.size>60)found.delete(found.keys().next().value)}return c}
const drawable=a=>a.enabled&&isSVG(a.src)&&!a.animation;
function inks(){
 const all=new Map();
 for(const a of assets.filter(drawable)){const b=base(a);for(const [ink,n]of counts(b.src)){const e=all.get(ink)||{ink,now:b.map[ink]||ink,uses:0};e.uses+=n;all.set(ink,e)}}
 return [...all.values()].sort((a,b)=>b.uses-a.uses).slice(0,20);
}
let job=0;
async function recolour(changes){
 const turn=++job,done=[];
 for(const a of assets.filter(drawable)){
  const b=base(a),own=counts(b.src),map={...b.map};let touched=false;
  for(const [ink,next]of Object.entries(changes))if(own.has(ink)&&(map[ink]||ink)!==next){next===ink?delete map[ink]:map[ink]=next;touched=true}
  if(!touched)continue;
  const plain=!Object.keys(map).length,src=plain?b.src:await cleanSource(write(walk(read(b.src),ink=>map[ink]||ink))),img=new Image();img.src=src;await img.decode();
  done.push([a,{src,img},plain?null:{src:b.src,map}]);
 }
 if(turn!==job)return false;
 for(const [a,look,kept]of done){Object.assign(a,look);if(kept)a.inks=kept;else delete a.inks}
 if(done.length)renderAssets();update();return true;
}
async function step(changes,ground){flushHistory();const held=historyGesture;historyGesture=true;try{if(ground){$('bg').value=ground;$('keyColour').value='custom'}await recolour(changes)}catch(e){toast('That artwork could not be recoloured.')}finally{historyGesture=held;flushHistory()}}

const ways=[['Garden','#ffecc4','#14252b','#007f7a','#a34c1f','#f2b12c'],['Night market','#14252b','#a34c1f','#009590','#f2b12c','#ffecc4'],['Riso','#f6efe4','#2b3a8c','#1f7a5c','#ff5a4e','#ffb7a8'],['Orchard','#dfe8c8','#4a1f2b','#b3324a','#4f7a3a','#f0b95b'],['Dusk','#2a1f3d','#7c3f7a','#e0607a','#f7a072','#fbe3c0'],['Coast','#e6f1f3','#12394f','#2f7fa3','#e46f4d','#f3c46b'],['Two-tone','#fbf3df','#a34c1f']];
const light=c=>[.2126,.7152,.0722].reduce((s,k,i)=>s+k*parseInt(c.slice(1+i*2,3+i*2),16),0);
function between(a,b,t){return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')}
// Darkest ink takes the darkest colour. Extra inks land between palette colours, so none merge.
function ramp(way,list){
 const tones=way.slice(2).sort((a,b)=>light(a)-light(b)),order=[...list].sort((a,b)=>light(a.ink)-light(b.ink)),out={};if(tones.length===1)tones.push(between(tones[0],way[1],.55));
 order.forEach((e,i)=>{const at=order.length<2?tones.length-1:i*(tones.length-1)/(order.length-1),k=Math.min(tones.length-2,Math.floor(at));out[e.ink]=order.length<=tones.length?tones[Math.round(at)]:between(tones[k],tones[k+1],at-k)});return out;
}
function bar(name,colours,apply){const b=document.createElement('button');b.className='way';b.title=name;b.setAttribute('aria-label',name+' colours');for(const c of colours){const s=document.createElement('span');s.style.background=c;b.append(s)}b.onclick=apply;return b}
// Your own colourways: {name,colours:[background,...inks],map}. They travel inside the project
// and are also remembered on this computer, so a new project starts with them too.
const store=document.createElement('input');store.type='hidden';store.id='repeatColourways';store.value='[]';document.body.append(store);keys.push(store.id);
const shelf='jago-repeat-colourways',hex=/^#[0-9a-f]{6}$/,same=(a,b)=>a.name===b.name&&a.colours.join()===b.colours.join();
function valid(text){try{const list=JSON.parse(text);return Array.isArray(list)?list.filter(w=>w&&typeof w.name==='string'&&w.name.trim()&&w.name.length<=40&&Array.isArray(w.colours)&&w.colours.length>1&&w.colours.length<22&&w.colours.every(c=>hex.test(c))).slice(0,24).map(w=>({name:w.name,colours:[...w.colours],map:w.map&&typeof w.map==='object'&&Object.entries(w.map).every(p=>p.every(c=>hex.test(c)))?w.map:null})):[]}catch{return []}}
function shelved(){try{return valid(localStorage.getItem(shelf)||'[]')}catch{return []}}
function mine(){const list=valid(store.value);for(const w of shelved())if(!list.some(x=>same(x,w)))list.push(w);return list}
function keepWays(change){flushHistory();store.value=JSON.stringify(change(valid(store.value)).slice(-24));try{localStorage.setItem(shelf,JSON.stringify(change(shelved()).slice(-24)))}catch{}update();flushHistory()}
// Exact ink choices are used when the artwork matches; other artwork gets the same colours by tone.
const fit=(way,list)=>way.map&&list.every(e=>way.map[e.ink])?Object.fromEntries(list.map(e=>[e.ink,way.map[e.ink]])):ramp([way.name,...way.colours],list);
function codes(text){return [...text.matchAll(/(?:^|[^0-9a-z])#?([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/gi)].map(m=>'#'+(m[1].length===3?[...m[1]].map(c=>c+c).join(''):m[1]).toLowerCase())}
function make(){
 const list=inks(),start=[$('bg').value,...new Set(list.map(e=>e.now))].slice(0,21);let colours=[...start];
 const dlg=document.createElement('dialog');dlg.className='way-dialog';dlg.innerHTML='<button class="close-dialog" aria-label="Close">×</button><h2>Your own colourway</h2><label>Name<input id="wayName" maxlength="40" placeholder="My colours"></label><p>Background first, then inks.</p><div class="inks" id="wayInks"></div><p><button id="wayAdd">Add an ink</button> <button id="wayLess">Remove last ink</button></p><label>Colour codes<input id="wayCodes" spellcheck="false" autocomplete="off"></label><p class="help">Type or paste hex codes, such as #ffecc4 #14252b #a34c1f.</p><p><button class="primary" id="waySave">Save and use</button></p>';
 document.body.append(dlg);const q=id=>dlg.querySelector('#'+id);
 const paint=(text=true)=>{q('wayInks').replaceChildren(...colours.map((c,i)=>{const x=document.createElement('input');x.type='color';x.value=c;x.setAttribute('aria-label',i?'Ink '+i:'Background');x.title=i?'Ink '+i:'Background';x.oninput=()=>{colours[i]=x.value;q('wayCodes').value=colours.join(' ')};return x}));if(text)q('wayCodes').value=colours.join(' ');q('wayAdd').disabled=colours.length>20;q('wayLess').disabled=colours.length<3};
 q('wayCodes').oninput=()=>{const next=codes(q('wayCodes').value);if(next.length>1){colours=next.slice(0,21);paint(false)}};
 q('wayAdd').onclick=()=>{colours.push(between(colours.at(-1),'#ffffff',.35));paint()};q('wayLess').onclick=()=>{colours.pop();paint()};
 dlg.querySelector('.close-dialog').onclick=()=>dlg.close();dlg.onclose=()=>dlg.remove();
 q('waySave').onclick=()=>{if(codes(q('wayCodes').value).length<2)return toast('Add a background and at least one ink.');const taken=mine().map(w=>w.name);let name=q('wayName').value.trim();if(!name)for(let i=1;taken.includes(name=i>1?'My colours '+i:'My colours');i++);
  const way={name,colours:[...colours],map:colours.join()===start.join()?Object.fromEntries(list.map(e=>[e.ink,e.now])):null};keepWays(all=>[...all.filter(w=>w.name!==name),way]);dlg.close();if(list.length)step(fit(way,inks()),way.colours[0])};
 paint();dlg.showModal();q('wayName').focus();
}
$('makeWay').onclick=make;
let shown='';
function render(){
 const list=inks(),signature=JSON.stringify([list,$('bg').value,assets.some(a=>a.enabled&&!isSVG(a.src)),mine()]);if(signature===shown)return;shown=signature;
 const holder=$('inks');
 // Rebuild only when the set changes, so an open colour picker stays attached.
 if(holder.dataset.set!==list.map(e=>e.ink).join()){
  holder.dataset.set=list.map(e=>e.ink).join();holder.replaceChildren(...list.map(e=>{
   const i=document.createElement('input');i.type='color';i.dataset.ink=e.ink;let open=false,last=null;
   i.oninput=()=>{if(!open){open=true;flushHistory();historyGesture=true}last=recolour({[e.ink]:i.value}).catch(()=>{})};
   i.onchange=async()=>{await last;open=false;historyGesture=false;flushHistory()};return i}));
 }
 for(const i of holder.children){const e=list.find(e=>e.ink===i.dataset.ink);if(document.activeElement!==i||!historyGesture)i.value=e.now;i.title='Change this ink';i.setAttribute('aria-label','Ink '+e.now)}
 const others=assets.some(a=>a.enabled&&!isSVG(a.src));
 $('inkHelp').textContent=!list.length?'Photos and PNGs keep their own colours. SVG artwork can be recoloured here.':others?'Photos and PNGs keep their own colours.':'';
 $('inkTools').hidden=!list.length;if(!list.length)return;
 const original=list.every(e=>e.now===e.ink),first=bar('Original',[$('bg').value,...list.slice(0,6).map(e=>e.ink)],()=>step(Object.fromEntries(list.map(e=>[e.ink,e.ink]))));first.setAttribute('aria-pressed',original);
 $('ways').replaceChildren(first,...ways.map(way=>{const map=ramp(way,list),b=bar(way[0],way.slice(1),()=>step(map,way[1]));b.setAttribute('aria-pressed',!original&&$('bg').value===way[1]&&list.every(e=>e.now===map[e.ink]));return b}));
 $('myWays').replaceChildren(...mine().map(way=>{const map=fit(way,list),row=document.createElement('div'),x=document.createElement('button'),b=bar(way.name,way.colours,()=>step(map,way.colours[0]));row.className='own-way';b.setAttribute('aria-pressed',$('bg').value===way.colours[0]&&list.every(e=>e.now===map[e.ink]));x.className='sq';x.textContent='×';x.title='Remove '+way.name;x.setAttribute('aria-label',x.title);x.onclick=()=>keepWays(all=>all.filter(w=>!same(w,way)));row.append(b,x);return row}));
 $('shuffleInks').hidden=list.length<2;
}
$('shuffleInks').onclick=()=>{const list=inks(),now=list.map(e=>e.now),turn=1+Math.floor(Math.random()*(list.length-1));for(let i=now.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[now[i],now[j]]=[now[j],now[i]]}if(now.every((c,i)=>c===list[i].now))now.push(...now.splice(0,turn));step(Object.fromEntries(list.map((e,i)=>[e.ink,now[i]])))};
window.JagoRepeatPalette={inks,recolour,step,ways,mine,make,codes,walk,render};
})();
