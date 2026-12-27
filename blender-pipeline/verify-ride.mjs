// Invoked by shot.mjs --ride. Only the simulation clock is stepped; no pose overrides.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

async function auditCourse() {
  const { course, ribbon, sidewalks, curb, ties } = window.__rideTest;
  const { Raycaster, Vector3 } = await import('../hangout-astra/lib/three.module.min.js');
  const { Ride } = await import('./ride.js');
  const ray = new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const issues = [], heights = [];
  const sidewalkHeight = p => {
    ray.ray.origin.copy(p).y = 1;
    return ray.intersectObjects(sidewalks,false)[0]?.point.y;
  };
  for (const {left,right} of course.rows) {
    for (const point of [left,right]) {
      if (course.obstacles.some(({box})=>box.containsPoint(point))) issues.push(['obstacle',point]);
      if (point.x < -7.4 || point.x > -5.08) continue;
      const h = sidewalkHeight(point);
      heights.push(h);
      if (Math.abs(h ?? 1) > .001) issues.push(['raised sidewalk',point]);
      if (curb.some(([x,,z,,w,,d])=>Math.abs(x-point.x)<w/2 && Math.abs(z-point.z)<d/2))
        issues.push(['unbroken curb',point]);
    }
  }
  for (const {crossingZ:z} of course.data.stops) {
    for (const sign of [-1,1]) {
      const low = sidewalkHeight(new Vector3(sign*5.081,0,z));
      const high = sidewalkHeight(new Vector3(sign*6.15,0,z));
      if (!(low < .001 && Math.abs(high-.078)<.001)) issues.push(['ramp',sign,z,low,high]);
      if (curb.some(([x,,cz])=>Math.abs(x-sign*5.12)<.1 && Math.abs(cz-z)<1.3))
        issues.push(['crossing curb',sign,z]);
    }
  }
  const rider = new Ride(course);
  let previous = 0, elapsed = 0, max = 0;
  const peaks = {};
  for (let i=1;i<=6000;i++) {
    rider.advance(1/60,{go:true,fast:true,turn:0});
    max = Math.max(max,rider.speed*3.6);
    if (rider.blocked || rider.speed*3.6>rider.limit+.0001) {
      issues.push(['ride',rider.distance,rider.blocked,rider.speed*3.6]);
      break;
    }
    const id = rider.zone?.id;
    if (id) peaks[id] = Math.max(peaks[id] ?? 0,rider.speed*3.6);
    if (rider.distance<previous) { elapsed=i/60; break; }
    previous = rider.distance;
  }
  const collisions = [[0,0],[9,11],[-12.5,-11],[14.45,-3.09],[12.22,-26],[4.17,5.46]]
    .map(([x,z])=>course.obstruction(new Vector3(x,0,z),0));
  return { lengthM:course.length, edgeSamples:course.rows.length*2, sidewalkSamples:heights.length,
    ties, ribbonTriangles:ribbon.geometry.index.count/3, collisions, maxKmh:+max.toFixed(4), peaks,
    secondsAtMaxInput:elapsed, issues };
}

