import * as THREE from 'three';
import { suitInk, suitPaths } from './suitDesign.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const symbols = { spades:'♠', hearts:'♥', clubs:'♣', diamonds:'♦' };
const palette = { paper:'#fff9e9', ink:'#102b26', red:'#982b25', gold:'#b59a62' };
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
    c.fillStyle=back?'#173e38':palette.paper;c.fillRect(0,0,w,h);
    // A restrained linen grain, with deterministic placement (no flickering noise).
    for(let y=0;y<h;y+=4){c.fillStyle=y%8?'#ffffff05':'#806b3806';c.fillRect(0,y,w,1);}
    if(back){
      c.strokeStyle='#bea16e';c.lineWidth=2;rounded(c,18,18,w-36,h-36,13);c.stroke();
      c.save();rounded(c,29,29,w-58,h-58,8);c.clip();c.strokeStyle='#b7a47c28';c.lineWidth=1;
      for(let x=-h;x<w+h;x+=22){c.beginPath();c.moveTo(x,0);c.lineTo(x+h,h);c.stroke();c.beginPath();c.moveTo(x,h);c.lineTo(x+h,0);c.stroke();}c.restore();
      c.fillStyle='#173e38';c.beginPath();c.ellipse(w/2,h/2,117,156,0,0,Math.PI*2);c.fill();c.strokeStyle='#bea16e';c.stroke();
      c.textAlign='center';c.fillStyle='#d5bc87';c.font='68px Georgia';c.fillText('♠',w/2,225);c.font='bold 48px Georgia';c.fillText('P · S',w/2,294);c.font='18px sans-serif';c.fillText('IL NOSTRO CIRCOLO',w/2,338);c.font='13px sans-serif';c.fillText('LA DOLCE PARTITA',w/2,365);return;
    }
    c.strokeStyle='#b89c5c55';c.lineWidth=1.5;rounded(c,10,10,w-20,h-20,13);c.stroke();
    c.save();c.translate(w/2,h*.45);c.scale(.58,.58);c.translate(-w/2,-h*.47);
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
    const count=Number(rank);
    if(Number.isFinite(count)){
      const positions={2:[[.5,.27],[.5,.73]],3:[[.5,.25],[.5,.5],[.5,.75]],4:[[.3,.27],[.7,.27],[.3,.73],[.7,.73]],5:[[.3,.27],[.7,.27],[.5,.5],[.3,.73],[.7,.73]],6:[[.3,.26],[.7,.26],[.3,.5],[.7,.5],[.3,.74],[.7,.74]],7:[[.3,.25],[.7,.25],[.5,.38],[.3,.51],[.7,.51],[.3,.75],[.7,.75]]}[count]||[];
      c.font='69px Georgia';for(const [x,y]of positions){c.save();c.translate(w*x,h*y);if(y>.5)c.rotate(Math.PI);c.fillText(symbol,0,0);c.restore();}
    }else if(rank==='A'){
      c.strokeStyle=palette.gold;c.lineWidth=2;c.beginPath();c.ellipse(w/2,h*.47,102,130,0,0,Math.PI*2);c.stroke();
      c.font='172px Georgia';c.fillText(symbol,w/2,h*.47);c.font='15px sans-serif';c.fillStyle=palette.gold;c.fillText(suit==='spades'?'THE ACE. THE LEGEND.':'IL NOSTRO CIRCOLO',w/2,h*.76);
    }else{
      // Bespoke mirrored, geometric court artwork; not a stock chess glyph.
      for(const flip of [false,true]){c.save();if(flip){c.translate(w,h);c.rotate(Math.PI);}c.translate(w/2,h/2);c.strokeStyle=palette.gold;c.lineWidth=3;
        c.fillStyle=ink;c.beginPath();c.moveTo(-82,-8);c.lineTo(-68,-99);c.lineTo(-37,-76);c.lineTo(0,-129);c.lineTo(37,-76);c.lineTo(68,-99);c.lineTo(82,-8);c.closePath();c.fill();c.stroke();
        c.fillStyle=palette.gold;for(const x of [-52,0,52]){c.beginPath();c.arc(x,-40,7,0,Math.PI*2);c.fill();}
        c.strokeStyle=ink;c.beginPath();c.moveTo(-88,0);c.lineTo(88,0);c.stroke();c.restore();}
      c.fillStyle=palette.paper;c.beginPath();c.arc(w/2,h/2,38,0,Math.PI*2);c.fill();c.fillStyle=ink;c.font='47px Georgia';c.fillText(symbol,w/2,h/2);
      c.font='13px sans-serif';c.fillStyle=palette.gold;c.fillText(rank==='K'?'IL RE':rank==='Q'?'LA REGINA':'IL CAVALIERE',w/2,h*.79);
    }
    c.restore();
    const corner=(withSuit=true)=>{c.fillStyle=ink;c.textAlign='center';c.textBaseline='alphabetic';c.font='bold 98px Arial, sans-serif';c.fillText(rank,62,103);if(withSuit)mark(62,145,76);};
    corner();c.save();c.translate(w,h);c.rotate(Math.PI);corner(false);c.restore();
    // Large silhouette and a plain-language label remain visible with points off.
    mark(w-92,83,104);
    c.fillStyle=ink;rounded(c,25,378,w-50,61,9);c.fill();
    c.fillStyle='#ffffff';c.textAlign='center';c.textBaseline='middle';c.font='bold 44px Arial, sans-serif';c.fillText(suit.toUpperCase(),w/2,410);
    c.textAlign='center';
    if(showPoints){c.textBaseline='alphabetic';c.fillStyle='#e4d8b8';rounded(c,w/2-87,h-78,174,57,16);c.fill();c.fillStyle=ink;c.font='bold 44px sans-serif';c.fillText(`${points} PT`,w/2,h-35);}
  });
}
function feltTexture(golden){return texture((c,w,h)=>{
  c.fillStyle=golden?'#4a5b42':'#1b463d';c.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){const n=(Math.sin(x*127.1+y*311.7)*43758.5453)%1+.5;c.fillStyle=`rgba(${n>.5?'225,232,197':'0,20,15'},${.015+Math.abs(n)*.035})`;c.fillRect(x,y,2,1);}
},256,256);}

