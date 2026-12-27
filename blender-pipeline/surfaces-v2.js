import * as T from 'three';
import { groundHeight as height, pond } from './layout-v2.js';

const { smoothstep, lerp } = T.MathUtils;
export function randomSource(seed) {
  return (lo=0,hi=1)=>{
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
    return lo+(hi-lo)*seed/4294967296;
  };
}

// Tileable 2:1 herringbone. Separate chamfer heights keep the joints readable
// in both sun and shade without baking a lighting direction into the albedo.
function batako(anisotropy) {
  const random = randomSource(1810);
  const size = 1024, cell = 32, n = size*size;
  const colors = new Uint8Array(n*4), relief = new Float32Array(n);
  const normals = new Uint8Array(n*4);
  for (let y=0;y<size;y+=cell) for (let x=0;x<size;x+=cell) {
    if ((x+y)%(cell*2)) continue;
    const w = (x+y)%(cell*4) ? cell : cell*2, d = 3*cell-w;
    const base = random(145,171), warmth = random(-4,6);
    for (let j=0;j<d;j++) for (let i=0;i<w;i++) {
      const k = ((y+j)%size)*size+(x+i)%size;
      const edge = Math.min(i,j,w-1-i,d-1-j)+random(-.5,.5);
      const h = smoothstep(edge,-.7,1.9);
      const v = base*(.51+.49*h)+random(-12,12);
      colors.set([v+warmth+2,v,v-warmth-3,255],4*k);
      relief[k] = h+random(-.13,.13);
    }
  }
  for (let i=0;i<n;i++) {
    const u = relief[(i+n-1)%n]-relief[(i+1)%n];
    const v = relief[(i+n-size)%n]-relief[(i+size)%n];
    normals.set([128+u*78,128+v*78,255,255],i*4);
  }
  function map(bytes,colorSpace) {
    const texture = new T.DataTexture(bytes,size,size);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.setScalar(1/3.52);
    texture.anisotropy = anisotropy;
    texture.colorSpace = colorSpace;
    texture.magFilter = T.LinearFilter;
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.generateMipmaps = texture.needsUpdate = true;
    return texture;
  }
  return new T.MeshStandardMaterial({ color:0xffffff, roughness:.88, vertexColors:true,
    map:map(colors,T.SRGBColorSpace), normalMap:map(normals,T.NoColorSpace) });
}

// One grid builder for terrain tiles, carriageways and the pond. Columns run
// left to right, rows away from the preceding cross-section.
function grid(scene,material,cols,rows,vertex) {
  const positions = [], indices = [], uv = [], colors = [];
  for (let j=0;j<=rows;j++) for (let i=0;i<=cols;i++) {
    const [x,y,z,r=1,g=r,b=r] = vertex(i,j);
    positions.push(x,y,z);
    colors.push(r,g,b);
    uv.push(x,-z);
    if (!i || !j) continue;
    const c = j*(cols+1)+i, a = c-cols-2;
    indices.push(a,c-1,a+1, c-1,c,a+1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const object = new T.Mesh(geometry,material);
  object.receiveShadow = true;
  scene.add(object);
  return object;
}

async function grass(anisotropy) {
  const loader = new T.TextureLoader();
  const [map,normalMap] = await Promise.all(['base','normal'].map(async kind=>{
    const t = await loader.loadAsync(`textures/grass-${kind}.jpg`);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.setScalar(.31);
    t.anisotropy = anisotropy;
    return t;
  }));
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,normalMap,roughness:1,vertexColors:true,normalScale:new T.Vector2(.48,.48)});
}

