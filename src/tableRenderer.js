import * as THREE from 'three';
import { suitInk, suitPaths } from './suitDesign.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const symbols = { spades:'♠', hearts:'♥', clubs:'♣', diamonds:'♦' };
const palette = { paper:'#fff9e7', ink:'#202020', red:'#982b25', gold:'#dbab50' };
function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function texture(draw,w=384,h=544){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
function cardTexture(rank,suit,points,showPoints,back=false){
  return texture((c,w,h)=>{
    const ink=suitInk[suit]||palette.ink, symbol=symbols[suit]||'♠';
    const mark=(x,y,size)=>{c.save();c.fillStyle=ink;if(suitPaths[suit]){c.translate(x-size/2,y-size/2);c.scale(size/100,size/100);c.fill(new Path2D(suitPaths[suit]));}else{c.textAlign='center';c.textBaseline='middle';c.font=`${size}px Georgia`;c.fillText(symbol,x,y);}c.restore();};
    c.fillStyle=back?'#337f70':palette.paper;c.fillRect(0,0,w,h);
    c.strokeStyle='#263f46';c.lineWidth=9;rounded(c,6,6,w-12,h-12,25);c.stroke();
    if(back){
      c.strokeStyle='#f5cd7d';c.lineWidth=12;rounded(c,22,22,w-44,h-44,22);c.stroke();
      c.save();rounded(c,39,39,w-78,h-78,10);c.clip();c.fillStyle='#418f79';
      for(let y=0;y<h;y+=50)for(let x=0;x<w;x+=50){c.beginPath();c.moveTo(x,y-10);c.lineTo(x+10,y);c.lineTo(x,y+10);c.lineTo(x-10,y);c.fill();}c.restore();
      c.fillStyle='#ffe2a0';c.strokeStyle='#263f46';c.lineWidth=6;
      c.beginPath();c.moveTo(w/2,117);c.quadraticCurveTo(310,146,295,272);c.quadraticCurveTo(280,354,w/2,397);c.quadraticCurveTo(104,354,89,272);c.quadraticCurveTo(74,146,w/2,117);c.fill();c.stroke();
      c.fillStyle='#263f46';c.textAlign='center';c.font='74px Georgia';c.fillText('♠',w/2,227);
      c.font='900 53px Arial';c.fillText('P + S',w/2,295);c.font='bold 16px Arial';c.fillText('ONE MORE HAND',w/2,333);
      for(const y of [75,465]){c.fillStyle='#ffe2a0';c.beginPath();c.moveTo(w/2,y-14);c.lineTo(w/2+10,y);c.lineTo(w/2,y+14);c.lineTo(w/2-10,y);c.fill();}return;
    }
    c.strokeStyle='#e5d4a6';c.lineWidth=3;rounded(c,17,17,w-34,h-34,17);c.stroke();
    c.save();c.translate(w/2,h*.45);c.scale(.58,.58);c.translate(-w/2,-h*.47);
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
    const count=Number(rank);
    if(Number.isFinite(count)){
      const positions={2:[[.5,.27],[.5,.73]],3:[[.5,.25],[.5,.5],[.5,.75]],4:[[.3,.27],[.7,.27],[.3,.73],[.7,.73]],5:[[.3,.27],[.7,.27],[.5,.5],[.3,.73],[.7,.73]],6:[[.3,.26],[.7,.26],[.3,.5],[.7,.5],[.3,.74],[.7,.74]],7:[[.3,.25],[.7,.25],[.5,.38],[.3,.51],[.7,.51],[.3,.75],[.7,.75]]}[count]||[];
      c.font='69px Georgia';for(const [x,y]of positions){c.save();c.translate(w*x,h*y);if(y>.5)c.rotate(Math.PI);c.fillText(symbol,0,0);c.restore();}
    }else if(rank==='A'){
      c.strokeStyle=palette.gold;c.lineWidth=7;c.beginPath();c.ellipse(w/2,h*.47,102,130,0,0,Math.PI*2);c.stroke();
      c.font='172px Georgia';c.fillText(symbol,w/2,h*.47);c.font='15px sans-serif';c.fillStyle=palette.gold;c.fillText(suit==='spades'?'THE ACE. THE LEGEND.':'',w/2,h*.76);
    }else{
      // Bespoke mirrored, geometric court artwork; not a stock chess glyph.
      for(const flip of [false,true]){c.save();if(flip){c.translate(w,h);c.rotate(Math.PI);}c.translate(w/2,h/2);c.strokeStyle=palette.gold;c.lineWidth=6;
        c.fillStyle=ink;c.beginPath();c.moveTo(-82,-8);c.lineTo(-68,-99);c.lineTo(-37,-76);c.lineTo(0,-129);c.lineTo(37,-76);c.lineTo(68,-99);c.lineTo(82,-8);c.closePath();c.fill();c.stroke();
        c.fillStyle=palette.gold;for(const x of [-52,0,52]){c.beginPath();c.arc(x,-40,7,0,Math.PI*2);c.fill();}
        c.strokeStyle=ink;c.beginPath();c.moveTo(-88,0);c.lineTo(88,0);c.stroke();c.restore();}
      c.fillStyle=palette.paper;c.beginPath();c.arc(w/2,h/2,38,0,Math.PI*2);c.fill();c.fillStyle=ink;c.font='47px Georgia';c.fillText(symbol,w/2,h/2);
      c.font='13px sans-serif';c.fillStyle=palette.gold;c.fillText(rank==='K'?'IL RE':rank==='Q'?'LA REGINA':'IL CAVALIERE',w/2,h*.79);
    }
    c.restore();
    const corner=(withSuit=true)=>{c.fillStyle=ink;c.textAlign='center';c.textBaseline='alphabetic';c.font='bold 98px Arial, sans-serif';c.fillText(rank,62,103);if(withSuit)mark(62,145,76);};
    corner();c.save();c.translate(w,h);c.rotate(Math.PI);corner(false);c.restore();
    // A clear suit silhouette, without extra text on the card.
    mark(w-92,83,104);
    c.textAlign='center';
    if(showPoints){c.textBaseline='alphabetic';c.fillStyle='#f4dda4';rounded(c,w/2-87,h-78,174,57,16);c.fill();c.fillStyle=ink;c.font='bold 44px sans-serif';c.fillText(`${points} PT`,w/2,h-35);}
  });
}
function feltTexture(golden){return texture((c,w,h)=>{
  c.fillStyle=golden?'#7b996a':'#478d7a';c.fillRect(0,0,w,h);
  // Flat, gently patterned painted surface; no photographic felt grain.
  c.strokeStyle=golden?'#9bb182':'#61a08a';c.lineWidth=2;
  for(let y=24;y<h;y+=64)for(let x=24;x<w;x+=64){c.beginPath();c.moveTo(x-4,y);c.lineTo(x+4,y);c.moveTo(x,y-4);c.lineTo(x,y+4);c.stroke();}
},256,256);}

export function createTableScene(host){
  if(!host)return()=>{};
  const root=host.parentElement, app=root.closest('.app');
  let renderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{return()=>{};}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=1;
  host.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,2000);camera.position.z=1000;
  const ambient=new THREE.HemisphereLight('#fff7e2','#416e72',2.1);scene.add(ambient);
  const light=new THREE.DirectionalLight('#fff2ce',2.3);light.position.set(-250,400,650);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.near=1;light.shadow.camera.far=1600;light.shadow.bias=-.00015;light.shadow.normalBias=.5;light.shadow.radius=3;scene.add(light);
  const rim=new THREE.DirectionalLight('#c2dfd8',.7);rim.position.set(350,-180,350);scene.add(rim);
  const objects=new Map(),textures=new Map(),resources=new Set(),decor=new THREE.Group(),props=new THREE.Group();scene.add(decor,props);
  const geometry=new RoundedBoxGeometry(1,1,.035,3,.017);resources.add(geometry);
  const ramp=new THREE.DataTexture(new Uint8Array([110,165,220,255]),4,1,THREE.RedFormat);ramp.minFilter=THREE.NearestFilter;ramp.magFilter=THREE.NearestFilter;ramp.needsUpdate=true;resources.add(ramp);
  const edge=new THREE.MeshToonMaterial({color:'#d2bd8e',gradientMap:ramp});resources.add(edge);
  let cup,chip,coffeeCount='',chipCount='';
  let width=0,height=0,raf=0,dead=false,contextLost=false,dirty=true,hover=null,last=0,until=0,golden,ready=false,first=true;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const getTexture=(rank,suit,points,show,back)=>{const key=[rank,suit,points,show,back].join(':');if(!textures.has(key))textures.set(key,cardTexture(rank,suit,points,show,back));return textures.get(key);};
  function disposeDecor(){for(const child of [...decor.children]){child.geometry.dispose();if(child.material.map)child.material.map.dispose();child.material.dispose();decor.remove(child);}}
  function surface(w,h,z,color,radius,depth=5,map){
    const r=radius,x=-w/2,y=-h/2,sh=new THREE.Shape();sh.moveTo(x+r,y);sh.lineTo(x+w-r,y);sh.quadraticCurveTo(x+w,y,x+w,y+r);sh.lineTo(x+w,y+h-r);sh.quadraticCurveTo(x+w,y+h,x+w-r,y+h);sh.lineTo(x+r,y+h);sh.quadraticCurveTo(x,y+h,x,y+h-r);sh.lineTo(x,y+r);sh.quadraticCurveTo(x,y,x+r,y);
    const geo=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:10});
    const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++){uv.setXY(i,uv.getX(i)/w+.5,uv.getY(i)/h+.5);}
    const mat=new THREE.MeshToonMaterial({color,map,gradientMap:ramp});const mesh=new THREE.Mesh(geo,mat);mesh.position.z=z-depth/2;mesh.receiveShadow=true;decor.add(mesh);return mesh;
  }
  function meshProp(geo,color,parent,metalness=0){const mat=new THREE.MeshToonMaterial({color,gradientMap:ramp});resources.add(geo);resources.add(mat);const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function makeProps(){
    cup=new THREE.Group();props.add(cup);
    const saucer=meshProp(new THREE.CylinderGeometry(26,25,3,40),'#e6bc78',cup);saucer.rotation.x=Math.PI/2;saucer.position.z=6;
    const bowl=meshProp(new THREE.CylinderGeometry(17,12,18,40),'#fff3d1',cup);bowl.rotation.x=Math.PI/2;bowl.position.z=16;
    const coffee=meshProp(new THREE.CylinderGeometry(14,14,.8,40),'#3c2216',cup);coffee.rotation.x=Math.PI/2;coffee.position.z=25.5;
    const crema=meshProp(new THREE.TorusGeometry(11.5,1.8,8,40),'#b7864e',cup);crema.position.z=26;
    const handle=meshProp(new THREE.TorusGeometry(7,2.6,8,24),'#fff3d1',cup);handle.position.set(19,0,18);
    chip=new THREE.Group();props.add(chip);
    for(let i=0;i<3;i++){const coin=meshProp(new THREE.CylinderGeometry(15,15,3,40),'#efbd50',chip,.65);coin.rotation.x=Math.PI/2;coin.position.set(i*1.4,0,5+i*3);}
    const stamp=texture((c,w,h)=>{c.fillStyle='#f4c565';c.fillRect(0,0,w,h);c.strokeStyle='#fff2b5';c.lineWidth=4;c.beginPath();c.arc(w/2,h/2,w*.42,0,Math.PI*2);c.stroke();c.fillStyle='#735125';c.font='bold 110px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText('PS',w/2,h/2);},256,256);textures.set('chip',stamp);
    const cap=meshProp(new THREE.CircleGeometry(14,40),'#ffffff',chip,.15);cap.material.map=stamp;cap.position.set(2.8,0,13);
  }
  makeProps();
  function buildDecor(){
    disposeDecor();
    surface(width-2,height-2,-14,'#284d48',Math.min(30,width*.06),22);
    surface(width-8,height-8,-5,'#e8b878',Math.min(27,width*.05),9);
    surface(width-21,height-21,-1,'#2c5a4e',Math.min(22,width*.05),3);
    const ft=feltTexture(golden);ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(width/256,height/256);
    surface(width-27,height-27,0,'#ffffff',Math.min(19,width*.05),4,ft);
    // Painted crest and corner stars keep the card area open and calm.
    const emboss=texture((c,w,h)=>{
      c.strokeStyle='#d5ebbb40';c.lineWidth=2;c.setLineDash([7,8]);rounded(c,27,27,w-54,h-54,18);c.stroke();c.setLineDash([]);
      c.save();c.translate(w/2+22,h*.48);c.strokeStyle='#e1edc625';c.lineWidth=3;
      c.beginPath();c.moveTo(0,-43);c.quadraticCurveTo(75,-43,62,12);c.quadraticCurveTo(45,57,0,69);c.quadraticCurveTo(-45,57,-62,12);c.quadraticCurveTo(-75,-43,0,-43);c.stroke();
      c.textAlign='center';c.fillStyle='#f9e4ad28';c.font='900 37px Arial';c.fillText('P + S',0,19);c.restore();
      for(const [x,y]of [[42,42],[w-42,42],[42,h-42],[w-42,h-42]]){c.fillStyle='#efc676';c.beginPath();c.moveTo(x,y-5);c.lineTo(x+5,y);c.lineTo(x,y+5);c.lineTo(x-5,y);c.fill();}
    },Math.max(384,Math.round(width)),Math.max(384,Math.round(height)));
    const geo=new THREE.PlaneGeometry(width-24,height-24),mat=new THREE.MeshBasicMaterial({map:emboss,transparent:true,depthWrite:false});const mesh=new THREE.Mesh(geo,mat);mesh.position.z=3;decor.add(mesh);
  }
  function resize(){
    const r=root.getBoundingClientRect();if(!r.width||!r.height)return;
    const g=app.classList.contains('ambience-golden');
    if(r.width!==width||r.height!==height||g!==golden){width=r.width;height=r.height;golden=g;renderer.setSize(width,height,false);camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();light.shadow.camera.left=-width;light.shadow.camera.right=width;light.shadow.camera.top=height;light.shadow.camera.bottom=-height;light.shadow.camera.updateProjectionMatrix();buildDecor();dirty=true;}
  }
  function coordinates(el){const r=el.getBoundingClientRect(),b=root.getBoundingClientRect();return{x:r.left+r.width/2-b.left-width/2,y:height/2-(r.top+r.height/2-b.top),w:el.offsetWidth,h:el.offsetHeight};}
  function sync(){
    resize();
    const cupEl=root.querySelector('.table-coffee'),chipEl=root.querySelector('.table-chip');
    for(const [group,el]of [[cup,cupEl],[chip,chipEl]]){if(el){const p=coordinates(el);group.position.set(p.x,p.y,0);const scale=width<500?.66:.92;group.scale.setScalar(scale);group.visible=el.getBoundingClientRect().width>0;}}
    if(root.dataset.coffee!==coffeeCount){if(coffeeCount!=='')cup.rotation.z=.3;coffeeCount=root.dataset.coffee;}
    if(root.dataset.chips!==chipCount){if(chipCount!=='')chip.rotation.z+=Math.PI;chipCount=root.dataset.chips;}
    const present=new Set();const stockEl=root.querySelector('.stock-stack .card');const stock=stockEl?coordinates(stockEl):{x:-width*.3,y:0};
    for(const el of root.querySelectorAll('.card[data-card]')){
      const inHand=!!el.closest('.your-hand'),opponent=!!el.closest('.opponent-hand'),played=!!el.closest('.played'),trump=!!el.closest('.trump-card');
      let key=el.dataset.card;if(opponent)key=`opponent-${[...el.parentElement.children].indexOf(el)}`;else if(trump)key='trump';else if(el.closest('.stock-stack'))key='stock';
      const pos=coordinates(el);if(!pos.w||!pos.h)continue;present.add(key);
      let item=objects.get(key);const textureKey=[el.dataset.rank,el.dataset.suit,el.dataset.points,el.dataset.showPoints,el.dataset.back].join(':');
      if(!item){
        const face=new THREE.MeshBasicMaterial({color:'#ffffff'});resources.add(face);
        const back=new THREE.MeshBasicMaterial({map:getTexture('','','',false,true)});resources.add(back);
        const mesh=new THREE.Mesh(geometry,[edge,edge,edge,edge,face,back]);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
        const origin=played&&!inHand?{x:0,y:height*.32}:stock;
        mesh.position.set(first?pos.x:origin.x,first?pos.y:origin.y,65);mesh.scale.set(pos.w,pos.h,pos.w);
        item={mesh,face,key,kind:inHand?'hand':played?'played':opponent?'opponent':'stock',rx:0,ry:0,rz:0,leaving:false};objects.set(key,item);
      }
      if(item.textureKey!==textureKey){item.face.map=getTexture(el.dataset.rank,el.dataset.suit,el.dataset.points,el.dataset.showPoints==='true',el.dataset.back==='true');item.face.needsUpdate=true;item.textureKey=textureKey;}
      item.leaving=false;item.el=el;item.kind=inHand?'hand':played?'played':opponent?'opponent':'stock';
      const index=inHand?[...el.closest('.your-hand').children].indexOf(el.parentElement):opponent?Number(key.split('-')[1]):0;
      const total=inHand?root.querySelectorAll('.your-hand .card').length:opponent?root.querySelectorAll('.opponent-hand .card').length:1;
      const selected=hover===el&&!el.disabled;
      item.target={x:pos.x,y:pos.y+(selected?13:0),z:inHand?(selected?48:25):played?19:opponent?18:trump?(width<500?21:9):16,w:pos.w,h:pos.h,rx:inHand?(selected?.03:.10):opponent?-.08:0,ry:selected?(index-(total-1)/2)*-.06:0,rz:inHand||opponent?-(index-(total-1)/2)*.065:trump?-.16:played?(el.closest('.from-top')?.1:-.08):0};
      if(trump&&el.closest('.drawn'))item.target.z=5;
    }
    for(const [key,item]of objects)if(!present.has(key)&&!item.leaving){item.leaving=true;item.departAt=performance.now();const bottom=root.dataset.collect!=='top';item.target={...item.target,x:width*(bottom?.38:-.38),y:height*(bottom?-.38:.38),z:8,rx:0,ry:0,rz:bottom?-.25:.25,w:item.kind==='played'?35:5,h:item.kind==='played'?48:7};}
    first=false;dirty=false;
  }
  function tick(now){
    raf=0;if(dead||contextLost||document.hidden)return;const dt=Math.min((now-last)/1000||.016,.05);last=now;
    if(dirty)sync();let moving=false;const blend=motion.matches?1:1-Math.exp(-dt*15);
    for(const [key,item]of objects){const t=item.target;if(!t)continue;const m=item.mesh;
      for(const [obj,prop,value]of [[m.position,'x',t.x],[m.position,'y',t.y],[m.position,'z',t.z],[m.scale,'x',t.w],[m.scale,'y',t.h],[m.scale,'z',t.w],[m.rotation,'x',t.rx],[m.rotation,'y',t.ry],[m.rotation,'z',t.rz]]){const delta=value-obj[prop];if(Math.abs(delta)>.025)moving=true;obj[prop]+=delta*blend;}
      if(item.leaving&&(motion.matches||now-item.departAt>450)){scene.remove(m);item.face.dispose();resources.delete(item.face);m.material[5].dispose();resources.delete(m.material[5]);objects.delete(key);}
    }
    for(const group of [cup,chip]){if(Math.abs(group.rotation.z)>.002){group.rotation.z*=1-blend;moving=true;}}
    renderer.render(scene,camera);
    if(!ready){ready=true;root.classList.add('scene-ready');host.dataset.renderer='three';dirty=true;}
    if(dirty||moving||now<until){raf=requestAnimationFrame(tick);}
  }
  function wake(){if(dead||contextLost)return;dirty=true;until=performance.now()+420;if(!raf&&!document.hidden)raf=requestAnimationFrame(tick);}
  const observer=new MutationObserver(wake);observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['data-card','data-show-points','data-collect','data-coffee','data-chips','disabled']});
  const themeObserver=new MutationObserver(wake);themeObserver.observe(app,{attributes:true,attributeFilter:['class']});
  const ro=new ResizeObserver(wake);ro.observe(root);
  const onOver=e=>{const el=e.target.closest('.your-hand .card');if(hover!==el){hover=el;wake();}};
  const onOut=e=>{if(!e.relatedTarget||!hover?.contains(e.relatedTarget)){hover=null;wake();}};
  root.addEventListener('pointerover',onOver);root.addEventListener('pointerout',onOut);root.addEventListener('focusin',onOver);root.addEventListener('focusout',onOut);
  const visibility=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else wake();};document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',wake);
  const lost=e=>{e.preventDefault();contextLost=true;root.classList.remove('scene-ready');host.dataset.renderer='fallback';cancelAnimationFrame(raf);raf=0;};
  const restored=()=>{contextLost=false;ready=false;wake();};renderer.domElement.addEventListener('webglcontextlost',lost);renderer.domElement.addEventListener('webglcontextrestored',restored);
  wake();
  return()=>{dead=true;cancelAnimationFrame(raf);observer.disconnect();themeObserver.disconnect();ro.disconnect();document.removeEventListener('visibilitychange',visibility);motion.removeEventListener('change',wake);root.removeEventListener('pointerover',onOver);root.removeEventListener('pointerout',onOut);root.removeEventListener('focusin',onOver);root.removeEventListener('focusout',onOut);renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.domElement.removeEventListener('webglcontextrestored',restored);root.classList.remove('scene-ready');disposeDecor();for(const r of resources)r.dispose();for(const t of textures.values())t.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
}
