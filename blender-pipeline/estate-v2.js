import * as T from 'three';
import { groundHeight as height, sites } from './layout-v2.js';
import { randomSource, shore } from './surfaces-v2.js';

const tau = Math.PI*2;
const material = color=>new T.MeshStandardMaterial({color,roughness:.84});
const box = new T.BoxGeometry();
const white = material(0xffffff);
const metal = material(0x39423f);
const stone = material(0xbab8ab);

function batch(scene,geometry,mat,items,cast=true) {
  const mesh = new T.InstancedMesh(geometry,mat,items.length);
  const model = new T.Object3D();
  items.forEach(([x,y,z,a=0,w=1,h=w,d=w,pitch=0,tint],i)=>{
    model.position.set(x,y,z);
    model.rotation.set(pitch,a,0,'YXZ');
    model.scale.set(w,h,d);
    model.updateMatrix();
    mesh.setMatrixAt(i,model.matrix);
    if (tint!==undefined) mesh.setColorAt(i,new T.Color(tint));
  });
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function texture(w,h,paint) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  paint(canvas.getContext('2d'),w,h);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function sign(parent,x,y,z,w,h,text,angle=0,bg='#146151') {
  const map = texture(1024,Math.round(1024*h/w),(ctx,W,H)=>{
    ctx.fillStyle = bg;
    ctx.fillRect(0,0,W,H);
    ctx.strokeStyle = '#eef6e6';
    ctx.lineWidth = 5;
    ctx.strokeRect(10,10,W-20,H-20);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.round(H*.52)}px sans-serif`;
    ctx.fillText(text,W/2,H*.53,W-100);
  });
  const group = new T.Group();
  group.position.set(x,y,z);
  group.rotation.y=angle;
  parent.add(group);
  batch(group,box,metal,[[0,0,-.05,0,w,h,.09]]);
  const panel = new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.72}));
  panel.receiveShadow = true;
  group.add(panel);
  return group;
}

function pavilion(scene,course,x,z,angle,name,school=false) {
  const g = new T.Group();
  const w = school ? 29 : 18, floors = school ? 2 : 1;
  const y = height(x,z);
  g.position.set(x,y,z);
  g.rotation.y=angle;
  scene.add(g);
  const walls = [[0,-.19,0,0,w+1.6,1,10],[0,1.9*floors,-1,0,w,3.8*floors,6.4]];
  const frames = [], windows = [], tiles = [];
  for (let i=0;i<floors;i++) {
    const f = 3.8*i;
    windows.push([0,f+1.93,2.24,0,w-.3,2.8,.15]);
    walls.push([0,f+3.75,.15,0,w+.9,.27,9.1]);
    for (let j=0;j<=Math.round(w);j++) {
      const u = j-w/2;
      frames.push([u,f+1.92,2.34,0,.06,2.9,.08]);
      if (j%3===0) walls.push([u,f+1.96,4.04,0,.27,3.83,.32]);
    }
    if (i) walls.push([0,f+.42,4.08,0,w,.83,.18]);
    frames.push([0,f+2.86,2.34,0,w,.067,.08]);
  }
  for (const side of [-1,1]) tiles.push([0,3.8*floors+.94,side*2.52,0,w+1.8,.2,5.5,.32*side]);
  batch(g,box,stone,frames);
  batch(g,box,material(0xdeebe5),walls);
  batch(g,box,material(0x395959),windows);
  batch(g,box,material(school?0xb0593c:0x585859),tiles);
  sign(g,0,3.58,4.87,school?13:10,1.04,name);
  course.block(name,x-w/2,z-4.8,x+w/2,z+4.8,y+4*floors+2);
}

function court(scene,x,z,angle) {
  const g = new T.Group();
  g.position.set(x,height(x,z)+.16,z);
  g.rotation.y=angle;
  scene.add(g);
  batch(g,box,stone,[[0,-.46,0,0,26,.89,14.5]]);
  const map = texture(1040,580,(ctx,w,h)=>{
    ctx.fillStyle = '#447973';
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle = '#f1f1d9';
    ctx.lineWidth = 4;
    ctx.strokeRect(20,20,w-40,h-40);
    ctx.strokeRect(w/2,20,1,h-40);
    ctx.beginPath(); ctx.arc(w/2,h/2,70,0,tau); ctx.stroke();
    for (const side of [1,-1]) {
      ctx.save();
      ctx.translate(side===1?20:w-20,h/2);
      ctx.scale(side,1);
      ctx.fillStyle='#c97456';
      ctx.fillRect(0,-95,218,190);
      ctx.strokeRect(0,-95,218,190);
      ctx.beginPath(); ctx.arc(218,0,70,0,tau); ctx.stroke();
      ctx.beginPath(); ctx.arc(56,0,252,-Math.PI/2,Math.PI/2); ctx.stroke();
      ctx.restore();
    }
  });
  const floor = new T.Mesh(new T.PlaneGeometry(26,14.5),new T.MeshStandardMaterial({map}));
  floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;
  g.add(floor);
  for (const k of [-1,1]) {
    batch(g,box,metal,[[k*12.65,1.75,0,0,.13,3.75,.13],[k*12.1,3.42,0,0,1.3,.12,.12]]);
    batch(g,box,white,[[k*11.49,3.44,0,0,.09,1.06,1.77]]);
    batch(g,new T.TorusGeometry(.237,.023,5,20),material(0xce4726),[[k*11.18,3.05,0,0,1,1,1,Math.PI/2]]);
  }
}

function park(scene,random) {
  const stones = [], reeds = [];
  for (let i=0;i<440;i++) {
    const t=i*tau/440;
    const [x,z] = shore(t,random(1.015,1.07));
    stones.push([x,1.31+random(-.08,.04),z,t,random(.19,.44),random(.11,.26),.24,0,
      new T.Color(0x95917c).multiplyScalar(random(.55,1.08))]);
    if (Math.sin(t*17)+Math.sin(t*5)>.12) for (let j=0;j<5;j++) {
      const [u,v] = shore(t+random(-.019,.019),random(.99,1.16));
      reeds.push([u,1.51,v,random(0,tau),.045,random(.47,1.56),.053,random(-.46,.46),
        new T.Color(0x8caa4c).multiplyScalar(random(.38,1.2))]);
    }
  }
  batch(scene,new T.IcosahedronGeometry(),white,stones);
  batch(scene,new T.ConeGeometry(.73,1,4),white,reeds);
  const play = new T.Group();
  play.position.set(119.1,height(119.1,47)+.20,47);
  play.rotation.y=-.29;
  scene.add(play);
  const yellow = material(0xf5ad36), red = material(0xd9402d), blue = material(0x298b94);
  batch(play,box,material(0xd1aa75),[[0,-.24,0,0,5.2,.54,12.6]]);
  const poles = [], swings = [];
  for (const z of [-5,-.5]) for (const k of [-1,1]) poles.push([k*.69,1.4,z,Math.PI/2,.11,.11,3.1,1.1*k]);
  for (const z of [-3.8,-1.8]) {
    for (const k of [-1,1]) swings.push([0,1.62,z+k*.33,0,.035,2.19,.035]);
    swings.push([0,.55,z,0,.4,.09,.75]);
  }
  batch(play,box,blue,poles);
  batch(play,box,metal,swings);
  batch(play,box,yellow,[[0,2.76,-2.75,0,.14,.16,4.95],[0,1.4,2,0,1.7,.17,1.72]]);
  const uprights = [];
  for (const a of [-.77,.77]) for (const b of [1.25,2.75]) uprights.push([a,1.5,b,0,.12,3,.12]);
  for (let j=0;j<6;j++) uprights.push([0,.2+j*.22,1.25,0,1.56,.083,.12]);
  batch(play,box,blue,uprights);
  batch(play,new T.ConeGeometry(1.7,1,4),red,[[0,3.44,2,Math.PI/4]]);
  batch(play,box,red,[[0,.78,4,0,1,.14,3,.46],...[-.47,.47].map(x=>[x,.9,4.06,0,.1,.3,3,.46])]);
  for (const [x,z] of [[123,28],[114,54],[141,58]]) {
    const bench = new T.Group();
    scene.add(bench);
    bench.position.set(x,height(x,z),z);
    bench.rotation.y = x>135 ? -1.86 : 1.28;
    batch(bench,box,metal,[-.81,.81].map(a=>[a,.2,0,0,.087,.5,.44]));
    batch(bench,box,material(0x9a5436),[[0,.47,0,0,2.13,.08,.55],[0,.77,-.24,0,2.13,.28,.08]]);
  }
}

function housing(scene,course,assets) {
  const lots = {house_old:[],house_laguna:[]};
  const pads = [];
  function row(id,index,side,start,n,type) {
    const road = course.roads.find(r=>r.id===id);
    const {ax,az,dx,dz,lengthSq} = road.segments[index];
    const length = Math.sqrt(lengthSq);
    const vx=dx/length, vz=dz/length, nx=side*vz, nz=-side*vx;
    const angle = Math.atan2(-nx,-nz);
    for (let i=0;i<n;i++) {
      const s = start+i*7.65, x=ax+vx*s+nx*9.65, z=az+vz*s+nz*9.65;
      if (course.verge(x,z,road)<5.25 || pads.some(([X,,Z])=>Math.hypot(X-x,Z-z)<7.5)) continue;
      const y = height(x,z);
      lots[type].push([x,y,z,angle]);
      pads.push([x,y-.32,z,angle,7.37,.64,9.52]);
      pads.push([x-nx*5.61,y-.06,z-nz*5.61,angle,7.37,.19,1.08]);
    }
  }
  row('lakesville',5,1,6,5,'house_old');
  row('lakesville',5,-1,3,6,'house_laguna');
  row('lakesville',6,1,5,4,'house_laguna');
  row('lakesville',6,-1,13,2,'house_old');
  row('north',0,-1,3,9,'house_laguna');
  row('north',0,1,10,9,'house_old');
  row('row',0,-1,8,7,'house_old');
  row('row',1,-1,6,3,'house_laguna');
  row('orchard',0,1,15,11,'house_laguna');
  row('orchard',0,-1,12,11,'house_old');
  row('east',1,-1,8,2,'house_old');
  row('flowEast',1,1,10,5,'house_old');
  row('flowEast',1,-1,4,6,'house_laguna');
  row('flowSouth',1,-1,4,6,'house_old');
  batch(scene,box,stone,pads);
  for (const [name,items] of Object.entries(lots)) {
    assets[name].traverse(m=>{
      if (!m.isMesh) return;
      for (const group of [items.filter(t=>t[0]>140),items.filter(t=>t[0]<=140)]) {
        if (group.length) batch(scene,m.geometry,m.material,group);
      }
    });
  }
  return Object.fromEntries(Object.entries(lots).map(([name,items])=>[name,items.length]));
}

function roadside(scene,course,random,tree) {
  const grove = [], hedge = [], poles = [], arms = [], lights = [], litter = [];
  const trunk = (x,z,s)=>{
    if (course.verge(x,z)<1 || grove.some(([X,,Z])=>Math.hypot(x-X,z-Z)<4)) return;
    const y = height(x,z);
    grove.push([x,y-.09,z,random(0,tau),s,s*random(.95,1.23),s]);
    course.block('tree',x-.33*s,z-.33*s,x+.33*s,z+.33*s,y+3*s);
  };
  for (const p of [
    [-332,-191,1.94],[-322,-181,1.86],[-325,-188,1.68],[-348,-182,1.61],[-346,-170,1.9],
    [-322,-168,1.36],[-320,-152,1.43],[-312,-164,1.58],[-294,-164,1.61],[-279,-165,1.8],
    [-276,-132,1.64],[-309,-137,1.48],[-320,-139,1.42],[-299,-126,1.5],
    [-18,3.3,1.41],[-17,-10.5,1.55],[-34,8.8,1.65],[-35,-19.6,1.68],[-45,-23,1.35],
    [-53,-21,1.32],[-48,11,1.58],[-62,13,1.7],[-68,-6,1.69],[-68,-20,1.58],
    [-6,-7.2,1.85],[1.5,-10.5,1.6],[14,1.4,1.56],[20,-18,1.76],[28,-6,1.48],
    [42,-14,1.5],[57,11,1.25],[69,19,1.04],[31,33,1.22],[64,55,1.3],
    [96,14,1.35],[127,14,1.43],[111,62,1.6],[140,74,1.42],[151,15,1.17],
    [159,-10,1.44],[159,13,1.27],[179,-17,1.24],[171,19,.95],[189,10,.7],[223,19,.72],
    [120,35,1.02],[147,46,1.14],[116,66,1.36],[140,59,1.03],[153,30,.89],[149,38,.94],
  ]) trunk(...p);
  for (const road of course.roads) {
    const full = road.id==='approach' || road.id==='precinct';
    const green = road.id==='loop';
    const sideStreet = ['flowerville','southern','school','haryono'].includes(road.id);
    if (!(full || green || sideStreet || road.id==='connector')) continue;
    let distance=0, nextLamp=13, nextTree=full ? 6 : 37;
    for (const {ax,az,dx,dz,lengthSq} of road.segments) {
      const length = Math.sqrt(lengthSq);
      const X=dx/length, Z=dz/length, w=road.width/2;
      for (let j=0;j<length;j+=.56) {
        const d = distance+j, x=ax+X*j, z=az+Z*j;
        const approach = road.id==='approach' && x < -268;
        const protectedSite = approach || (full && x>-77) || (road.id==='school' && x< -39) ||
          (green && x>93 && z>10 && z<72) || road.id==='connector';
        if (d>=nextTree && !protectedSite) {
          nextTree=d+(full ? random(4.1,7.3) : random(9,23));
          const lateral = (w+random(1.8,4))*(random()>.44 ? 1 : -1);
          const a=x+Z*lateral,b=z-X*lateral;
          if (Math.hypot(a-sites.court[0],b-sites.court[1])>16) trunk(a,b,random(1.17,1.83));
        }
        if (d>=nextLamp && !approach && road.id!=='precinct' && road.id!=='connector') {
          const nx=Z, nz=-X, a=x+nx*(w+.99), b=z+nz*(w+.99);
          if (course.verge(a,b)>.65 && Math.hypot(a-sites.gate[0],b-sites.gate[1])>6) {
            const y=height(a,b), rotation=Math.atan2(nx,nz);
            poles.push([a,y+2.83,b]);
            arms.push([a-nx*.78,y+5.85,b-nz*.78,rotation,.08,.075,1.72,.27]);
            lights.push([a-nx*1.75,y+6.04,b-nz*1.75,rotation,.31,.115,.73]);
            nextLamp=d+32;
          }
        }
        for (const side of [-1,1]) {
          if (random()<.32) {
            const L=side*(w-random(.1,.75)), a=x+Z*L,b=z-X*L;
            litter.push([a,height(a,b)+.008,b,random(0,tau),random(.025,.064),.006,.021,0,
              new T.Color().setHSL(random(.063,.2),.39,random(.13,.34))]);
          }
          if (sideStreet || (protectedSite && road.id!=='connector') || (green && side<0 && d<126)) continue;
          const lateral=side*(w+.64),a=x+Z*lateral,b=z-X*lateral;
          if (Math.sin(.13*d+side*.63)<-.38 || course.verge(a,b,road)<1.7 || d<4) continue;
          for (let k=0;k<3;k++) hedge.push([a+random(-.19,.19),height(a,b)+random(.07,.22),b+random(-.19,.19),
            random(0,tau),random(.31,.52),random(.23,.42),.38,0,
            new T.Color(0x577533).multiplyScalar(random(.48,1.12))]);
        }
      }
      distance+=length;
    }
  }
  // Broken background tree lines, outside the open green and the housing blocks.
  for (let i=0;i<85;i++) {
    const x=random(-388,285);
    trunk(x,(x < -250 ? -247 : x < 54 ? -.34*Math.abs(x)-77 : -135)+random(-17,16),random(1.25,2.27));
  }
  for (let i=0;i<34;i++) trunk(random(-195,-110),random(34,144),random(1.34,2.2));
  batch(scene,new T.CylinderGeometry(.056,.095,5.72,8),metal,poles);
  batch(scene,box,metal,arms);
  batch(scene,box,material(0xe3dfcf),lights);
  const foliage = texture(256,256,ctx=>{
    ctx.fillStyle='#606357';
    ctx.fillRect(0,0,256,256);
    for (let i=0;i<2800;i++) {
      ctx.fillStyle=`hsl(76,9%,${random(32,96)}%)`;
      ctx.beginPath();
      ctx.ellipse(random(0,256),random(0,256),random(3,8),3,random(0,tau),0,tau);
      ctx.fill();
    }
  });
  batch(scene,new T.IcosahedronGeometry(),new T.MeshStandardMaterial({map:foliage,roughness:.92}),hedge);
  tree.traverse(m=>{
    if (!m.material?.alphaTest) return;
    const sprays = new T.MeshStandardMaterial({map:m.material.map,alphaTest:.4,side:T.DoubleSide});
    const plane = new T.PlaneGeometry(1,1);
    plane.scale(1,-1,1);
    batch(scene,plane,sprays,hedge.map(([x,y,z,a,w,h])=>[x,y+.08,z,a,w*2.9,h*2.56,1,.7]),false);
  });
  batch(scene,new T.OctahedronGeometry(),white,litter,false);
  return grove;
}

// Render the local tree once into an alpha-tested distant silhouette. Each
// nearby tree still uses both original meshes, including leaf shadows.
function canopy(renderer,scene,tree,grove) {
  const source = new T.Scene();
  source.environment=scene.environment;
  source.environmentIntensity=scene.environmentIntensity;
  const light=new T.DirectionalLight(0xffdeb2,3.5);
  light.position.set(-5,5,3);
  source.add(tree.clone(),light,new T.HemisphereLight(0xd3e9ff,0xe9c496,1.21));
  const lens=new T.OrthographicCamera(-4.4,4.4,8.8,0,.1,22);
  lens.position.z=10;
  const stamp=new T.WebGLRenderTarget(512,512,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  renderer.setRenderTarget(stamp);
  renderer.setClearAlpha(0);
  renderer.render(source,lens);
  renderer.setRenderTarget(null);
  renderer.setClearAlpha(1);
  const distant=batch(scene,new T.PlaneGeometry(8.8,8.8).translate(0,4.4,0),
    new T.MeshBasicMaterial({map:stamp.texture,alphaTest:.37}),grove,false);
  const near=[];
  tree.traverse(m=>{
    if (m.isMesh) near.push(batch(scene,m.geometry,m.material,grove));
  });
  const model=new T.Object3D();
  for (const m of [...near,distant]) m.frustumCulled=false;
  return eye=>{
    let close=0,far=0;
    for (const [x,y,z,a,s,h] of grove) {
      const distance=Math.hypot(eye.x-x,eye.z-z);
      if (distance>200) continue;
      model.position.set(x,y,z);
      model.scale.set(s,h,s);
      model.rotation.y=distance<50 ? a : Math.atan2(eye.x-x,eye.z-z);
      model.updateMatrix();
      if (distance<50) {
        for (const mesh of near) mesh.setMatrixAt(close,model.matrix);
        close++;
      } else distant.setMatrixAt(far++,model.matrix);
    }
    for (const m of near) {
      m.count=close;
      m.instanceMatrix.needsUpdate=true;
    }
    distant.count=far;
    distant.instanceMatrix.needsUpdate=true;
  };
}

export function buildEstate(renderer,scene,course,assets,surfaces) {
  const random = randomSource(729);
  const place = (name,x,z,angle,scale=1,base=height(x,z))=>{
    const obj = assets[name].clone();
    obj.rotation.y=angle;
    obj.scale.setScalar(scale);
    obj.position.set(x,base,z);
    scene.add(obj);
    if (name!=='gate_lakesville') {
      const {min,max} = new T.Box3().setFromObject(obj);
      course.block(name,min.x,min.z,max.x,max.z,max.y);
    }
    return obj;
  };
  batch(scene,box,stone,surfaces.curbs,false);
  batch(scene,box,white,surfaces.bands.map((b,i)=>[...b,0,i%2?0x41403c:0xf1a53b]));
  place('monument',-329.2,-181.9,-1.78);
  place('gate_lakesville',...sites.gate,-2.18);
  place('masjid',...sites.mosque,1.54,1.55,.025);
  place('cafe',-45,-17.32,1.07,1.08,.025);
  const forecourt = surfaces.paving.clone();
  forecourt.vertexColors=false;
  forecourt.map = forecourt.map.clone();
  forecourt.map.repeat.set(9,9);
  batch(scene,box,forecourt,[[-47,-.12,-5.6,0,27,.28,31],[-31.3,-.12,-3.25,0,5,.28,7]]);
  for (const [x,z,angle] of [[-35,-11,.54],[-34.5,-9.7,.72],[-36.4,5.6,.37]]) place('motorbike',x,z,angle,1,.025);
  pavilion(scene,course,...sites.gallery,2.84,'MARKETING GALLERY');
  pavilion(scene,course,...sites.school,Math.PI,'SMPIT INSAN MANDIRI',true);
  court(scene,...sites.court,-.3);
  court(scene,-70.5,65,0);
  park(scene,random);
  const rack = new T.CatmullRomCurve3([[-.46,0],[-.46,.58],[-.4,.72],[0,.74],[.4,.72],[.46,.58],[.46,0]]
    .map(([x,y])=>new T.Vector3(x,y,0)));
  const racks=[];
  for (const [x,z,angle] of [[-33,1,0],[116.9,39,-.245],[-57,43,Math.PI/2]]) {
    for (const offset of [-.45,.45]) {
      const X=x+Math.sin(angle)*offset,Z=z+Math.cos(angle)*offset;
      racks.push([X,height(X,Z),Z,angle]);
    }
  }
  batch(scene,new T.TubeGeometry(rack,18,.035,7),metal,racks);
  const houses = housing(scene,course,assets);
  const grove = roadside(scene,course,random,assets.tree);
  const updateTrees = canopy(renderer,scene,assets.tree,grove);
  for (const [x,z,yaw,placeName] of [
    [6.8,-9.72,-1.12,'Lakesville'],[138.1,-18.2,-.55,'Lakesville'],
    [38.6,74.6,.68,'Flowerville'],
  ]) {
    const y = height(x,z);
    const group = sign(scene,x,y+1.85,z,3.55,.68,placeName+'   \u2191',yaw);
    batch(group,box,metal,[-1.19,1.19].map(X=>[X,-.91,-.13,0,.069,2.1,.069]));
    if (x===6.8) sign(scene,x,y+1.15,z,3.55,.62,'\u2190   Masjid Al Barakah',yaw);
  }
  return {trees:grove.length,houses,updateTrees};
}
