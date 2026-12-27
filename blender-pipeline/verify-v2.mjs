import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

async function auditPaving() {
  const { course, roads } = window.__rideTest;
  const { Raycaster,Vector3 } = await import('../hangout-astra/lib/three.module.min.js');
  const ray = new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const misses = [], collisions = [];
  let maxError=0, samples=0;
  for (const { segment,left,right,distance } of course.rows) {
    for (const p of [segment.start,left,right]) {
      ray.ray.origin.copy(p).y+=1;
      const hit = ray.intersectObject(roads[0],false)[0];
      samples++;
      if (hit) maxError=Math.max(maxError,Math.abs(hit.point.y-course.groundHeight(p.x,p.z)));
      else misses.push(distance);
      const blocked = course.obstruction(p,course.heading(distance));
      if (blocked) collisions.push({distance,blocked});
    }
  }
  return {samples,misses,collisions,maxError,roads:roads.length};
}

export async function verifyEstate(page,{mobile,inspectPixels,dir,quick}) {
  const output=join(dir,'proof-v2');
  await mkdir(output,{recursive:true});
  const frames={};
  const metrics=()=>page.evaluate(()=>window.__metrics);
  const state=async()=>(await metrics()).ride;
  const updated=async action=>{
    const frame=(await metrics()).frame;
    await action();
    await page.waitForFunction(n=>window.__metrics.frame>n,frame);
    return state();
  };
  const step=seconds=>updated(()=>page.evaluate(dt=>window.__rideTest.advance(dt),seconds));
  const press=key=>updated(()=>page.keyboard.press(key));
  const click=selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
  const visit=async key=>{
    await click('#map');
    return updated(()=>click(`[data-site="${key}"]`));
  };
  const save=async name=>{
    const info=await metrics();
    const png=await page.screenshot({path:join(output,name+'.png')});
    const pixels=await inspectPixels(page);
    assert.ok(pixels.deviation>12 && pixels.clippedPct<3 && info.calls && info.tris,`${name}: invalid canvas`);
    if (Object.keys(frames).length) assert.ok(pixels.changedPct>2,`${name}: static canvas`);
    assert.equal(info.ride.blocked,null);
    assert.ok(info.ride.speed<=info.ride.limit+.001);
    const sha256=createHash('sha256').update(png).digest('hex');
    frames[name]={...info,...pixels,sha256};
    console.log(name,info.calls,info.tris,pixels.mean,pixels.deviation,pixels.changedPct);
  };
  const spawn=await state();
  assert.deepEqual(spawn.position,[0,0,0]);
  assert.equal(spawn.vehicle,'motorbike');
  assert.ok(spawn.guided && Math.abs(spawn.horizontal-516.01)<.01);
  assert.ok(await page.evaluate(()=>document.querySelector('#meter').getBoundingClientRect().right <
    document.querySelector('#actions').getBoundingClientRect().left));
  if (mobile) {
    await save('mobile-spawn');
    const cdp=await page.context().newCDPSession(page);
    const point=async(id,selector)=>{
      const b=await page.locator(selector).boundingBox();
      assert.ok(b && b.width>=44 && b.height>=44 && b.y+b.height<=page.viewportSize().height);
      return {id,x:b.x+b.width/2,y:b.y+b.height/2};
    };
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    const go=await point(1,'#go'), right=await point(2,'#right');
    await touch('touchStart',go);
    const moving=await step(1.6);
    assert.ok(moving.distance>2.5 && moving.guided);
    await touch('touchStart',go,right);
    const turn=await step(.35);
    await touch('touchEnd');
    assert.ok(!turn.guided && turn.heading>moving.heading && turn.position[1]>0);
    await touch('touchStart',await point(3,'#brake'));
    const braked=await step(.5);
    await touch('touchEnd');
    assert.ok(braked.speed<turn.speed);
    assert.equal((await updated(()=>click('#reset'))).distance,0);
    assert.equal((await updated(()=>click('#vehicle'))).vehicle,'bicycle');
    await visit('lakesville');
    await save('mobile-lakesville');
    return {frames,moving,turn,braked};
  }

  await save('spawn');
  const paving=await page.evaluate(auditPaving);
  console.log('Paving',JSON.stringify(paving).slice(0,400));
  assert.deepEqual(paving.collisions,[]);
  assert.ok(!paving.misses.length && paving.maxError<.01);
  await page.keyboard.down('w');
  const uphill=await step(28);
  assert.ok(uphill.position[1]>4 && uphill.speed===12);
  await save('rise');
  const change=await press('v');
  assert.equal(change.vehicle,'bicycle');
  assert.deepEqual(change.position,uphill.position);
  const bend=await step(25);
  assert.ok(bend.distance>173 && bend.position[1]<1);
  await save('north-bend');
  const before=await step(110.8);
  const wrapped=await step(.3);
  await page.keyboard.up('w');
  assert.ok(before.distance>515 && wrapped.distance<1 && wrapped.guided && !wrapped.blocked);
  for (const key of ['lake','mosque','monument','lakesville']) {
    await visit(key);
    await save(key);
  }
  await page.keyboard.down('ArrowUp');
  const throughGate=await step(8);
  await page.keyboard.up('ArrowUp');
  assert.ok(!throughGate.guided && !throughGate.blocked && throughGate.position[0]>157.8);
  assert.equal(throughGate.zone,'gate');
  assert.equal(throughGate.speed,6);
  const rejoined=await press('g');
  assert.ok(rejoined.guided && !rejoined.speed && rejoined.distance>255 && rejoined.distance<292);
  if (!quick) {
    await press('v');
    for (const key of ['houses','gallery','school','court','flowerville']) {
      await visit(key);
      await save(key);
    }
    await click('#map');
    await page.screenshot({path:join(output,'map.png')});
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({state:'hidden'});
    const reset=await press('r');
    assert.deepEqual(reset.position,spawn.position);
    await page.mouse.move(750,330);
    await page.mouse.down();
    await updated(()=>page.mouse.move(610,320));
    await page.mouse.up();
    assert.ok((await metrics()).view>0);
    assert.notDeepEqual((await metrics()).camera,frames.spawn.camera);
  }
  return {frames,paving,before,wrapped,throughGate,rejoined};
}
