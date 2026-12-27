import { MathUtils, Vector3 } from '../hangout-astra/lib/three.module.min.js';
import { Course } from './ride.js';

const { smoothstep, clamp, lerp } = MathUtils;
export const sites = {
  turn: [-352.22,-204.12], gallery: [-291.32,-133.28], mosque: [-50.63,-3.7],
  school: [-77.94,49.33], court: [-131,-18.5], gate: [158.03,.56],
};

// Selected side roads, local X/Z metres, from the same 2026-12-27 Overpass
// extract as track-v2. (c) OpenStreetMap contributors, ODbL 1.0.
// https://www.openstreetmap.org/copyright
function streets(loop) {
  const A = loop[0], C = loop[33], D = loop[40];
  const fork = [-137.18,-51.4], spur = [-25.38,-4.12], south = [-29.47,6.54];
  const east = [166.77,7.85], grid = [175.72,-3.73], flow = [18.96,114.59];
  return [
    { id:'loop', width:7, points:loop },
    { id:'haryono', width:10, points:[[-397.54,-181.69],sites.turn,[-335.31,-211.8],[-305.43,-227.41]] },
    { id:'approach', width:8, points:[sites.turn,[-349.5,-195.03],[-337.63,-176.35],[-325.9,-164.08],
      [-315.17,-155.76],[-303.91,-153.84],[-287.33,-156.61],[-275.91,-157.89],[-274.13,-157.33],
      [-260.18,-153.02],[-241.49,-140.4],[-224.72,-126.49],[-198.3,-105.12],[-175.16,-85.37],
      [-157.8,-71.07],fork] },
    { id:'gallery', width:5.5, points:[[-315.17,-155.76],[-307.74,-149.86],[-304.08,-146.81],
      [-300.07,-143.93],[-296.32,-144.18],[-291.21,-146.73],[-283.62,-151.55],[-278.77,-154.6],[-274.13,-157.33]] },
    { id:'precinct', width:7, points:[fork,[-120,-46.3],[-71.16,-34.82],[-60.18,-33.25],
      [-51.28,-33.2],[-42.97,-32.23],[-35.25,-29.96],[-30.81,-26.03],[-25.77,-16.01],spur,
      south,[-33.78,12.35],[-39.85,16.28],[-48.47,19.96],[-57.36,20.3],[-66.42,19.08],
      [-73.55,17.66],[-82.44,15.24],[-119.98,3.65],[-136.46,-1.12],[-144.77,-4.5],[-150.7,-8.19],
      [-153.51,-12.41],[-154.42,-16.16],[-151.14,-25.29],[-144.37,-34.01],[-140.74,-42.41],fork] },
    { id:'masjid', width:7, points:[A,[-7.21,-.33],[-17.37,-2.41],spur] },
    { id:'tie', width:6.5, points:[D,[-10.16,12.33],[-20.68,9.3],south] },
    { id:'school', width:6, points:[loop[38],[-4.25,28.34],[-15.22,33.64],[-20.41,34.6],[-26.2,35.64],
      [-30.88,36.89],[-34.96,37.7],[-39.48,38.29],[-44.38,38.66],[-48.6,38.81],[-53.58,38.52],[-58.69,38.37],[-101.87,38.88]] },
    { id:'connector', width:7, points:[loop[20],[144.16,-8.03],sites.gate,[161.44,3.58],east,grid] },
    { id:'east', width:7, points:[[141.45,86.93],[150.24,54.19],[157.77,30.19],[161.7,21.95],east] },
    { id:'lakesville', width:7, points:[[205.85,-65.6],[195.66,-37.02],[189.52,-26.93],[177.95,-7.11],
      grid,[182.11,-1.22],[233.47,15.19],[271.05,28.05]] },
    { id:'north', width:7, points:[[195.66,-37.02],[270.68,-13.45],[275.57,-11.08],[279.13,-7.4]] },
    { id:'row', width:7, points:[[161.7,21.95],[225.81,39.88],[261.84,52.44],[262.89,48.09],
      [264.37,41.75],[266.22,37.71],[271.05,28.05],[280.47,.55],[280.47,-3.72],[279.13,-7.4]] },
    { id:'cross', width:7, points:[[233.47,15.19],[225.81,39.88]] },
    { id:'orchard', width:7, points:[[150.24,54.19],[253.84,84.74],[264.36,87.84],[295.25,96.95],[289.22,117.11]] },
    { id:'return', width:7, points:[[205.24,107.56],[237.3,118.47],[242.63,118.33],[244.87,112.72],
      [253.84,84.74],[261.84,52.44],[320.07,70.72]] },
    { id:'southern', width:7, points:[flow,[36.85,123.34],[61.78,127.02],[72.09,128.13],[82.55,127.75],
      [95.91,125.84],[107.02,122.3],[117.71,115.52],[128.54,104.62],[141.45,86.93],[194.11,103.81],[205.24,107.56]] },
    { id:'flowerville', width:7, points:[C,[38.05,81.61],[31.21,91.19],flow,[5.7,146.76],[-3.78,168.14],
      [-6.46,175.58],[-5.94,180.16],[-3.87,185.77],[7.7,196.5],[9.25,201.45],[9.55,205.73],[7.78,210.88],[3.33,216.55]] },
    { id:'flowEast', width:7, points:[[5.7,146.76],[25.09,150.13],[79.26,169.31],[114.59,182.81],
      [109.81,197.13],[103.68,213.77],[92.63,245.07],[51.24,231.72],[3.33,216.55]] },
    { id:'flowSouth', width:7, points:[[-6.46,175.58],[14.27,186.37],[61.6,200.04],[103.68,213.77]] },
  ];
}

