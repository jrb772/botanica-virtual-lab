// Shared procedural botanical teaching models. Three.js r170, pinned.
// r159 retains WebGL 1 support for embedded browsers.
let T;
try {
  T = await import('https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.module.js');
} catch (firstError) {
  T = await import('https://unpkg.com/three@0.159.0/build/three.module.js');
}

const TAU=Math.PI*2;
const palette={pink:0xc96b9e,green:0x76974b,gold:0xd9a63d,cream:0xf4deb0,style:0x91ab5a};
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.72,side:T.DoubleSide,...extra});
const materials={green:mat(palette.green),gold:mat(palette.gold),cream:mat(palette.cream),style:mat(palette.style),wall:mat(0x9cb866),cut:mat(0xc8d89a),locule:mat(0xf1dfb5),pollen:mat(0xd79c2c)};
function mesh(parent,geo,m,id){const o=new T.Mesh(geo,m);o.userData.part=id;parent.add(o);return o;}
function ell(parent,x,y,z,rx,ry,rz,m,id){const o=mesh(parent,new T.SphereGeometry(1,28,20),m,id);o.scale.set(rx,ry,rz);o.position.set(x,y,z);return o;}
function tube(parent,pts,r,m,id){return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),24,r,8,false),m,id);}
function surface(parent,fn,nu,nv,m,id,shade){
  const pos=[],col=[],idx=[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    const u=i/nu,v=j/nv;
    pos.push(...fn(u,v));
    if(shade){const c=shade(u,v);col.push(c.r,c.g,c.b);}
    if(i<nu&&j<nv){const a=i*(nv+1)+j;idx.push(a,a+nv+1,a+1,a+1,a+nv+1,a+nv+2);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(shade)geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  return mesh(parent,geo,m,id);
}
const petalMat=mat(0xffffff,{vertexColors:true});
function tone(color,u,v){
  const c=new T.Color(color);
  // Fine longitudinal veins, pale base and gently darker margin.
  const vein=Math.pow(Math.max(0,Math.cos(v*10*Math.PI)),22);
  return c.lerp(new T.Color(0xf9e6c6),.42*Math.pow(1-u,3)+.09*vein).multiplyScalar(.92+.09*Math.sin(Math.PI*v));
}
function polar(r,a,y){return [r*Math.cos(a),y,r*Math.sin(a)];}
function whorl(parent,{n=5,color='pink',fusion=0,base=0,outer=false,sym=0,offset=0,cut=false,id='corolla',scale=1,tepal=false}={}){
  if(!n||color==='none')return;
  const c=palette[color]||palette.pink;
  const f=Math.min(.94,Math.max(0,fusion));
  const narrow=outer&&color==='green'&&!tepal;
  const len=scale*(outer?(narrow?1.38:1.75):2.15);
  const height=scale*(outer?(narrow?.38:.93):1.02);
  const start=outer?.39:.35;
  const phase=offset;
  // A continuous basal tube, not a disc superimposed on separate petals.
  const rimR=start+len*Math.pow(f,.88);
  const rimY=base+height*Math.sin(f*Math.PI*.72)+f*.32;
  if(f>0){
    surface(parent,(u,v)=>{
      const a=cut?Math.PI+v*Math.PI:phase-Math.PI/n+v*TAU;
      const r=start+(rimR-start)*Math.pow(u,1.35);
      return polar(r,a,base+(rimY-base)*u);
    },24,100,petalMat,id,(u,v)=>tone(c,u*f,v*n%1));
  }
  for(let k=0;k<n;k++){
    const a=phase+TAU*k/n;
    if(cut&&Math.sin(a)>.12)continue;
    let size=1,raise=0,skew=0;
    if(sym===1){size=.80+.30*Math.cos(a);raise=.30*Math.cos(a);}
    if(sym===2){size=[1.28,.77,1.08,.61,1.13][k%5];raise=.23*Math.sin(k*2.7);skew=.28*Math.cos(k*2.3);}
    const profile=(u,v)=>{
      const t=f+(1-f)*u;
      const r=start+len*Math.pow(t,.88)*(1+(size-1)*u);
      const bulge=narrow?Math.sin(Math.PI*u)**.85:Math.sin(Math.PI*u*.89)**.72;
      const wide=(narrow?.43:.86)*scale*bulge;
      const startW=f?rimR*Math.sin(Math.PI/n):.018;
      const w=Math.min(startW*(1-u)+wide*(1-f*.25),r*Math.tan(Math.PI/n)*(.94-.06*u));
      const lateral=(v*2-1)*w;
      const y=base+height*Math.sin(t*Math.PI*.72)+t*.32+raise*u+.26*(v*2-1)**2*Math.sin(Math.PI*u)+.045*Math.cos(v*TAU*3)*u*u+(outer?-.035:0)*Math.sin(Math.PI*t);
      const blend=f?Math.pow(1-u,3):0;
      const x=r*Math.cos(a)-lateral*Math.sin(a)+skew*u;
      const z=r*Math.sin(a)+lateral*Math.cos(a);
      const junction=polar(rimR,a+(v*2-1)*Math.PI/n,rimY);
      const linearBase=polar(rimR,a,rimY);
      const correctionX=junction[0]-(linearBase[0]-(v*2-1)*startW*Math.sin(a));
      const correctionZ=junction[2]-(linearBase[2]+(v*2-1)*startW*Math.cos(a));
      return [x+blend*correctionX,y,z+blend*correctionZ];
    };
    surface(parent,profile,32,20,petalMat,id,(u,v)=>tone(c,f+(1-f)*u,v));
    // Organic midrib with very low relief.
    const vein=Array.from({length:12},(_,i)=>{const p=profile(.04+i*.082,.5);p[1]+=.012;return p;});
    tube(parent,vein,.009*scale,mat(new T.Color(c).lerp(new T.Color(0xf5dfb8),.25)),id);
  }
}
// Isolated whorls: the fusion boundary is shared by the tube and all five lobes.
// No separate overlapping surfaces at the junction.
function isolatedWhorl(parent,color,fusion,id){
  const n=5, steps=24, rows=32, tubeRows=24;
  const f=Math.max(0,Math.min(.9,Number(fusion)||0));
  const green=color==='green', c=palette[color];
  const baseR=.27;
  const tubeR=baseR+(green?.40:.67)*f;
  const tubeH=(green?1.32:1.75)*f;
  const length=(green?1.20:1.62)*(1-.79*f);
  const halfSector=Math.PI/n;
  const pos=[],col=[],idx=[];
  function vertex(r,a,y,u,v){
    pos.push(r*Math.cos(a),y,r*Math.sin(a));
    const shade=tone(c,u,v);col.push(shade.r,shade.g,shade.b);
    return pos.length/3-1;
  }
  function quad(a,b,c,d){idx.push(a,b,d,b,c,d);}
  const rim=[];
  if(f>0){
    // Closed angular rings (no duplicate seam vertices).
    const count=n*steps;
    let last=null;
    for(let i=0;i<=tubeRows;i++){
      const u=i/tubeRows, ring=[];
      const r=baseR+(tubeR-baseR)*Math.pow(u,1.25);
      for(let j=0;j<count;j++){
        const a=-halfSector+j*TAU/count;
        ring.push(vertex(r,a,tubeH*u,f*u,(j%steps)/steps));
      }
      if(last)for(let j=0;j<count;j++){const k=(j+1)%count;quad(last[j],ring[j],ring[k],last[k]);}
      last=ring;
    }
    rim.push(...last);
  }
  for(let k=0;k<n;k++){
    const a=k*TAU/n;
    let last=null;
    if(f>0)last=Array.from({length:steps+1},(_,j)=>rim[(k*steps+j)%(n*steps)]);
    for(let i=f>0?1:0;i<=rows;i++){
      const u=i/rows, row=[];
      // Angular width never exceeds its own sector. In fused models
      // the entire basal edge belongs to the continuous tube.
      const blade=Math.pow(Math.sin(Math.PI*u),green?.9:.55);
      const root=f>0?halfSector:.075;
      const tip=green?.012:.10;
      const maxWidth=halfSector*(green?.66:.91);
      const width=root*(1-u)+tip*u+maxWidth*blade*(f>0?.55:.90);
      const w=Math.min(halfSector*.985,width);
      for(let j=0;j<=steps;j++){
        const v=j/steps,q=2*v-1;
        const r=tubeR+length*Math.pow(u,.82)-(green?.08:.14)*q*q*Math.sin(Math.PI*u);
        // Keep the entire joined edge exactly at the rim; introduce
        // curvature and subtle edge relief only in the free blade.
        const y=tubeH+(green?.48:.73)*Math.sin(Math.PI*u*.68)*(1-f*.62)
          +(green?.10:.17)*q*q*Math.sin(Math.PI*u)
          +.018*Math.cos(q*3*Math.PI)*Math.sin(Math.PI*u);
        row.push(vertex(r,a+q*w,y,f+(1-f)*u,v));
      }
      if(last)for(let j=0;j<steps;j++)quad(last[j],row[j],row[j+1],last[j+1]);
      last=row;
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(parent,geo,petalMat,id);
}

function stamens(parent,n=10,base=0,mode='free',cut=false,id='androceu'){
  if(!n)return;
  if(mode==='mono'||mode==='di'){
    const groups=mode==='mono'?1:2;
    for(let i=0;i<groups;i++){
      const count=groups===1?n:n-1;
      if(i===1)break;
      const sweep=groups===1?TAU:TAU*(n-1)/n;
      surface(parent,(u,v)=>polar(.43+.12*u,v*sweep-.10,base+u*.88),16,count*8,materials.cream,id);
    }
  }
  for(let i=0;i<n;i++){
    const two=n===10&&mode==='free';
    const a=two?TAU*(i%5)/5+(i<5?0:Math.PI/5):TAU*i/n;
    if(cut&&Math.sin(a)>.15)continue;
    const r=two&&i>=5?.57:.84, h=two&&i>=5?1.44:1.64;
    const p0=polar(mode==='free'?.30:.43,a,base);
    const p1=polar(r*.64,a,base+.72);
    const p2=polar(r,a,base+h);
    tube(parent,[p0,p1,p2],.035,materials.cream,id);
    for(const delta of [-.075,.075]){
      const p=polar(r,a,base+h+.13);
      const o=ell(parent,p[0]+delta*Math.sin(a),p[1],p[2]-delta*Math.cos(a),.073,.20,.095,materials.gold,id);o.rotation.y=-a;
    }
  }
}
function ovary(parent,{kind='sync',plac='axial',section='none',base=0,large=false}={}){
  if(kind==='absent')return;
  const r=large?.87:.43,h=large?1.58:1.12;
  const lobes=kind==='mono'?1:3;
  const isLong=section==='long',isCross=section==='cross';
  const y0=base;
  if(kind==='apo'){
    for(let k=0;k<3;k++){
      const a=k*TAU/3, p=polar(r*.90,a,base);
      const group=new T.Group();group.position.set(p[0],0,p[2]);parent.add(group);
      const carpel=new T.Group();group.add(carpel);
      ovary(carpel,{kind:'mono',plac:'marginal',section,base:0,large});
      carpel.scale.set(.55,.65,.55);
      carpel.position.y=base;
    }
    return;
  }
  const shape=(u,a)=>r*Math.pow(Math.sin(Math.PI*u),.65)*(1+(lobes===3?.055*Math.cos(3*a):0));
  const top=isCross?.52:1;
  const a0=isLong?Math.PI:0, sweep=isLong?Math.PI:TAU;
  surface(parent,(u,v)=>{const t=u*top,a=a0+v*sweep;return polar(shape(t,a),a,y0+h*t);},36,84,materials.wall,section==='none'?'ovari':'paret');
  if(section!=='none'){
    // Cut faces retain the wall thickness and expose the locular cavity.
    const inner=.79;
    surface(parent,(u,v)=>{const t=u*top,a=a0+v*sweep;return polar(shape(t,a)*inner,a,y0+h*t);},30,72,materials.locule,'locul');
    if(isCross){
      surface(parent,(u,v)=>{const a=TAU*v;return polar(shape(top,a)*(inner+(1-inner)*u),a,y0+h*top);},3,84,materials.cut,'paret');
    }else{
      for(const a of [0,Math.PI])surface(parent,(u,v)=>polar(shape(u,a)*(inner+(1-inner)*v),a,y0+h*u),36,4,materials.cut,'paret');
    }
    if(plac==='axial'||plac==='central'){
      ell(parent,0,y0+h*top*.50,0,r*.12,h*top*.48,r*.12,materials.style,'placenta');
    }
    if(plac==='axial'){
      for(let k=0;k<3;k++){
        const a=(k+.5)*TAU/3;
        if(isLong&&Math.sin(a)>.01)continue;
        surface(parent,(u,v)=>polar(shape(u*top,a)*inner*v,a,y0+h*u*top),30,5,materials.cut,'locul');
      }
    }
    const count=plac==='marginal'?1:plac==='basal'?1:3;
    for(let k=0;k<count;k++){
      const a=plac==='marginal'?Math.PI:(k*TAU/3);
      if(isLong&&Math.sin(a)>.05)continue;
      const rows=plac==='basal'?[.15]:isCross?[.45]:[.30,.49,.68];
      for(const t of rows){
        const edge=plac==='marginal'||plac==='parietal';
        const rad=plac==='basal'?0:edge?shape(t,a)*.70:r*.28;
        const p=polar(rad,a,y0+h*t);
        if(edge)tube(parent,[polar(shape(t,a)*.81,a,p[1]),p],.024,materials.style,'placenta');
        if(plac==='axial'||plac==='central')tube(parent,[[0,p[1],0],p],.025,materials.style,'placenta');
        ell(parent,...p,r*.14,h*.064,r*.115,materials.cream,'primordis');
      }
    }
  }
  if(!isCross){
    tube(parent,[[0,base+h*.95,0],[.02,base+h+.35,0],[0,base+h+.72,0]],large?.055:.035,materials.style,'estil');
    for(let k=0;k<lobes;k++){const a=k*TAU/lobes,p=polar(large?.13:.075,a,base+h+.72);ell(parent,...p,large?.12:.08,.06,large?.12:.08,materials.style,'estigma');}
  }
}
function flower(parent,c){
  const base=(c.pos||0)*.56, cut=c.section==='long';
  const stem=ell(parent,0,-.55,0,.12,.65,.12,materials.green,'peduncle');
  const recept=ell(parent,0,-.05,0,.55,.13,.55,materials.green,'receptacle');
  if(base>0){
    // Adnate receptacular tissue surrounds the ovary to the insertion level.
    const outerR=u=>.48+.12*u;
    const ovaryR=(y,a)=>.43*Math.pow(Math.max(0,Math.sin(Math.PI*y/1.12)),.65)*(1+.055*Math.cos(3*a));
    surface(parent,(u,v)=>polar(outerR(u),cut?Math.PI+v*Math.PI:v*TAU,base*u),24,84,materials.green,'receptacle');
    if(cut)for(const a of [0,Math.PI])surface(parent,(u,v)=>{
      const y=base*u,r=ovaryR(y,a);
      return polar(r+(outerR(u)-r)*v,a,y);
    },32,6,materials.cut,'receptacle');
    surface(parent,(u,v)=>{
      const a=cut?Math.PI+v*Math.PI:v*TAU,r=ovaryR(base,a);
      return polar(r+(outerR(1)-r)*u,a,base);
    },5,84,materials.cut,'receptacle');
  }
  const a=new T.Group(),b=new T.Group(),s=new T.Group(),g=new T.Group();
  parent.add(a,b,s,g);
  const exp=c.exploded?1:0;
  a.position.y=base-exp*.20;b.position.y=base+exp*.72;s.position.y=base+exp*1.45;g.position.y=exp*2.15;
  const tepal=c.outer&&c.inner&&c.outer===c.inner&&c.outer!=='none';
  whorl(a,{n:c.outer==='none'?0:5,color:c.outer||'green',outer:true,tepal,fusion:c.cf||0,offset:Math.PI/5,sym:c.sym||0,cut,id:'calze'});
  whorl(b,{n:c.inner==='none'?0:5,color:c.inner||'pink',tepal,fusion:c.pf||0,sym:c.sym||0,cut,id:'corolla'});
  stamens(s,c.stam??10,0,c.stamMode||'free',cut);
  ovary(g,{kind:c.plane!==undefined?'mono':c.gyn||'sync',plac:c.plac||'axial',section:cut?'long':'none'});
  if(c.showInsertion)tube(parent,[[-1.42,base,.03],[0,base,.03],[1.42,base,.03]],.012,mat(0xaf323d),'plane');
  for(const [id,obj] of [['calze',a],['corolla',b],['androceu',s],['gineceu',g]])if((c.hidden||[]).includes(id)){obj.visible=false;obj.traverse(o=>{if(o.isMesh)o.raycast=()=>{};});}
}
function anther(parent,section){
  if(!section){
    tube(parent,[[0,-1.3,0],[-.1,-.4,0],[0,.35,0]],.075,materials.cream,'filament');
    for(const x of [-.32,.32])ell(parent,x,.8,0,.31,.72,.33,materials.gold,'teques');
    ell(parent,0,.72,0,.12,.61,.12,materials.cream,'connectiu');
    ell(parent,0,1.43,0,.24,.055,.17,materials.gold,'antera');
    return;
  }
  // Transverse cut of two thecae, each with two pollen sacs.
  for(const x of [-.52,.52]){
    ell(parent,x,0,0,.51,.28,.84,materials.gold,'teques');
    for(const z of [-.40,.40]){
      ell(parent,x,.23,z,.32,.085,.32,materials.cream,'sacs');
      for(let k=0;k<12;k++){const a=k*2.399,r=.25*Math.sqrt((k+.5)/12);ell(parent,x+r*Math.cos(a),.32,z+r*Math.sin(a),.034,.034,.034,materials.pollen,'pollen');}
    }
  }
  ell(parent,0,.03,0,.16,.28,.32,materials.style,'connectiu');
}

export function mount(host,getState,onPart){
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.05,100);
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.35;
  host.append(renderer.domElement);
  renderer.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab';
  scene.add(new T.HemisphereLight(0xfff9ef,0x89917b,2.1));
  const key=new T.DirectionalLight(0xfff5e8,2.3);key.position.set(4,7,5);scene.add(key);
  const fill=new T.DirectionalLight(0xc9d9ff,1.3);fill.position.set(-5,3,-4);scene.add(fill);
  let group=new T.Group();scene.add(group);
  let focus=new T.Vector3(0,.6,0),radius=8,theta=.15,phi=1.05,previous='',viewKey='';
  function cameraUpdate(){
    camera.position.copy(focus).add(new T.Vector3(radius*Math.sin(phi)*Math.sin(theta),radius*Math.cos(phi),radius*Math.sin(phi)*Math.cos(theta)));
    camera.lookAt(focus);renderer.render(scene,camera);
  }
  function fit(view='oblique',preserveOrbit=false){
    if(!preserveOrbit){theta=0;phi=view==='top'?.015:view==='side'?Math.PI/2:1.02;}
    group.updateMatrixWorld(true);
    const points=[];
    group.traverseVisible(o=>{
      if(!o.isMesh||!o.geometry)return;
      const a=o.geometry.getAttribute('position');
      if(!a)return;
      for(let i=0;i<a.count;i+=Math.max(1,Math.floor(a.count/200))){
        points.push(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));
      }
    });
    if(!points.length){focus.set(0,0,0);radius=4;cameraUpdate();return;}
    const direction=new T.Vector3(Math.sin(phi)*Math.sin(theta),Math.cos(phi),Math.sin(phi)*Math.cos(theta));
    const right=new T.Vector3(0,1,0).cross(direction).normalize();
    const up=direction.clone().cross(right).normalize();
    const extent=(axis)=>{let lo=Infinity,hi=-Infinity;for(const p of points){const x=p.dot(axis);lo=Math.min(lo,x);hi=Math.max(hi,x);}return [lo,hi];};
    const [l,r]=extent(right),[b,t]=extent(up),[z0,z1]=extent(direction);
    focus=right.clone().multiplyScalar((l+r)/2).addScaledVector(up,(b+t)/2).addScaledVector(direction,(z0+z1)/2);
    const half=Math.tan(camera.fov*Math.PI/360);
    const margin=.84;
    let distance=0;
    for(const p of points){
      const d=p.clone().sub(focus);
      distance=Math.max(distance,d.dot(direction)+Math.max(Math.abs(d.dot(right))/(half*camera.aspect*margin),Math.abs(d.dot(up))/(half*margin)));
    }
    radius=Math.max(.65,distance+.08);
    cameraUpdate();
  }
  function update(force=false){
    const c=getState(),key=JSON.stringify(c);
    if(key===previous&&!force)return;
    previous=key;
    group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!Object.values(materials).includes(o.material)&&o.material!==petalMat)o.material.dispose();});
    scene.remove(group);group=new T.Group();scene.add(group);
    if(c.kind==='whorls'){
      for(const [x,color,fusion,id] of [[-2.1,'green',c.cf,'calze'],[2.1,'pink',c.pf,'corolla']]){
        const w=new T.Group();w.position.x=x;group.add(w);isolatedWhorl(w,color,fusion,id);
      }
    }else if(c.kind==='stamen'||c.kind==='anther')anther(group,c.kind==='anther');
    else if(c.kind==='ovary')ovary(group,{kind:c.gyn,plac:c.plac,section:c.section,large:true});
    else if(c.kind==='andro'){
      stamens(group,c.stam,0,c.stamMode);
      ell(group,0,-.06,0,.57,.10,.57,materials.green,'receptacle');
    }else {
      const floral=new T.Group();
      group.add(floral);
      flower(floral,c);
      floral.rotation.y=c.rotation||0;
    }
    if(c.plane!==undefined){
      const a=c.plane*Math.PI/180;
      tube(group,[polar(2.8,a,2.08),polar(0,a,2.08),polar(-2.8,a,2.08)],.025,mat(0xaf323d),'plane');
    }
    const v=c.view||'oblique',next=c.kind+'|'+v+'|'+(c.exploded||false)+'|'+(c.section||'');
    if(next!==viewKey||force){viewKey=next;fit(v);}else if(c.kind==='whorls')fit(v,true);else cameraUpdate();
  }
  function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();fit(getState().view||'oblique');}
  const pointers=new Map();
  let dragged=false,startPoint=null;
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','Model tridimensional interactiu');
  canvas.setAttribute('tabindex','0');
  function zoom(factor){radius=Math.max(.4,Math.min(50,radius*factor));cameraUpdate();}
  function separation(){const p=[...pointers.values()];return p.length>=2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0;}
  canvas.addEventListener('pointerdown',e=>{
    if(!pointers.size){dragged=false;startPoint={x:e.clientX,y:e.clientY};}
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size>1)dragged=true;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId);if(!old)return;
    const before=separation(),dx=e.clientX-old.x,dy=e.clientY-old.y;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size>=2){const after=separation();if(before>4&&after>4)zoom(before/after);dragged=true;return;}
    if(startPoint&&Math.hypot(e.clientX-startPoint.x,e.clientY-startPoint.y)>5)dragged=true;
    if(dragged){theta-=dx*.009;phi=Math.max(.015,Math.min(Math.PI-.015,phi+dy*.009));cameraUpdate();}
  });
  canvas.addEventListener('pointerup',e=>{
    if(pointers.size===1&&!dragged&&onPart){
      const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
      ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);
      const hit=ray.intersectObject(group,true).find(h=>h.object.userData.part);
      if(hit)onPart(hit.object.userData.part);
    }
    pointers.delete(e.pointerId);
  });
  canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);dragged=true;});
  canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001));},{passive:false});
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='+'||e.key==='=')zoom(.85);
    else if(e.key==='-')zoom(1.18);
    else{theta+=(e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0);phi=Math.max(.015,Math.min(Math.PI-.015,phi+(e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0)));cameraUpdate();}
  });
  new ResizeObserver(resize).observe(host);
  resize();update(true);
  return {update,fit,zoom};
}
