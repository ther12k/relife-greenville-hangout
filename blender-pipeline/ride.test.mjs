import { test } from 'node:test';
import assert from 'node:assert/strict';
import track from '../track.json' with { type:'json' };
import { Course, Ride } from './ride.js';

const course = new Course(track);
const forward = { go:true, turn:0 };

test('sampled distance, both edges, seam and reverse wrap',()=>{
  assert.ok(Math.abs(course.length-track.route.lengthM)<.005);
  assert.equal(course.rows.length,track.route.centerline.length-1);
  for (const {distance,left,right,segment} of course.rows) {
    assert.ok(Math.abs(left.distanceTo(right)-track.route.widthM)<1e-8);
    assert.ok(course.point(distance).distanceTo(segment.start)<1e-8);
    assert.ok(segment.distance()<=track.route.sampleSpacingMaxM);
    const middle = segment.getCenter(left.clone());
    const projection = course.nearest(middle);
    assert.ok(course.point(projection.distance).distanceTo(middle)<1e-8);
  }
  assert.deepEqual(course.point(course.length).toArray(),track.spawn.position);
  assert.deepEqual(course.point(-.25).toArray(),[-2.85,0,23.25]);
});

test('one full cruise passes the west gate and wraps with no stops',()=>{
  const ride = new Ride(course);
  let previous = 0, max = 0;
  const zones = new Set();
  for (let i=1;i<=5000;i++) {
    ride.advance(1/60,forward);
    assert.equal(ride.blocked,null);
    assert.ok(ride.speed>0 && ride.speed*3.6<=ride.limit+.0001);
    if (ride.zone) zones.add(ride.zone.id);
    if (Math.abs(ride.position.z)<2.36 && ride.distance<30) assert.equal(ride.position.x,-2.85);
    max = Math.max(max,ride.speed*3.6);
    if (ride.distance<previous) {
      assert.equal(max,12);
      assert.deepEqual([...zones],['lake','gate','warung','masjid']);
      assert.ok(i/60>74 && i/60<78);
      return;
    }
    previous = ride.distance;
  }
  assert.fail('Loop did not wrap');
});

test('free steering respects crossings across the street, but not along the green return',()=>{
  const ride = new Ride(course);
  ride.toggleGuide();
  ride.position.x = 2.85;
  let max = 0;
  for (let i=0;i<1100;i++) {
    ride.advance(1/40,{...forward,fast:true});
    assert.equal(ride.blocked,null);
    const slow = track.ride.slowZones.some(({fromM,toM})=>ride.distance>=fromM && ride.distance<=toM);
    assert.equal(ride.limit,slow ? 6 : 15);
    assert.ok(ride.speed*3.6<=ride.limit+.0001);
    max = Math.max(max,ride.speed*3.6);
  }
  assert.ok(ride.position.z< -30 && Math.abs(max-15)<.0001);
  assert.equal(course.zone(course.point(130),130,false),undefined);
});

test('a long input cannot tunnel through a blocker; braking in free mode backs out',()=>{
  const ride = new Ride(course);
  ride.advance(Math.PI/2/1.35,{turn:1});
  ride.advance(8,forward);
  assert.equal(ride.blocked,'verge');
  assert.equal(ride.speed,0);
  assert.ok(ride.position.x>4 && ride.position.x<track.sceneContext.street.xMax-.95);
  ride.advance(1,{brake:true,turn:0});
  assert.ok(ride.speed<0 && ride.position.x<3.5);
  ride.toggleGuide();
  assert.equal(ride.guided,true);
  assert.equal(ride.position.x,-2.85);
  ride.advance(2,forward);
  ride.advance(1,{brake:true,turn:0});
  assert.equal(ride.speed,0);
  ride.reset();
  assert.deepEqual(ride.position.toArray(),track.spawn.position);
});
