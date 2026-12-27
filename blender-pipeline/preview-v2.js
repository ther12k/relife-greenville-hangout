import * as T from 'three';
import { GLTFLoader } from './GLTFLoader.js';
import { Ride } from './ride.js';
import { rideControls } from './controls.js';
import { EstateCourse, destinations, groundHeight } from './layout-v2.js';
import { surfaces, randomSource, shore } from './surfaces-v2.js';
import { buildEstate } from './estate-v2.js';

const started = performance.now();
const query = new URLSearchParams(location.search);
const verify = query.has('verify');
const element = id=>document.getElementById(id);
const canvas = element('scene');
const renderer = new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:verify});
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
const scene = new T.Scene();
scene.fog = new T.FogExp2(0xa5bbb7,.009);
const camera = new T.PerspectiveCamera(54,1,.065,228);
const anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy());
const {clamp,smoothstep} = T.MathUtils;

function daylight() {
  const random = randomSource(154);
  const noise = new T.DataTexture(Uint8Array.from({length:65536},()=>random(0,256)),256,256,T.RedFormat);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.magFilter = T.LinearFilter;
  noise.minFilter = T.LinearMipmapLinearFilter;
  noise.generateMipmaps = noise.needsUpdate = true;
  const sky = new T.Mesh(new T.SphereGeometry(120,32,16),new T.ShaderMaterial({
    uniforms:{noiseMap:{value:noise}},side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
      varying vec3 direction;
      uniform sampler2D noiseMap;
      float clouds(vec2 p){
        float f=0., w=.5;
        for(int i=0;i<6;i++){
          f+=w*texture2D(noiseMap,p/256.).r;
          p=mat2(1.77,1.14,-1.14,1.77)*p+18.34;
          w*=.5;
        }
        return f;
      }
      void main(){
        vec3 ray=normalize(direction);
        float h=max(0.,ray.y);
        float west=pow(max(0.,dot(ray,normalize(vec3(-.8,.55,.3)))),5.);
        vec3 haze=mix(vec3(1.16,1.15,1.04),vec3(2.,1.47,.94),west);
        vec3 c=mix(haze,vec3(.103,.35,.78),1.-exp(-h*6.2));
        c=mix(c,vec3(.04,.17,.46),smoothstep(.21,.92,h));
        vec2 p=ray.xz/(h+.04)*vec2(3.,4.4)+vec2(53.,18.);
        float n=clouds(p+clouds(p*2.3)*.46);
        float cover=smoothstep(.48,.68,n)*smoothstep(.018,.16,h);
        vec3 cloud=mix(vec3(2.13,1.96,1.7),vec3(.69,.77,.92),smoothstep(.54,.76,n));
        c=mix(c,cloud,cover*.87);
        float ridge=.098*clouds(ray.xz*vec2(6.,13.))+.018*clouds(ray.xz*84.);
        c=mix(c,vec3(.48,.57,.48),smoothstep(-.002,.002,ridge-ray.y));
        c=mix(c,vec3(.17,.24,.12),smoothstep(0.,.16,-ray.y));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled=false;
  sky.renderOrder=100;
  scene.add(sky);
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new T.Scene().add(sky.clone()),.035).texture;
  scene.environmentIntensity=.5;
  pmrem.dispose();
  const sun = new T.DirectionalLight(0xffdeb2,3.75);
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(innerWidth<720?1024:2048);
  Object.assign(sun.shadow.camera,{left:-44,right:44,top:34,bottom:-29,near:3,far:170});
  sun.shadow.normalBias=.018;
  sun.shadow.bias=-.00013;
  scene.add(sun,sun.target,new T.HemisphereLight(0xd3e9ff,0xe9c496,1.21));
  // The buildings and trees are static. Only refresh the local shadow map
  // when the rider leaves its central area; the wheels have a moving decal.
  let center;
  return p=>{
    if (center && center.distanceTo(p)<17) return;
    center=p.clone();
    sun.target.position.copy(p);
    sun.position.copy(p).add(new T.Vector3(-59,48,26));
    renderer.shadowMap.needsUpdate=true;
  };
}

window.__stage='loading';
const lighting = daylight();
const loader = new GLTFLoader();
async function load(path) {
  const {scene:obj} = await loader.loadAsync(path+'.glb');
  obj.traverse(m=>{
    if (!m.isMesh) return;
    m.castShadow=m.receiveShadow=true;
    if (m.material.map) m.material.map.anisotropy=m.material.alphaTest ? 2 : anisotropy;
    if (m.material.alphaTest) m.material.alphaToCoverage=true;
  });
  return [path.split('/').at(-1),obj];
}
const paths = ['v2/monument','v2/gate_lakesville','v2/house_old','v2/house_laguna','v2/masjid','v2/cafe',
  'tree','motorbike','bicycle'];
const [reference,models] = await Promise.all([
  fetch('../track-v2.json').then(r=>r.json()),Promise.all(paths.map(load)),
]);
const assets=Object.fromEntries(models);
const course = new EstateCourse(reference);
const ride = new Ride(course);
window.__stage='landscape';
const ground = await surfaces(scene,course,anisotropy);
const {trees,houses,updateTrees} = buildEstate(renderer,scene,course,assets,ground);

const rider = new T.Group();
const motor = assets.motorbike.clone();
const bicycle = assets.bicycle;
rider.add(motor,bicycle);
rider.traverse(m=>{
  m.castShadow=false;
  if (m.material?.name==='scooter_paint') {
    m.material=m.material.clone();
    m.material.color.setHex(0xbf3921);
  }
});
const patch = document.createElement('canvas');
patch.width=256; patch.height=128;
const ctx=patch.getContext('2d');
ctx.filter='blur(14px)';
ctx.fillStyle='#120d08aa';
ctx.fillRect(30,34,196,60);
ctx.filter='blur(5px)';
ctx.fillStyle='#070504';
for (const x of [66,190]) ctx.fillRect(x-20,53,40,22);
const shade = new T.Mesh(new T.PlaneGeometry(2.6,1.3),new T.MeshBasicMaterial({
  map:new T.CanvasTexture(patch),transparent:true,depthWrite:false,
}));
shade.rotation.x=-Math.PI/2;
shade.position.y=.004;
rider.add(shade);
scene.add(rider);

const dialog = document.querySelector('dialog');
const markers = Object.entries(destinations).map(([key,site])=>({
  key,...site,point:site.marker ?? course.roads.find(r=>r.id===site.road).points[site.index],
}));
function drawMap(full=false) {
  const target = full ? element('plan') : document.querySelector('#map canvas');
  const pen = target.getContext('2d'), {width,height}=target;
  const {x,z}=ride.position;
  const scale = full ? 1.11 : 1.36;
  const X = full ? -34 : T.MathUtils.lerp(77,x,smoothstep(Math.abs(x-77),84,136));
  const Z = full ? 5 : T.MathUtils.lerp(-4,z,smoothstep(Math.abs(z),91,146));
  pen.setTransform(scale,0,0,scale,width/2-X*scale,height/2-Z*scale);
  pen.fillStyle='#b6ceaa';
  pen.fillRect(X-width,Z-height,width*2,height*2);
  pen.lineJoin=pen.lineCap='round';
  pen.fillStyle='#64a99d';
  pen.beginPath();
  for (let i=0;i<100;i++) pen.lineTo(...shore(i*.06283));
  pen.fill();
  for (const road of course.roads) {
    pen.beginPath();
    for (const p of road.points) pen.lineTo(...p);
    pen.strokeStyle='#faf8ed';
    pen.lineWidth=road.width;
    pen.stroke();
    if (road.id==='loop') {
      pen.fillStyle='#9cbf8d';
      pen.fill();
      pen.strokeStyle='#0e6956';
      pen.lineWidth=4.2;
      pen.stroke();
    }
  }
  if (full) {
    pen.font='bold 23px system-ui';
    pen.textAlign='center';
    pen.textBaseline='middle';
    markers.forEach(({point:[px,pz]},i)=>{
      pen.beginPath(); pen.arc(px,pz,17,0,Math.PI*2);
      pen.fillStyle='#115747'; pen.fill();
      pen.strokeStyle='#fff'; pen.lineWidth=2; pen.stroke();
      pen.fillStyle='white'; pen.fillText(String(i+1),px,pz);
    });
  } else {
    pen.translate(x,z);
    pen.rotate(ride.yaw);
    pen.beginPath();
    pen.moveTo(0,-15); pen.lineTo(10,12); pen.lineTo(0,8); pen.lineTo(-10,12); pen.closePath();
    pen.lineWidth=5; pen.strokeStyle='#ffffff'; pen.stroke();
    pen.fillStyle='#d64822'; pen.fill();
  }
}

let horizontal=0, vertical=0, view=0, dirty=true;
const boom = new T.Ray(), hit = new T.Vector3();
const controls=rideControls(ride,bicycle,recenter=>{
  if (recenter) horizontal=vertical=0;
  orient();
});
function orient() {
  const p=ride.position, yaw=ride.yaw+horizontal;
  const portrait=smoothstep(1.66-camera.aspect,0,1.2);
  const slope = (x,z)=>(groundHeight(p.x+x,p.z+z)-groundHeight(p.x-x,p.z-z))/2;
  const along=slope(Math.sin(ride.yaw),-Math.cos(ride.yaw));
  const cross=slope(Math.cos(ride.yaw),Math.sin(ride.yaw));
  rider.position.copy(p);
  rider.position.y+=.009;
  rider.rotation.set(-Math.atan(cross),Math.PI/2-ride.yaw,Math.atan(along),'YXZ');
  bicycle.visible=controls.cycling;
  motor.visible=!bicycle.visible;
  controls.display();
  drawMap();
  const lift=smoothstep(-vertical,.09,.56);
  const offset=.21-.12*portrait;
  boom.origin.copy(p);
  boom.origin.y+=1.79;
  boom.direction.set(-Math.sin(yaw-offset),0,Math.cos(yaw-offset));
  let distance=4.6-portrait*1.19+10.2*lift;
  boom.origin.y+=lift*16;
  for (const {box} of course.obstacles) {
    if (boom.intersectBox(box,hit)) distance=Math.min(distance,boom.origin.distanceTo(hit)-.24);
  }
  boom.at(Math.max(.22,distance),camera.position);
  camera.position.y=groundHeight(camera.position.x,camera.position.z)+1.79+16*lift;
  camera.rotation.set(-.095-.042*portrait+vertical+Math.atan(slope(Math.sin(yaw),-Math.cos(yaw))),
    offset*.67-yaw,0,'YXZ');
  camera.updateMatrixWorld();
  dirty=true;
}
function moveTo(key) {
  horizontal=course.startAt(ride,key);
  vertical=destinations[key].tilt ?? 0;
  orient();
}
for (const [i,{key,name}] of markers.entries()) {
  const button = document.createElement('button');
  const number = document.createElement('b');
  number.textContent=String(i+1);
  button.append(number,name);
  button.dataset.site=key;
  button.onclick=()=>{
    dialog.close();
    moveTo(key);
  };
  element('locations').append(button);
}
element('map').onclick=()=>{
  drawMap(true);
  dialog.showModal();
};
element('close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{ if (e.target===dialog) dialog.close(); });
dialog.addEventListener('keydown',e=>e.stopPropagation());
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  camera.fov=clamp(T.MathUtils.radToDeg(2*Math.atan(.89/camera.aspect)),52,78);
  camera.updateProjectionMatrix();
  orient();
}
let drag;
canvas.addEventListener('pointerdown',event=>{
  if (drag) return;
  canvas.setPointerCapture(event.pointerId);
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,h:horizontal,v:vertical};
});
canvas.addEventListener('pointermove',event=>{
  if (drag?.id!==event.pointerId) return;
  horizontal=drag.h+4*(drag.x-event.clientX)/innerWidth;
  vertical=clamp(drag.v+(event.clientY-drag.y)/innerHeight,-.64,.3);
  view++;
  orient();
});
canvas.addEventListener('lostpointercapture',event=>{if (drag?.id===event.pointerId) drag=null;});
canvas.addEventListener('dblclick',()=>{ horizontal=vertical=0; view++; orient(); });
addEventListener('resize',resize);
resize();
if (Object.hasOwn(destinations,query.get('site'))) moveTo(query.get('site'));

window.__stage='render';
let previous;
function advance(dt) {
  if (!dialog.open && controls.advance(dt)) orient();
}
if (verify) window.__rideTest={advance,course,roads:ground.roads};
renderer.setAnimationLoop(now=>{
  if (!verify && previous!==undefined && !document.hidden) advance(Math.min(.25,(now-previous)*.001));
  previous=now;
  if (!dirty) return;
  dirty=false;
  updateTrees(camera.position);
  lighting(ride.position);
  const reflection = ground.reflect(renderer,camera);
  renderer.render(scene,camera);
  window.__metrics={
    trees,houses,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,
    reflection, frame:(window.__metrics?.frame ?? 0)+1, view, camera:camera.position.toArray(),
    ride:{position:ride.position.toArray(),heading:ride.yaw,vehicle:controls.cycling?'bicycle':'motorbike',
      place:course.place(ride.position),distance:ride.distance,speed:ride.speed*3.6,limit:ride.limit,
      zone:ride.zone?.id ?? null,blocked:ride.blocked,guided:ride.guided,
      length:course.length,horizontal:course.horizontal},
  };
  if (!window.__ready) {
    document.querySelector('progress').remove();
    element('hud').hidden=false;
    window.__metrics.submitMs=Math.round(performance.now()-started);
    window.__stage='ready';
    window.__ready=true;
  }
});
