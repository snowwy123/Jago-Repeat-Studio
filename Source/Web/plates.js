// SPDX-License-Identifier: MIT
// Print plates: one black plate per ink, with a preview that can slip out of register.
(()=>{
const still=factor=>{const phase=loopPhase;try{loopPhase=null;return rasterTile(factor)}finally{loopPhase=phase}};
const blob=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Choose a smaller plate size.')),'image/png'));
const bytes=async c=>new Uint8Array(await(await blob(c)).arrayBuffer());
function colours(count){
 const vector=$('mode').value==='pattern'&&assets.filter(a=>a.enabled).every(a=>/^data:image\/svg/i.test(a.src)&&!a.animation),paper=$('transparent').checked?'#ffffff':$('bg').value;
 let list=vector?[...new Set(JagoRepeatPalette.inks().map(e=>e.now))]:[];
 if(!list.length||list.length>count){const t=still(Math.min(1,360/Math.max(n('tw'),n('th'))));list=RepeatPlates.find(t.getContext('2d').getImageData(0,0,t.width,t.height).data,count+1)}
 return [paper,...list.filter(c=>c!==paper&&RepeatPlates.rgb(c).some((v,i)=>Math.abs(v-RepeatPlates.rgb(paper)[i])>16)).slice(0,count)];
}
function plate(cover,w,h,colour,marks=0,name=''){
 const c=canvas(w+marks*2,h+marks*2),g=c.getContext('2d'),d=g.createImageData(w,h),[r,q,b]=RepeatPlates.rgb(colour);
 for(let i=0;i<cover.length;i++){d.data[i*4]=r;d.data[i*4+1]=q;d.data[i*4+2]=b;d.data[i*4+3]=cover[i]}
 const t=canvas(w,h);t.getContext('2d').putImageData(d,0,0);if(marks){g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)}g.drawImage(t,marks,marks);
 if(marks){const s=marks*.32;g.strokeStyle='#000';g.lineWidth=Math.max(1,marks/40);for(const [x,y]of [[marks/2,marks/2],[c.width-marks/2,marks/2],[marks/2,c.height-marks/2],[c.width-marks/2,c.height-marks/2]]){g.beginPath();g.arc(x,y,s*.6,0,7);g.moveTo(x-s,y);g.lineTo(x+s,y);g.moveTo(x,y-s);g.lineTo(x,y+s);g.stroke()}g.fillStyle='#000';g.font='600 '+Math.round(marks*.3)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(name,c.width/2,marks/2)}
 return c;
}
function open(){
 if(!assets.some(a=>a.enabled))return toast('Add some artwork first.');$('animate').checked=false;
 const dlg=document.createElement('dialog');dlg.className='repeat-plates-dialog';
 dlg.innerHTML='<button class="close-dialog" aria-label="Close">×</button><h2>Print plates</h2><div class="plates-layout"><canvas id="plateView" aria-label="Preview of the plates printed together"></canvas><div><p>One black plate for each ink, ready for screen print, riso, block or foil.</p><label>Most inks<input id="plateCount" type="number" min="1" max="8" value="6"></label><div id="plateList"></div><label>Slip: <output id="slipOut">none</output><input id="plateSlip" type="range" min="0" max="12" step="1" value="0"></label><label class="check"><input id="plateMulti" type="checkbox">Inks show through each other</label><label class="check"><input id="plateMarks" type="checkbox" checked>Register marks and names</label><label>Size<select id="plateSize"><option value="1">Tile size</option><option value="2" selected>2×</option><option value="4">4×</option></select></label><p><button id="plateSave" class="primary">Save plates</button></p><p id="plateStatus" role="status"></p></div></div>';
 document.body.append(dlg);const q=id=>dlg.querySelector('#'+id);let list=[],off=new Set(),sheets=[];
 const print=()=>{
  const c=q('plateView'),g=c.getContext('2d'),slip=+q('plateSlip').value;q('slipOut').textContent=slip?slip+' px':'none';
  g.globalCompositeOperation='source-over';g.fillStyle=list[0];g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation=q('plateMulti').checked?'multiply':'source-over';
  sheets.forEach((s,i)=>{if(off.has(i))return;const a=i*2.4,k=i?slip:0,p=g.createPattern(s,'repeat');p.setTransform(new DOMMatrix().translate(Math.cos(a)*k,Math.sin(a)*k));g.fillStyle=p;g.fillRect(0,0,c.width,c.height)});g.globalCompositeOperation='source-over';
 };
 const separate=()=>{
  list=colours(Math.max(1,Math.min(8,+q('plateCount').value||6)));off.clear();
  const view=still(Math.min(1,520/Math.max(n('tw'),n('th')))),covers=RepeatPlates.split(view.getContext('2d').getImageData(0,0,view.width,view.height).data,list);
  sheets=covers.map((c,i)=>plate(c,view.width,view.height,list[i+1]));Object.assign(q('plateView'),{width:view.width,height:view.height});
  q('plateList').replaceChildren(...covers.map((cover,i)=>{const row=document.createElement('label');row.className='check plate-row';const box=document.createElement('input');box.type='checkbox';box.checked=true;box.onchange=()=>{box.checked?off.delete(i):off.add(i);print()};const dot=document.createElement('span');dot.className='plate-dot';dot.style.background=list[i+1];const share=cover.reduce((s,v)=>s+v,0)/cover.length/2.55;row.append(box,dot,'Ink '+(i+1)+' covers '+(share<1?'under 1':Math.round(share))+'%');return row}));print();
 };
 q('plateCount').onchange=separate;q('plateSlip').oninput=q('plateMulti').onchange=print;dlg.querySelector('.close-dialog').onclick=()=>dlg.close();dlg.onclose=()=>dlg.remove();
 q('plateSave').onclick=async()=>{
  const b=q('plateSave'),status=q('plateStatus');b.disabled=true;status.textContent='Making plates…';await new Promise(r=>setTimeout(r,20));
  try{
   const f=Math.min(+q('plateSize').value,Math.sqrt(24e6/(n('tw')*n('th')))),full=still(f),w=full.width,h=full.height,covers=RepeatPlates.split(full.getContext('2d').getImageData(0,0,w,h).data,list),zip=new PNGSequenceZip(),marks=q('plateMarks').checked?Math.round(Math.max(48,w*.05)):0;
   for(let i=0;i<covers.length;i++)if(!off.has(i))zip.add('ink-'+(i+1)+'-'+list[i+1].slice(1)+'.png',await bytes(plate(covers[i],w,h,'#000000',marks,'Ink '+(i+1)+'  '+list[i+1])));
   if(!zip.count)throw Error('Tick at least one ink.');
   zip.add('together.png',await bytes(full));zip.add('inks.txt',new TextEncoder().encode('Paper '+list[0]+'\r\n'+list.slice(1).map((c,i)=>'Ink '+(i+1)+' '+c).join('\r\n')+'\r\nTile '+w+' x '+h+' px. Black prints solid; greys are soft edges.\r\n'));
   dlg.close();download(zip.finish(),'jago-repeat-plates.zip');
  }catch(e){status.textContent=e.message}finally{b.disabled=false}
 };
 separate();dlg.showModal();
}
$('printPlates').onclick=()=>{try{open()}catch(e){toast(e.message)}};window.JagoRepeatPlates={open,colours};
})();