export function bankRadius(t) {
  return 1+.08*Math.cos(9*t)+.054*Math.sin(5*t+.4)+.06*Math.cos(2*t);
}
export function shore(t,factor=1) {
  const r = bankRadius(t)*factor;
  return pond.world(9.4*r*Math.cos(t),29*r*Math.sin(t));
}
function terrain(x,z) {
  const dx=x-pond.x, dz=z-pond.z;
  const c = Math.cos(pond.angle), s = Math.sin(pond.angle);
  const u = (dx*c-dz*s)/9.4, v = (dx*s+dz*c)/29;
  const distance = Math.hypot(u,v)/bankRadius(Math.atan2(v,u));
  const bank = smoothstep(distance,.94,1.26);
  const y = lerp(pond.level-.25,height(x,z)-.048,bank);
  const tint = 1+.14*Math.sin(.41*x+.26*z)+.08*Math.cos(.8*z-.17*x);
  return [x,y,z,tint*lerp(1.1,.85,bank),tint*lerp(.54,.97,bank),tint*.7];
}

function lake(scene) {
  const water = new T.Mesh(new T.PlaneGeometry(26,65),new T.ShaderMaterial({
    uniforms:{ mirror:{value:null}, transformVP:{value:new T.Matrix4()} },
    vertexShader:`
      varying vec4 projected;
      varying vec3 world;
      uniform mat4 transformVP;
      void main(){
        vec4 p = modelMatrix*vec4(position,1.);
        world = p.xyz;
        projected = transformVP*p;
        gl_Position = projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D mirror;
      varying vec4 projected;
      varying vec3 world;
      void main(){
        vec2 p=world.xz;
        float swell=sin(p.x*8.+p.y*4.+sin(p.y*3.))*.3
          +sin(p.y*34.+sin(p.x*9.)+p.x*4.)*.25+sin(p.y*79.+sin(p.x*4.)*7.)*.17;
        vec2 uv = projected.xy/projected.w*.5+.5+vec2(.003,.019)*swell;
        vec3 reflection = texture2D(mirror,uv).rgb;
        float elevation = normalize(cameraPosition-world).y;
        float fresnel = .08+.36*pow(1.-max(0.,elevation+.08*swell),4.);
        vec3 green = vec3(.081,.154,.061)*(1.+.19*swell);
        gl_FragColor = vec4(mix(green,min(reflection,vec3(.65,.76,.53)),fresnel),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  water.rotation.set(-Math.PI/2,pond.angle,0,'YXZ');
  water.position.set(pond.x,pond.level,pond.z);
  scene.add(water);
  const mirror = new T.WebGLRenderTarget(640,360,{type:T.HalfFloatType});
  const camera = new T.PerspectiveCamera(), vp = new T.Matrix4(), frustum = new T.Frustum();
  const bounds = new T.Box3().setFromObject(water);
  const { uniforms } = water.material;
  uniforms.mirror.value = mirror.texture;
  return (renderer,eye)=>{
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
    water.visible = false;
    if (!frustum.intersectsBox(bounds) || bounds.distanceToPoint(eye.position)>110) return {calls:0,tris:0};
    camera.copy(eye);
    camera.position.y = 2*pond.level-eye.position.y;
    camera.rotation.x *= -1;
    camera.updateMatrixWorld();
    uniforms.transformVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    renderer.setRenderTarget(mirror);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    water.visible = true;
    return {calls:renderer.info.render.calls,tris:renderer.info.render.triangles};
  };
}

// Miter the shared cross-section at each OSM node. Sample both axes on the
// height field, so a tee cannot float above a slope on the intersecting road.
function sections(road) {
  const {points,segments} = road;
  const closed = points[0][0]===points.at(-1)[0] && points[0][1]===points.at(-1)[1];
  const ends = segments.map(({dx,dz,lengthSq})=>[dz/Math.sqrt(lengthSq),-dx/Math.sqrt(lengthSq)]);
  const normals = points.map((_,i)=>{
    const a = ends[i-1] ?? (closed ? ends.at(-1) : ends[0]);
    const b = ends[i] ?? (closed ? ends[0] : ends.at(-1));
    const d = Math.max(.55,1+a[0]*b[0]+a[1]*b[1]);
    return [(a[0]+b[0])/d,(a[1]+b[1])/d];
  });
  const rows = [];
  segments.forEach(({ax,az,dx,dz,lengthSq},i)=>{
    const steps = Math.ceil(Math.sqrt(lengthSq));
    for (let j=0;j<steps;j++) {
      const t = j/steps, a = normals[i], b = normals[i+1];
      rows.push([ax+dx*t,az+dz*t,lerp(a[0],b[0],t),lerp(a[1],b[1],t)]);
    }
  });
  rows.push([...points.at(-1),...normals.at(-1)]);
  return rows;
}

export async function surfaces(scene,course,anisotropy) {
  const lawn = await grass(anisotropy);
  const paving = batako(anisotropy);
  for (let x=-480;x<400;x+=80) for (let z=-320;z<320;z+=80) {
    const steps = x===80 && z===0 ? 160 : 36;
    grid(scene,lawn,steps,steps,(i,j)=>terrain(x+80*i/steps,z+80*j/steps));
  }
  const reflect = lake(scene);
  const curbs = [], bands = [], roads = [];
  for (const road of course.roads) {
    const rows = sections(road), edge = road.width/2;
    const surface = grid(scene,paving,8,rows.length-1,(i,j)=>{
      const [x,z,nx,nz] = rows[j], s = (i-4)*edge/4;
      const X = x+s*nx, Z = z+s*nz;
      const tone = [.72,.96,.89,.97,1][Math.min(i,8-i)] * (1+.04*Math.sin(.65*x-.32*z));
      return [X,height(X,Z),Z,tone];
    });
    roads.push(surface);
    for (let j=1;j<rows.length;j++) for (const side of [-1,1]) {
      const lateral = side*(edge+.09);
      const [a,b,u,v] = rows[j-1], [c,d,m,n] = rows[j];
      const x0=a+u*lateral, z0=b+v*lateral, x1=c+m*lateral, z1=d+n*lateral;
      const x=(x0+x1)/2, z=(z0+z1)/2;
      if (course.verge(x,z,road)<.7 || course.zones.some(p=>Math.hypot(x-p.x,z-p.z)<4.9)) continue;
      const y0=height(x0,z0), y1=height(x1,z1);
      const delta = new T.Vector3(x1-x0,y1-y0,z1-z0);
      const length = delta.length();
      if (length<.05) continue;
      curbs.push([x,(y0+y1)/2-.022,z,Math.atan2(delta.x,delta.z),.18,.206,length-.012,-Math.asin(delta.y/length)]);
    }
  }
  for (const {x,z} of course.zones) {
    const road = course.roads.find(r=>r.points.some(([a,b])=>Math.hypot(x-a,z-b)<3.5));
    if (!road) continue;
    const i = road.points.findIndex(([a,b])=>Math.hypot(x-a,z-b)<3.5);
    const [cx,cz] = road.points[i];
    const {dx,dz} = road.segments[i] ?? road.segments.at(-1);
    const angle = Math.atan2(dx,dz), w = road.width/16;
    for (let j=0;j<16;j++) {
      const X = cx+w*(j-7.5)*Math.cos(angle), Z = cz-w*(j-7.5)*Math.sin(angle);
      bands.push([X,height(X,Z)-.016,Z,angle,w-.006,.09,.43]);
    }
  }
  const path = paving.clone();
  path.color.setHex(0xe8d4b9);
  grid(scene,path,2,43,(i,j)=>{
    const z=22+j, x=126.15-.246*z+.74*(i-1);
    return [x,height(x,z)+.012,z];
  });
  for (const [x,z,angle,length] of [[114.4,43,-.245,3.7],[-57,43,Math.PI/2,4.2]]) {
    grid(scene,path,5,4,(i,j)=>{
      const tangent=(i/5-.5)*length, normal=(j-2)*.53;
      const X=x+Math.cos(angle)*tangent+Math.sin(angle)*normal;
      const Z=z-Math.sin(angle)*tangent+Math.cos(angle)*normal;
      return [X,height(X,Z)+.018,Z];
    });
  }
  return {roads,curbs,bands,reflect,paving};
}