// Continuous design surface relative to A. Broad hills fit the shared rise
// and dip of the two DSMs without treating individual roof/canopy samples as road.
export function groundHeight(x,z) {
  const hill = Math.exp(-(((x-77)/47)**2 + ((z+47)/45)**2));
  const returnRise = smoothstep(z,-42,72) * smoothstep(x,0,78);
  const south = smoothstep(z,0,60) * smoothstep(x,-118,12);
  const field = 4.5*hill*smoothstep(x,0,42) + 1.6*returnRise + 1.38*south;
  const east = 2.18 - 1.64*smoothstep(-z,16,94);
  return lerp(field,east,smoothstep(x,102,163)) + 11.8*smoothstep(-x-.7*z,140,376);
}

// A representative recreation pond, not a surveyed water polygon.
export const pond = {
  x:135, z:45, angle:-.29, level:1.38,
  world(u,v) {
    const c = Math.cos(this.angle), s = Math.sin(this.angle);
    return [this.x+c*u+s*v,this.z-s*u+c*v];
  },
};

export const destinations = {
  spawn: { name:'Simpang barat', road:'loop', index:0 },
  monument: { name:'Gerbang utama', road:'approach', index:1, along:11, look:-.58 },
  gallery: { name:'Galeri', road:'approach', index:5, look:1.27, marker:sites.gallery },
  mosque: { name:'Masjid & kafe', road:'masjid', index:2, look:.05, marker:sites.mosque },
  court: { name:'Lapangan', road:'precinct', index:19, look:1.6, marker:sites.court },
  school: { name:'SMPIT', road:'school', index:9, look:-.35, tilt:.09, marker:sites.school },
  lake: { name:'Taman danau', road:'loop', index:24, look:-1.14, tilt:-.54, marker:[pond.x,pond.z] },
  lakesville: { name:'Lakesville', road:'connector', index:1, marker:sites.gate },
  houses: { name:'Perumahan', road:'lakesville', index:5, look:-.3, marker:[213,9] },
  flowerville: { name:'Flowerville', road:'flowerville', index:3 },
};

// Positive outside a road, negative on its shared carriageway.
export function clearance(road,x,z) {
  let best = Infinity;
  for (const {ax,az,dx,dz,lengthSq} of road.segments) {
    const t = clamp(((x-ax)*dx + (z-az)*dz) / lengthSq,0,1);
    best = Math.min(best,(x-ax-dx*t)**2 + (z-az-dz*t)**2);
  }
  return Math.sqrt(best) - road.width/2;
}

