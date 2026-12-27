import { test } from 'node:test';
import assert from 'node:assert/strict';
import reference from '../track-v2.json' with { type:'json' };
import { Ride } from './ride.js';
import { EstateCourse, destinations, groundHeight, sites, pond } from './layout-v2.js';

const course = new EstateCourse(reference);
const forward = {go:true,turn:0};

test('all OSM vertices retained, separately measured plan and surface lengths, continuous grade',()=>{
  assert.ok(Math.abs(course.horizontal-reference.route.horizontalLengthM)<.01);
  assert.ok(course.length>course.horizontal && course.length-course.horizontal<1);
  for (const [i,{localXZ:[x,z]}] of reference.route.waypoints.entries()) {
    const p=course.point(course.stations[i] ?? course.length);
    assert.ok(Math.hypot(x-p.x,z-p.z)<1e-8);
    assert.ok(Math.abs(p.y-groundHeight(x,z))<1e-8);
  }
  let peak=0, grade=0;
  for (const {segment:s,left,right} of course.rows) {
    const {x,y,z} = s.delta(left.clone());
    peak=Math.max(peak,s.start.y);
    grade=Math.max(grade,Math.abs(y)/Math.hypot(x,z));
    assert.ok(Math.abs(left.distanceTo(right)-2.2)<1e-8);
  }
  assert.ok(peak>4 && peak<5 && grade<.09);
  assert.ok(course.point(180).y<1);
  console.log({horizontal:course.horizontal,surface:course.length,peak,grade});
});

test('every street joins the connected network and each starting point is rideable',()=>{
  const open=new Set([course.roads[0]]);
  for (const street of open) {
    for (const other of course.roads) {
      if (other.points.some(([x,z])=>street.points.some(([a,b])=>Math.hypot(a-x,b-z)<.01))) open.add(other);
    }
  }
  assert.equal(open.size,course.roads.length);
  const ride=new Ride(course);
  for (const key of Object.keys(destinations)) {
    course.startAt(ride,key);
    assert.equal(course.obstruction(ride.position,ride.yaw),null,key);
    ride.advance(1,forward);
    assert.equal(ride.blocked,null,key);
    assert.ok(ride.speed>0);
  }
  assert.ok(course.verge(pond.x,pond.z)>10);
  assert.ok(course.verge(...sites.mosque)>10);
});

for (const fast of [false,true]) test(`clockwise circuit at ${fast?15:12} km/h with crossing caps`,()=>{
  const ride=new Ride(course);
  let previous=0,top=0;
  const zones=new Set();
  for (let i=1;i<=10800;i++) {
    ride.advance(1/60,{...forward,fast});
    const speed=ride.speed*3.6;
    assert.equal(ride.blocked,null);
    assert.ok(speed>0 && speed<=ride.limit+.0001);
    if (ride.zone) {
      zones.add(ride.zone.id);
      assert.ok(speed<=6.0001);
    }
    top=Math.max(top,speed);
    if (ride.distance<previous) {
      assert.deepEqual([...zones],['lake','fork']);
      assert.ok(Math.abs(top-(fast?15:12))<1e-6);
      console.log({seconds:i/60,top});
      return;
    }
    previous=ride.distance;
  }
  assert.fail('failed to close');
});

test('free ride climbs, stops at the verge, reverses and rejoins at rest',()=>{
  const ride=new Ride(course);
  ride.advance(11,forward);
  ride.advance(.74,{turn:1});
  ride.advance(6,forward);
  assert.equal(ride.blocked,'verge');
  assert.equal(ride.speed,0);
  assert.equal(ride.position.y,groundHeight(ride.position.x,ride.position.z));
  ride.advance(1,{turn:0,brake:true});
  assert.ok(ride.speed<0);
  const nearest=course.nearest(ride.position);
  ride.toggleGuide();
  assert.ok(ride.guided && !ride.speed && !ride.blocked);
  assert.ok(ride.position.distanceTo(course.point(nearest.distance))<1e-7);
});
