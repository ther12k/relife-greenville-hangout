import { Box3, Line3, MathUtils, Vector3 } from '../hangout-astra/lib/three.module.min.js';

const { clamp, euclideanModulo } = MathUtils;

export class Course {
  constructor(data) {
    this.data = data;
    this.halfWidth = data.route.widthM / 2;
    const points = data.route.centerline.map(p => new Vector3(...p));
    this.length = 0;
    this.rows = points.slice(0, -1).map((p, i) => {
      const segment = new Line3(p, points[i + 1]);
      const distance = this.length;
      this.length += segment.distance();
      const tangent = points[i + 1].clone().sub(points[i ? i - 1 : points.length - 2]).normalize();
      const offset = new Vector3(-tangent.z, 0, tangent.x).normalize().multiplyScalar(this.halfWidth);
      return { segment, distance, left:p.clone().sub(offset), right:p.clone().add(offset) };
    });
    this.zones = data.ride.slowZones.map(zone => ({
      ...zone, north:this.point(zone.toM).z, south:this.point(zone.fromM).z,
    }));
    this.obstacles = [];
    // Only the original straight street has a rectangular canal and centre kiosk.
    if (!data.sceneContext) return;
    const { water, gateKioskBoundsXZ:[min, max] } = data.sceneContext;
    this.block('lake', water.xMin, water.zMin, Infinity, Infinity);
    this.block('kiosk', ...min, ...max);
  }

  wrap(distance) {
    return euclideanModulo(distance, this.length);
  }

  point(distance) {
    const d = this.wrap(distance);
    let lo = 0, hi = this.rows.length;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.rows[mid].distance <= d) lo = mid;
      else hi = mid;
    }
    const { segment, distance:start } = this.rows[lo];
    return segment.at((d - start) / ((this.rows[hi]?.distance ?? this.length) - start), new Vector3());
  }

  heading(distance) {
    const dir = this.point(distance + .46).sub(this.point(distance - .46));
    return Math.atan2(dir.x, -dir.z);
  }

  nearest(p) {
    let best = Infinity, distance = 0;
    const hit = new Vector3();
    for (const { segment, distance:start } of this.rows) {
      segment.closestPointToPoint(p, true, hit);
      const squared = hit.distanceToSquared(p);
      if (squared < best) {
        best = squared;
        distance = start + segment.start.distanceTo(hit);
      }
    }
    return { distance:this.wrap(distance), offset:Math.sqrt(best) };
  }

  block(name, x0, z0, x1, z1, height = 3) {
    const box = new Box3(new Vector3(x0, -1, z0), new Vector3(x1, height, z1));
    this.obstacles.push({ name, box });
  }

  // The whole vehicle, including the nose and rear wheel, must stay on paving.
  obstruction(position, yaw) {
    const { xMin, xMax } = this.data.sceneContext.street;
    const radius = .41;
    const p = new Vector3();
    for (const along of [0, .56, -.56]) {
      p.set(position.x + Math.sin(yaw)*along, 0, position.z - Math.cos(yaw)*along);
      for (const { name, box } of this.obstacles) {
        if (box.distanceToPoint(p) < radius) return name;
      }
      const road = p.x >= xMin+radius && p.x <= xMax-radius && p.z >= -90+radius && p.z <= 54-radius;
      if (!road && this.nearest(p).offset > this.halfWidth-radius) return 'verge';
    }
    return null;
  }

  // All four crossings span the street, including the other gate opening.
  zone(p, distance, guided) {
    if (guided) return this.zones.find(z => distance >= z.fromM && distance <= z.toM);
    const { xMin, xMax } = this.data.sceneContext.street;
    if (p.x >= xMin && p.x <= xMax) return this.zones.find(z => p.z >= z.north && p.z <= z.south);
  }
}

export class Ride {
  constructor(course) {
    this.course = course;
    this.reset();
  }

  reset() {
    const { position, headingXZ, distanceM } = this.course.data.spawn;
    this.position = new Vector3(...position);
    this.yaw = Math.atan2(headingXZ[0], -headingXZ[1]);
    this.distance = distanceM;
    this.guided = true;
    this.speed = 0;
    this.blocked = null;
  }

  toggleGuide() {
    if (!this.guided) {
      this.distance = this.course.nearest(this.position).distance;
      this.position = this.course.point(this.distance);
      this.yaw = this.course.heading(this.distance);
      this.speed = 0;
      this.blocked = null;
    }
    this.guided = !this.guided;
  }

  get zone() {
    return this.course.zone(this.position, this.distance, this.guided);
  }

  get limit() {
    return this.zone?.targetSpeedKmh ?? this.course.data.ride.maximumSpeedKmh;
  }

  advance(seconds, controls) {
    if (!this.speed && !controls.turn && !controls.go && !controls.brake) return false;
    // Bound each collision sweep and check the limit again on the far side of a zone boundary.
    const steps = Math.ceil(seconds * 60);
    for (let i = 0; i < steps; i++) this.step(seconds / steps, controls);
    return steps > 0;
  }

  step(dt, { go, brake, turn, fast }) {
    const course = this.course;
    if (turn) this.guided = false;
    const cruise = course.data.ride.defaultTargetSpeedKmh;
    const target = brake ? (this.guided || go ? 0 : -4) : go ? Math.min(this.limit, fast ? Infinity : cruise) : 0;
    const accel = brake || this.speed*target < 0 ? 4 : go ? 2.1 : 1.65;
    this.speed += clamp(target/3.6 - this.speed, -accel*dt, accel*dt);
    this.speed = Math.min(this.speed, this.limit/3.6);
    const distance = course.wrap(this.distance + this.speed*dt);
    const yaw = this.guided ? course.heading(distance) : this.yaw + turn*1.35*dt;
    const next = this.guided ? course.point(distance) : this.position.clone().addScaledVector(
      new Vector3(Math.sin(yaw), 0, -Math.cos(yaw)), this.speed*dt);
    if (!this.guided && course.groundHeight) next.y = course.groundHeight(next.x, next.z);
    this.blocked = course.obstruction(next, yaw);
    if (this.blocked) {
      this.speed = 0;
      if (!this.guided && !course.obstruction(this.position, yaw)) this.yaw = yaw;
      return;
    }
    this.position = next;
    this.yaw = yaw;
    this.distance = this.guided ? distance : course.nearest(next).distance;
    this.speed = Math.min(this.speed, this.limit/3.6);
  }
}