export class EstateCourse extends Course {
  constructor(reference) {
    const { waypoints } = reference.route;
    const loop = waypoints.map(p=>p.localXZ);
    const centerline = [], anchors = [];
    let horizontal = 0;
    for (let i=1;i<loop.length;i++) {
      const [x,z] = loop[i-1], [ex,ez] = loop[i];
      const length = Math.hypot(ex-x,ez-z);
      horizontal += length;
      anchors.push(centerline.length);
      const count = Math.ceil(length/.5);
      for (let j=0;j<count;j++) {
        const X = lerp(x,ex,j/count), Z = lerp(z,ez,j/count);
        centerline.push([X,groundHeight(X,Z),Z]);
      }
    }
    centerline.push(centerline[0]);
    super({
      route:{widthM:2.2,centerline},
      spawn:{position:centerline[0],distanceM:0,headingXZ:[0,-1]},
      ride:{defaultTargetSpeedKmh:12, maximumSpeedKmh:15, slowZones:[]},
    });
    this.horizontal = horizontal;
    this.stations = anchors.map(i=>this.rows[i].distance);
    this.groundHeight = groundHeight;
    this.data.spawn.headingXZ = [Math.sin(this.heading(0)),-Math.cos(this.heading(0))];
    this.roads = streets(loop);
    for (const road of this.roads) {
      road.segments = road.points.slice(1).map(([x,z],i)=>{
        const [ax,az] = road.points[i], dx = x-ax, dz = z-az;
        return {ax,az,dx,dz,lengthSq:dx*dx+dz*dz};
      });
    }
    this.zones = [
      ['masjid',-25,-3,11], ['gate',...sites.gate,8], ['lake',...loop[25],7],
      ['fork',...loop[33],6], ['school',-62,38,9], ['gallery',-301,-154,8],
    ].map(([id,x,z,r])=>({ id,x,z,r,targetSpeedKmh:6 }));
  }

  heading(d) {
    const dir = this.point(d+3.8).sub(this.point(d-.55));
    return Math.atan2(dir.x,-dir.z);
  }

  verge(x,z,except) {
    let offset = Infinity;
    for (const road of this.roads) {
      if (road!==except) offset = Math.min(offset,clearance(road,x,z));
    }
    return offset;
  }

  zone({x,z}) {
    return this.zones.find(p=>(p.x-x)**2+(p.z-z)**2 <= p.r*p.r);
  }

  place({x,z}) {
    if (x < -320) return 'Gerbang utama';
    if (x < -260) return 'Galeri';
    if (x < -107 && z < -32) return 'Jl. Raya Relife';
    if (x < -112) return 'Lapangan';
    if (x < -12 && z > 26) return 'SMPIT';
    if (x < -11) return 'Masjid Al Barakah';
    if (z > 100 || (z > 76 && x < 51)) return 'Flowerville';
    if (x > 141 && z > -20 && z < 100) return 'Lakesville';
    if (x > 98 && z > 8) return 'Taman danau';
    if (z < -65) return 'Tikungan utara';
    if (x < 12 && z < 25) return 'Simpang barat';
    return 'Taman tengah';
  }

  obstruction(position,yaw) {
    const p = new Vector3();
    for (const along of [0,.56,-.56]) {
      p.set(position.x+Math.sin(yaw)*along,position.y+.45,position.z-Math.cos(yaw)*along);
      if (this.verge(p.x,p.z)>-.41) return 'verge';
      for (const {name,box} of this.obstacles) if (box.distanceToPoint(p)<.41) return name;
    }
    return null;
  }

  startAt(ride,key) {
    ride.reset();
    const {road,index,look=0,along=0} = destinations[key];
    if (road==='loop') {
      ride.distance = this.stations[index];
      ride.position = this.point(ride.distance);
      ride.yaw = this.heading(ride.distance);
    } else {
      const {ax,az,dx,dz,lengthSq} = this.roads.find(r=>r.id===road).segments[index];
      const x=ax+dx*along/Math.sqrt(lengthSq), z=az+dz*along/Math.sqrt(lengthSq);
      ride.position.set(x,groundHeight(x,z),z);
      ride.yaw = Math.atan2(dx,-dz);
      ride.guided = false;
      ride.distance = this.nearest(ride.position).distance;
    }
    return look;
  }
}
