export function rideControls(ride, bicycle, update) {
  const keys = {
    KeyW:'go', ArrowUp:'go', KeyS:'brake', ArrowDown:'brake',
    KeyA:'left', ArrowLeft:'left', KeyD:'right', ArrowRight:'right',
    ShiftLeft:'fast', ShiftRight:'fast',
  };
  const held = new Map();
  const element = id=>document.getElementById(id);
  const vehicle = element('vehicle'), guide = element('guide');
  const speed = element('speed'), limit = element('limit'), place = element('place');
  const labels = {lake:'Tepi danau', gate:'Gerbang', warung:'Warung', masjid:'Masjid'};
  let cycling = false;

  function switchVehicle() {
    if (!bicycle) return;
    cycling = !cycling;
    vehicle.title = cycling ? 'Pakai motor' : 'Pakai sepeda';
    vehicle.setAttribute('aria-label',vehicle.title);
    vehicle.children[0].toggleAttribute('hidden',cycling);
    vehicle.children[1].toggleAttribute('hidden',!cycling);
    update();
  }
  function reset() {
    release();
    ride.reset();
    update(true);
  }
  function toggleGuide() {
    ride.toggleGuide();
    update(true);
  }
  guide.onclick = toggleGuide;
  vehicle.hidden = !bicycle;
  vehicle.onclick = switchVehicle;
  element('reset').onclick = reset;
  const actions = { KeyR:reset, KeyV:switchVehicle, KeyG:toggleGuide };
  function keyCode({code,key}) {
    if (code) return code;
    if (key==='Shift') return 'ShiftLeft';
    return key.length===1 ? 'Key'+key.toUpperCase() : key;
  }
  addEventListener('keydown',event=>{
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const code = keyCode(event);
    if (!keys[code] && !actions[code]) return;
    if (keys[code]!=='fast') event.preventDefault();
    if (event.repeat) return;
    if (keys[code]) held.set(code,keys[code]);
    else actions[code]();
  });
  addEventListener('keyup',event=>held.delete(keyCode(event)));

  // Keep separate sources so lifting a steering thumb cannot cancel throttle.
  const pads = document.querySelectorAll('.pad button');
  for (const pad of pads) {
    pad.oncontextmenu = e=>e.preventDefault();
    pad.onpointerdown = e=>{
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      held.set(e.pointerId,pad.id);
      pad.classList.add('active');
    };
    pad.onlostpointercapture = pad.onpointercancel = pad.onpointerup = e=>{
      held.delete(e.pointerId);
      pad.classList.toggle('active',[...held.values()].includes(pad.id));
    };
  }
  function release() {
    held.clear();
    for (const pad of pads) pad.classList.remove('active');
  }
  addEventListener('blur',release);
  document.addEventListener('visibilitychange',release);

  return {
    get cycling() { return cycling; },
    advance(dt) {
      const down = new Set(held.values());
      return ride.advance(dt, {
        go:down.has('go'), brake:down.has('brake'), fast:down.has('fast'),
        turn:Number(down.has('right')) - Number(down.has('left')),
      });
    },
    display() {
      const text = String(Math.round(Math.abs(ride.speed)*3.6));
      const location = ride.course.place?.(ride.position) ?? labels[ride.zone?.id] ?? 'Lakesville';
      if (speed.textContent!==text) speed.textContent = text;
      if (limit.textContent!==String(ride.limit)) limit.textContent = ride.limit;
      if (place.textContent!==location) place.textContent = location;
      if (guide.getAttribute('aria-pressed')!==String(ride.guided)) guide.setAttribute('aria-pressed',ride.guided);
    },
  };
}