export async function verifyRide(page, { mobile, motorOnly, inspectPixels, dir }) {
  const output = join(dir,'ride-proof');
  await mkdir(output,{recursive:true});
  const frames = {};
  const metrics = ()=>page.evaluate(()=>window.__metrics);
  const state = async ()=>(await metrics()).ride;
  const until = fn=>page.waitForFunction(fn);
  const advance = async seconds=>{
    const frame = await page.evaluate(dt=>{
      const before = window.__metrics.frame;
      window.__rideTest.advance(dt);
      return before;
    },seconds);
    await page.waitForFunction(n=>window.__metrics.frame>n,frame);
    return state();
  };
  const {width,height} = page.viewportSize();
  const look = async (pan,tilt=0)=>{
    const before = (await metrics()).view;
    await page.mouse.move(width*.76,height*.42);
    await page.mouse.down();
    await page.mouse.move(width*(.76-pan/4),height*(.42+tilt));
    await page.mouse.up();
    await page.waitForFunction(v=>window.__metrics.view>v,before);
  };
  const save = async name=>{
    const info = await metrics();
    const png = await page.screenshot({path:join(output,name+'.png')});
    const pixels = await inspectPixels(page);
    assert.ok(pixels.deviation>12 && pixels.clippedPct<3 && info.calls && info.tris,`Bad frame: ${name}`);
    if (Object.keys(frames).length) assert.ok(pixels.changedPct>2,`Static canvas: ${name}`);
    assert.equal(info.camera[1],1.71);
    assert.equal(info.ride.blocked,null);
    assert.ok(info.ride.speed<=info.ride.limit+.001);
    const sha256 = createHash('sha256').update(png).digest('hex');
    assert.ok(!Object.values(frames).some(other=>other.sha256===sha256));
    frames[name] = {...info,...pixels,sha256};
    console.log(name, JSON.stringify(frames[name]));
  };

  const spawn = await state();
  assert.deepEqual(spawn.position,[-2.85,0,23]);
  assert.equal(spawn.vehicle,'motorbike');
  assert.equal(spawn.bicycleAvailable,!motorOnly && existsSync(join(dir,'bicycle.glb')));
  assert.equal(await page.locator('#vehicle').isVisible(),spawn.bicycleAvailable);
  assert.ok(await page.evaluate(()=>document.querySelector('#meter').getBoundingClientRect().right <
    document.querySelector('#actions').getBoundingClientRect().left));

  if (motorOnly) {
    await page.keyboard.press('v');
    await page.keyboard.down('w');
    const after = await advance(1);
    assert.equal(after.vehicle,'motorbike');
    assert.ok(after.distance>1);
    await page.keyboard.up('w');
    return {after};
  }
  if (mobile) {
    await save('mobile-spawn');
    const cdp = await page.context().newCDPSession(page);
    const point = async (button,id)=>{
      const box = await page.locator('#'+button).boundingBox();
      assert.ok(box && box.width>=44 && box.y+box.height<=height);
      return {x:box.x+box.width/2,y:box.y+box.height/2,id};
    };
    const go = await point('go',1), right = await point('right',2);
    const touch = (type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    await touch('touchStart',go);
    const moving = await advance(1.6);
    assert.ok(moving.distance>2.5);
    await touch('touchStart',go,right);
    const steered = await advance(.28);
    assert.ok(!steered.guided && steered.position[0]>spawn.position[0] && steered.heading>0);
    await touch('touchEnd');
    await save('mobile-turn');
    await touch('touchStart',await point('brake',3));
    const braking = await advance(.5);
    assert.ok(braking.speed<steered.speed);
    await touch('touchEnd');
    await page.locator('#reset').tap();
    await until(()=>window.__metrics.ride.distance===0);
    if (spawn.bicycleAvailable) {
      await page.locator('#vehicle').tap();
      await until(()=>window.__metrics.ride.vehicle==='bicycle');
    }
    return {frames,moving,braking,afterReset:await state()};
  }

  await save('spawn');
  const audit = await page.evaluate(auditCourse);
  console.log('Course',JSON.stringify(audit));
  assert.deepEqual(audit.issues,[]);
  assert.ok(audit.secondsAtMaxInput>0 && audit.ties.length===2 && audit.sidewalkSamples>0);
  assert.deepEqual(audit.collisions,['kiosk','lake','building','building','building','parked scooter']);
  assert.equal(audit.maxKmh,15);
  assert.deepEqual(audit.peaks,{gate:6,warung:6,masjid:6,lake:6});
  await page.keyboard.down('w');
  assert.equal((await advance(5.3)).zone,'lake');
  await look(1.62);
  await save('lake');
  assert.equal((await advance(2.95)).zone,'gate');
  await look(-1.25,.03);
  await save('gate');
  const throughGate = await advance(2.92);
  assert.ok(Math.abs(throughGate.position[2])<.1 && throughGate.position[0]===-2.85);
  assert.equal((await advance(3.6)).zone,'warung');
  await look(1.58,-.03);
  await save('warung');
  await page.mouse.dblclick(width*.5,height*.45);
  assert.equal((await advance(6.2)).zone,'masjid');
  if (spawn.bicycleAvailable) {
    await page.keyboard.press('v');
    await until(()=>window.__metrics.ride.vehicle==='bicycle');
  }
  await advance(9.98);
  await save('north-bend');
  await advance(11.8);
  await save('return');
  await advance(28.15);
  await save('south-bend');
  const wrapped = await advance(5.6);
  assert.ok(wrapped.distance<.5 && wrapped.speed===12 && !wrapped.blocked);
  await page.keyboard.up('w');
  await page.keyboard.press('r');
  await until(()=>window.__metrics.ride.distance===0);
  await page.keyboard.down('ArrowRight');
  await advance(.287);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowUp');
  const free = await advance(7.5);
  assert.ok(!free.guided && free.position[0]>3 && free.limit===6);
  await look(.58);
  await save('warung-approach');
  const blocked = await advance(2);
  assert.equal(blocked.blocked,'parked scooter');
  assert.equal(blocked.speed,0);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('g');
  await until(()=>window.__metrics.ride.guided);
  return {frames,audit,throughGate,wrapped,blocked,rejoined:await state()};
}
