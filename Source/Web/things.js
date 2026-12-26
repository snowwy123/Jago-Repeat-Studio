// SPDX-License-Identifier: MIT
// See the pattern on things. Every object is drawn here from its shape: the pattern is wrapped over
// the surface pixel by pixel, then lit. Nothing is a photograph and nothing leaves this device.
(()=>{
const W=1200,H=900,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const still=factor=>{const phase=loopPhase;try{loopPhase=null;return rasterTile(factor)}finally{loopPhase=phase}};
// Paints a surface: `at(x,y)` gives [across, down, light, cover] in scene pixels, or nothing outside it.
function wrap(g,tile,size,box,at){
 const [x0,y0,w,h]=box,out=g.getImageData(x0,y0,w,h),d=out.data,t=tile.data,tw=tile.width,th=tile.height,k=tw/size;
 for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p+=4){
  const s=at(x+x0+.5,y+y0+.5);if(!s||s[3]<=0)continue;
  const u=s[0]*k-.5,v=s[1]*k-.5,ui=Math.floor(u),vi=Math.floor(v),fu=u-ui,fv=v-vi,a=((ui%tw)+tw)%tw,b=(a+1)%tw,c=(((vi%th)+th)%th)*tw,e=((((vi+1)%th)+th)%th)*tw;
  for(let q=0;q<3;q++){const m=(t[(c+a)*4+q]*(1-fu)+t[(c+b)*4+q]*fu)*(1-fv)+(t[(e+a)*4+q]*(1-fu)+t[(e+b)*4+q]*fu)*fv,l=s[2],lit=l<1?m*l:m+(255-m)*(l-1);d[p+q]=d[p+q]*(1-s[3])+lit*s[3]}d[p+3]=255;
 }
 g.putImageData(out,x0,y0);
}
function shadow(g,x,y,rx,ry,dark=.35){g.save();g.translate(x,y);g.scale(rx,ry);const r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,'rgba(20,20,25,'+dark+')');r.addColorStop(.55,'rgba(20,20,25,'+dark*.6+')');r.addColorStop(1,'rgba(20,20,25,0)');g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore()}
function shade(hex,k){return 'rgb('+[1,3,5].map(i=>{const v=parseInt(hex.slice(i,i+2),16);return Math.round(k<0?v*(1+k):v+(255-v)*k)})+')'}
function ground(g,c,line){g.fillStyle=c;g.fillRect(0,0,W,H);const f=g.createLinearGradient(0,line-40,0,H);f.addColorStop(0,shade(c,-.1));f.addColorStop(1,shade(c,.12));g.fillStyle=f;g.fillRect(0,line,W,H-line);const l=g.createRadialGradient(380,160,0,380,160,900);l.addColorStop(0,'#ffffff40');l.addColorStop(1,'#ffffff00');g.fillStyle=l;g.fillRect(0,0,W,H)}
const blob=(g,colour,draw)=>{g.fillStyle=colour;g.beginPath();draw();g.fill()};
const things={
 cushion:{name:'Cushion',size:300,draw(g,t,s,c){
  ground(g,c,610);shadow(g,600,800,430,60,.5);const R=335,cx=600,cy=470;
  // A stuffed square: the sides pull in, the corners reach out, and the middle swells.
  wrap(g,t,s,[210,80,780,780],(x,y)=>{
   const a=(x-cx)/R,b=(y-cy)/R,u=a/(1-.085*(1-b*b)),v=b/(1-.085*(1-a*a)),m=Math.max(Math.abs(u),Math.abs(v));if(m>1.02)return;
   const e=(1-u*u)*(1-v*v),q=clamp(e)**.42,nx=u*(1-v*v)*.9/(q+.25),ny=v*(1-u*u)*.9/(q+.25),crease=Math.sin((u-v)*9)*.03*smooth(.55,1,m)+Math.sin((u+v)*11)*.025*smooth(.6,1,m),pipe=m>.975?-.22+Math.sin((m-.975)/.045*3.1)*.3:0;
   return [x-u*(1-q)*36,y-v*(1-q)*36,clamp(.98-nx*.22-ny*.26-(1-q)*.12,.42,1.16)+crease+pipe*.6,1-smooth(1.005,1.02,m)];
  });
 }},
 room:{name:'Wallpaper',size:210,draw(g,t,s,c){
  wrap(g,t,s,[0,0,W,700],(x,y)=>[x,y,1.04-Math.hypot(x-860,y-250)/2600-(y>640?(y-640)/500:0),1]);
  g.fillStyle='#b08456';g.fillRect(0,690,W,210);
  for(let i=-6;i<15;i+=2)blob(g,'#b98d5f',()=>{const x=i*110-440;g.moveTo(600+x,731);g.lineTo(710+x,731);g.lineTo(600+(x+110)*1.7,H);g.lineTo(600+x*1.7,H)});
  g.fillStyle='#f1ede4';g.fillRect(0,690,W,40);g.fillStyle='#d8d2c6';g.fillRect(0,726,W,5);
  // Sideboard, lamp and vase.
  shadow(g,560,828,470,34,.55);blob(g,c,()=>g.roundRect(190,520,740,240,14));
  for(let i=0;i<3;i++){blob(g,shade(c,-.18),()=>g.roundRect(208+i*238,540,228,200,8));blob(g,shade(c,.35),()=>g.arc(322+i*238,566,7,0,7))}
  for(const x of [230,870])blob(g,shade(c,-.45),()=>{g.moveTo(x-12,760);g.lineTo(x+12,760);g.lineTo(x+5,832);g.lineTo(x-5,832)});
  g.fillStyle=shade(c,.14);g.fillRect(180,512,760,14);g.fillStyle='#c9a45a';g.fillRect(785,372,9,138);blob(g,'#c9a45a',()=>g.ellipse(790,510,46,9,0,0,7));
  const l=g.createLinearGradient(700,0,880,0);l.addColorStop(0,'#f3e3c0');l.addColorStop(.45,'#fff6df');l.addColorStop(1,'#e4cf9f');blob(g,l,()=>{g.moveTo(742,246);g.lineTo(838,246);g.lineTo(884,384);g.lineTo(696,384)});
  for(const [a,k]of [[-.55,150],[-.2,190],[.15,170],[.5,140]]){
   g.save();g.translate(342,384);g.rotate(a);g.fillStyle='#4e6a4c';g.fillRect(-2,-k,4,k);
   for(let i=30;i<k;i+=26)for(const m of [-1,1]){g.save();g.translate(0,-i);g.rotate(m*.95);blob(g,i%52<26?'#6d8d62':'#5a7a55',()=>g.ellipse(0,-17,8,19,0,0,7));g.restore()}g.restore();
  }
  blob(g,'#33424c',()=>{g.moveTo(330,512);g.bezierCurveTo(268,480,280,410,322,402);g.lineTo(322,378);g.lineTo(362,378);g.lineTo(362,402);g.bezierCurveTo(404,410,416,480,354,512)});
 }},
 mug:{name:'Mug',size:200,draw(g,t,s,c){
  ground(g,c,600);const cx=560,r=215,top=250,base=770,tip=46;shadow(g,610,790,330,46,.6);
  g.lineWidth=46;g.strokeStyle='#d9d6cf';g.beginPath();g.ellipse(790,500,112,142,0,-1.75,1.75);g.stroke();g.lineWidth=26;g.strokeStyle='#f7f5f0';g.beginPath();g.ellipse(786,494,112,142,0,-1.75,1.75);g.stroke();
  wrap(g,t,s,[cx-r-2,top-4,r*2+4,base-top+tip+10],(x,y)=>{
   const a=(x-cx)/r;if(Math.abs(a)>1)return;const q=Math.sqrt(1-a*a),low=y-base-tip*q,up=top-y;if(up>1||low>1)return;
   return [cx+Math.asin(a)*r,y-tip*q,.56+q*.42-a*.12+.42*Math.exp(-(((a+.52)/.075)**2))-smooth(-30,0,low)*.12,Math.min(1-smooth(-1,1,low),1-smooth(-1,1,up),smooth(0,.012,1-Math.abs(a)))];
  });
  blob(g,'#f7f5f0',()=>g.ellipse(cx,top,r,tip,0,0,7));const i=g.createLinearGradient(cx-r,0,cx+r,0);i.addColorStop(0,'#a9a59c');i.addColorStop(1,'#e8e5de');blob(g,i,()=>g.ellipse(cx,top+2,r-14,tip-8,0,0,7));
  g.save();g.beginPath();g.ellipse(cx,top+2,r-14,tip-8,0,0,7);g.clip();blob(g,'#4a2c1b',()=>g.ellipse(cx,top+22,r-18,tip-8,0,0,7));g.restore();
 }},
 tote:{name:'Tote bag',size:230,draw(g,t,s,c){
  ground(g,c,680);shadow(g,600,836,330,34,.55);
  const handle=(k,y)=>{g.lineWidth=30;g.strokeStyle=k;g.beginPath();g.moveTo(500,y);g.bezierCurveTo(488,20,712,20,700,y);g.stroke()};handle('#b9a988',300);
  wrap(g,t,s,[320,250,560,600],(x,y)=>{
   const v=(y-270)/560,half=242+v*22+Math.sin(v*5)*4,u=(x-600)/half,sag=Math.sin(u*2.2+.4)*7,yy=y-270-sag*(1-v),bottom=y-(828-Math.abs(u)**4*22);if(Math.abs(u)>1.01||yy<-1||bottom>1)return;
   const fold=Math.sin(u*7+v*2.4)*.05*(1-v*.55)+Math.sin(u*3.1-v*4)*.055+Math.sin(u*15+v)*.018*(1-v),drift=Math.sin(u*7+v*2.4)*5*(1-v);
   return [x+drift,y-sag,.93+fold-u*.08-smooth(.86,1,Math.abs(u))*.2-(yy<34&&yy>30?.18:0)-smooth(.9,1,v)*.14,Math.min(smooth(-1,1,yy+.5),1-smooth(-1,1,bottom),1-smooth(1,1.008,Math.abs(u)))];
  });
  handle('#d8c9a6',330);for(const x of [500,700]){g.fillStyle='#d8c9a6';g.fillRect(x-15,318,30,62);g.strokeStyle='#a8946b';g.lineWidth=2.5;g.setLineDash([6,4]);g.strokeRect(x-10,336,20,38);g.beginPath();g.moveTo(x-10,336);g.lineTo(x+10,374);g.moveTo(x+10,336);g.lineTo(x-10,374);g.stroke();g.setLineDash([])}
 }},
 gift:{name:'Gift wrap',size:210,draw(g,t,s,c){
  ground(g,c,560);shadow(g,680,690,540,120,.62);const A=[230,350],a=[430,110],b=[420,-150],d=[0,300],at=(u,v,w=0)=>[A[0]+a[0]*u+b[0]*v,A[1]+a[1]*u+b[1]*v+300*w];
  // Three faces of a box, each a slanted sheet.
  const face=(o,a,b,w,h,light)=>{const det=a[0]*b[1]-a[1]*b[0],xs=[o[0],o[0]+a[0],o[0]+b[0],o[0]+a[0]+b[0]],ys=[o[1],o[1]+a[1],o[1]+b[1],o[1]+a[1]+b[1]],x0=Math.floor(Math.min(...xs))-1,y0=Math.floor(Math.min(...ys))-1;
   wrap(g,t,s,[x0,y0,Math.ceil(Math.max(...xs))-x0+2,Math.ceil(Math.max(...ys))-y0+2],(x,y)=>{const dx=x-o[0],dy=y-o[1],u=(dx*b[1]-dy*b[0])/det,v=(dy*a[0]-dx*a[1])/det,m=Math.min(u*w,(1-u)*w,v*h,(1-v)*h);return m<-.6?null:[u*w,v*h,light+(m<5?.1:0)-v*.07,clamp(m+.6)]})};
  face(A,a,b,444,446,1.08);face(A,a,d,444,300,.95);face(at(1,0),b,d,446,300,.74);
  const m=.07,band=(k,...pts)=>blob(g,k,()=>pts.forEach(p=>g.lineTo(...at(...p))));
  band('#dd4a34',[.5-m,0],[.5+m,0],[.5+m,1],[.5-m,1]);band('#dd4a34',[0,.5-m],[0,.5+m],[1,.5+m],[1,.5-m]);band('#c8321f',[.5-m,0],[.5+m,0],[.5+m,0,1],[.5-m,0,1]);band('#992313',[1,.5-m],[1,.5+m],[1,.5+m,1],[1,.5-m,1]);
  const [kx,ky]=at(.5,.5);for(const [q,k]of [[-1,'#e65a43'],[1,'#c8321f']]){g.save();g.translate(kx,ky);g.scale(q,1);blob(g,k,()=>{g.moveTo(0,0);g.bezierCurveTo(50,-130,210,-120,190,-40);g.bezierCurveTo(180,10,60,10,0,0)});blob(g,'#8f1f10',()=>{g.moveTo(30,-12);g.bezierCurveTo(80,-78,160,-78,158,-42);g.bezierCurveTo(150,-12,80,-8,30,-12)});g.restore()}
  blob(g,'#ee6b54',()=>g.roundRect(kx-24,ky-30,48,40,12));
 }},
 book:{name:'Notebook',size:210,draw(g,t,s,c){
  ground(g,c,0);const turn=.1,C=Math.cos(turn),S=Math.sin(turn),tilt=draw=>{g.save();g.translate(600,450);g.rotate(-turn);draw();g.restore()};
  tilt(()=>{g.shadowColor='#0007';g.shadowBlur=50;g.shadowOffsetX=20;g.shadowOffsetY=28;blob(g,'#e9e4d8',()=>g.roundRect(-240,-334,502,686,14))});
  wrap(g,t,s,[260,50,690,800],(x,y)=>{const u=(x-600)*C-(y-450)*S,v=(x-600)*S+(y-450)*C,dx=Math.abs(u)-234,dy=Math.abs(v)-329,m=Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(Math.max(dx,dy),0)-16;if(m>1)return;const spine=u+250;return [u,v,1.03-(u+v)/3400-(spine>34&&spine<42?.24:0)+(spine<34?-.05+Math.sin(spine/34*3.1)*.12:0)-smooth(-5,0,m)*.14,1-smooth(-1,1,m)]});
  tilt(()=>{g.fillStyle='#14252b';g.fillRect(186,-346,20,692);g.fillStyle='#ffffff22';g.fillRect(189,-346,4,692);blob(g,'#fbf7ee',()=>g.roundRect(-110,-170,210,120,6));g.fillStyle='#14252b';for(const y of [-128,-100,-76])g.fillRect(-84,y,y===-128?158:110,3)});
 }}
};
function render(kind,size=100,backdrop='#cfd8d3'){
 const c=canvas(W,H),g=c.getContext('2d',{willReadFrequently:true}),item=things[kind],span=item.size*size/100*n('tw')/Math.max(n('tw'),n('th'))*1.35,t=still(Math.min(2,Math.max(.02,span/n('tw')))),flat=canvas(t.width,t.height),f=flat.getContext('2d');
 f.fillStyle=$('transparent').checked?'#ffffff':$('bg').value;f.fillRect(0,0,t.width,t.height);f.drawImage(t,0,0);item.draw(g,f.getImageData(0,0,t.width,t.height),span,backdrop);return c;
}
function open(kind='cushion'){
 if(!assets.some(a=>a.enabled))return toast('Add some artwork first.');$('animate').checked=false;
 const dlg=document.createElement('dialog');dlg.className='repeat-things-dialog';dlg.innerHTML='<button class="close-dialog" aria-label="Close">×</button><h2>See it on things</h2><canvas id="thingView" width="1200" height="900"></canvas><div class="things-row"><div class="seg" id="thingKinds" role="group" aria-label="Thing"></div><label>Pattern size<input id="thingSize" type="range" min="25" max="300" value="100"></label><label>Backdrop<input id="thingBack" type="color" value="#cfd8d3"></label><button id="thingSave" class="primary">Save picture</button></div>';
 document.body.append(dlg);const q=id=>dlg.querySelector('#'+id);let wait=0;const now=()=>render(kind,+q('thingSize').value,q('thingBack').value);
 const paint=()=>{cancelAnimationFrame(wait);wait=requestAnimationFrame(()=>{q('thingView').getContext('2d').drawImage(now(),0,0);q('thingView').setAttribute('aria-label',things[kind].name+' in this pattern')})};
 for(const [id,item]of Object.entries(things)){const b=document.createElement('button');b.textContent=item.name;b.setAttribute('aria-pressed',id===kind);b.onclick=()=>{kind=id;for(const x of q('thingKinds').children)x.setAttribute('aria-pressed',x===b);paint()};q('thingKinds').append(b)}
 q('thingSize').oninput=q('thingBack').oninput=paint;dlg.querySelector('.close-dialog').onclick=()=>dlg.close();dlg.onclose=()=>{cancelAnimationFrame(wait);dlg.remove()};
 q('thingSave').onclick=()=>now().toBlob(b=>{dlg.close();download(b,'jago-repeat-'+kind+'.png')},'image/png');
 paint();dlg.showModal();
}
// Small versions sit in Check, wearing the current pattern.
const picks=Object.entries(things).map(([id,item])=>{const b=JagoLook.pick(item.name,null,128,96);b.dataset.thing=id;b.onclick=()=>open(id);return b});$('thingPicks').append(...picks);
let shown='',timer=0,round=0;
// One picture at a time, with a pause between them, so the studio keeps answering while they are drawn.
function later(){clearTimeout(timer);timer=setTimeout(async()=>{
 const can=()=>$('thingPicks').offsetParent!==null&&!exportBusy&&assets.some(a=>a.enabled);if(!can())return;
 const key=liveSignature();if(key===shown)return;const mine=++round;shown='';
 for(const b of picks){if(mine!==round||!can()||liveSignature()!==key)return;const c=b.querySelector('canvas'),g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.imageSmoothingQuality='high';g.drawImage(render(b.dataset.thing),0,0,c.width,c.height);await new Promise(r=>setTimeout(r,20))}
 if(mine===round)shown=key;
},250)}
const updateBefore=update;update=function(){updateBefore();later()};
new MutationObserver(later).observe(document.body,{attributes:true,attributeFilter:['data-task']});
window.JagoRepeatThings={open,render,things:Object.keys(things)};
})();