export function createTableScene(host){
  if(!host)return()=>{};
  const root=host.parentElement, app=root.closest('.app');
  let renderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{return()=>{};}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
  host.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,2000);camera.position.z=1000;
  const ambient=new THREE.HemisphereLight('#fff4d9','#24423a',2.1);scene.add(ambient);
  const light=new THREE.DirectionalLight('#ffe2af',3.2);light.position.set(-250,400,650);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.near=1;light.shadow.camera.far=1600;light.shadow.bias=-.00015;light.shadow.normalBias=.5;light.shadow.radius=3;scene.add(light);
  const rim=new THREE.DirectionalLight('#c2dfd8',.7);rim.position.set(350,-180,350);scene.add(rim);
  const objects=new Map(),textures=new Map(),resources=new Set(),decor=new THREE.Group(),props=new THREE.Group();scene.add(decor,props);
  const geometry=new RoundedBoxGeometry(1,1,.035,3,.017);resources.add(geometry);
  const edge=new THREE.MeshStandardMaterial({color:'#d6c7a4',roughness:.75});resources.add(edge);
  let cup,chip,coffeeCount='',chipCount='';
  let width=0,height=0,raf=0,dead=false,contextLost=false,dirty=true,hover=null,last=0,until=0,golden,ready=false,first=true;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const getTexture=(rank,suit,points,show,back)=>{const key=[rank,suit,points,show,back].join(':');if(!textures.has(key))textures.set(key,cardTexture(rank,suit,points,show,back));return textures.get(key);};
  function disposeDecor(){for(const child of [...decor.children]){child.geometry.dispose();if(child.material.map)child.material.map.dispose();child.material.dispose();decor.remove(child);}}
  function surface(w,h,z,color,radius,depth=5,map){
    const r=radius,x=-w/2,y=-h/2,sh=new THREE.Shape();sh.moveTo(x+r,y);sh.lineTo(x+w-r,y);sh.quadraticCurveTo(x+w,y,x+w,y+r);sh.lineTo(x+w,y+h-r);sh.quadraticCurveTo(x+w,y+h,x+w-r,y+h);sh.lineTo(x+r,y+h);sh.quadraticCurveTo(x,y+h,x,y+h-r);sh.lineTo(x,y+r);sh.quadraticCurveTo(x,y,x+r,y);
    const geo=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:10});
    const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++){uv.setXY(i,uv.getX(i)/w+.5,uv.getY(i)/h+.5);}
    const mat=new THREE.MeshStandardMaterial({color,roughness:.93,map});const mesh=new THREE.Mesh(geo,mat);mesh.position.z=z-depth/2;mesh.receiveShadow=true;decor.add(mesh);return mesh;
  }
  function meshProp(geo,color,parent,metalness=0){const mat=new THREE.MeshStandardMaterial({color,roughness:metalness?.35:.45,metalness});resources.add(geo);resources.add(mat);const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function makeProps(){
    cup=new THREE.Group();props.add(cup);
    const saucer=meshProp(new THREE.CylinderGeometry(26,25,3,40),'#ded4bc',cup);saucer.rotation.x=Math.PI/2;saucer.position.z=6;
    const bowl=meshProp(new THREE.CylinderGeometry(17,12,18,40),'#f5ecd8',cup);bowl.rotation.x=Math.PI/2;bowl.position.z=16;
    const coffee=meshProp(new THREE.CylinderGeometry(14,14,.8,40),'#3c2216',cup);coffee.rotation.x=Math.PI/2;coffee.position.z=25.5;
    const crema=meshProp(new THREE.TorusGeometry(11.5,1.8,8,40),'#b7864e',cup);crema.position.z=26;
    const handle=meshProp(new THREE.TorusGeometry(7,2.6,8,24),'#f5ecd8',cup);handle.position.set(19,0,18);
    chip=new THREE.Group();props.add(chip);
    for(let i=0;i<3;i++){const coin=meshProp(new THREE.CylinderGeometry(15,15,3,40),'#b29a62',chip,.65);coin.rotation.x=Math.PI/2;coin.position.set(i*1.4,0,5+i*3);}
    const stamp=texture((c,w,h)=>{c.fillStyle='#b99c60';c.fillRect(0,0,w,h);c.strokeStyle='#f5d790';c.lineWidth=4;c.beginPath();c.arc(w/2,h/2,w*.42,0,Math.PI*2);c.stroke();c.fillStyle='#554426';c.font='bold 110px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText('PS',w/2,h/2);},256,256);textures.set('chip',stamp);
    const cap=meshProp(new THREE.CircleGeometry(14,40),'#ffffff',chip,.15);cap.material.map=stamp;cap.position.set(2.8,0,13);
  }
  makeProps();
  function buildDecor(){
    disposeDecor();
    surface(width-2,height-2,-14,'#392b21',Math.min(30,width*.06),22);
    surface(width-14,height-14,-2,'#a68b53',Math.min(25,width*.05),3);
    const ft=feltTexture(golden);ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(width/140,height/140);
    surface(width-20,height-20,0,'#ffffff',Math.min(22,width*.05),4,ft);
    // Embossed central monogram and stitched rail are part of the actual table material.
    const emboss=texture((c,w,h)=>{c.strokeStyle='#d2bb7e50';c.lineWidth=1.3;c.setLineDash([4,6]);rounded(c,25,25,w-50,h-50,22);c.stroke();c.setLineDash([]);c.textAlign='center';c.fillStyle='#d6c29022';c.font='italic 91px Georgia';c.fillText('P / S',w/2,h*.49);c.font='11px sans-serif';c.fillText('LA DOLCE PARTITA',w/2,h*.49+29);},Math.max(384,Math.round(width)),Math.max(384,Math.round(height)));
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
        const face=new THREE.MeshStandardMaterial({roughness:.8,metalness:0});resources.add(face);
        const back=new THREE.MeshStandardMaterial({map:getTexture('','','',false,true),roughness:.8});resources.add(back);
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
      item.target={x:pos.x,y:pos.y+(selected?13:0),z:inHand?(selected?48:25):played?19:opponent?18:trump?9:16,w:pos.w,h:pos.h,rx:inHand?(selected?.03:.10):opponent?-.08:0,ry:selected?(index-(total-1)/2)*-.06:0,rz:inHand||opponent?-(index-(total-1)/2)*.065:trump?-.16:played?(el.closest('.from-top')?.1:-.08):0};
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
