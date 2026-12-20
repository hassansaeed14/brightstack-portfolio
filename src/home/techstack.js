// The homepage's tech stack (#techCanvas): one ball per tool, held together by a soft pull to the middle.
// The cursor pushes the balls aside, a click scatters them, and they roll as they move.
// index.html imports this once the section is near the screen, so three.js isn't part of the first load.
import * as THREE from '../3d/three.js';
import { TECH } from './techIcons.js';

export function startTech({ canvas: cv, tip, reduce, lite }){
  let r;
  try { r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch(e){ return; }
  r.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 2));
  r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .1, 100);
  cam.position.set(0, 0, 22);
  sc.add(new THREE.AmbientLight(0xffffff, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(-5, 7, 10); sc.add(key);
  const rimA = new THREE.DirectionalLight(0x00e5ff, .7); rimA.position.set(8, 3, -4); sc.add(rimA);
  const rimB = new THREE.DirectionalLight(0x8b5cf6, .6); rimB.position.set(-8, -4, -3); sc.add(rimB);

  // A logo drawn twice round the ball (front and back), so it shows as the ball rolls.
  function skin(t){
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#182232'); g.addColorStop(1, '#0b111b');
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    const h = parseInt(t.c.slice(1), 16), lum = (.2126 * (h >> 16) + .7152 * (h >> 8 & 255) + .0722 * (h & 255)) / 255;
    x.fillStyle = lum < .22 ? '#e9eef5' : t.c;
    const p = new Path2D(t.p), s = 4.2;
    for(const cx of [128, 384]){ x.save(); x.translate(cx - 12 * s, 128 - 12 * s); x.scale(s, s); x.fill(p); x.restore(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
  }

  const geo = new THREE.SphereGeometry(1, lite ? 32 : 48, lite ? 24 : 32);
  const balls = TECH.map((t, i) => {
    const rad = 1.05 + ((i * 7) % 5) * .09;
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: skin(t), roughness: .55, metalness: 0, clearcoat: .6, clearcoatRoughness: .35 }));
    m.scale.setScalar(rad);
    m.rotation.y = (Math.random() - .5) * .5;    // logo facing the camera to start
    const a = i * 2.4, d = 1.5 + Math.sqrt(i) * 1.6;
    const b = { m, t, r: rad, p: new THREE.Vector3(Math.cos(a) * d, Math.sin(a) * d * .7, 0), v: new THREE.Vector3() };
    if(!reduce){ b.p.y += 9 + i * .45; b.p.x *= 1.3; }              // drop in from above the first time
    m.position.copy(b.p); sc.add(m); return b;
  });

  // Pointer, on the z = 0 plane.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const ptr = new THREE.Vector3(), prev = new THREE.Vector3(); let ptrOn = false, hover = -1, sx = 0, sy = 0;
  function toPlane(e){
    const b = cv.getBoundingClientRect(); sx = e.clientX - b.left; sy = e.clientY - b.top;
    ndc.set(sx / b.width * 2 - 1, -(sy / b.height) * 2 + 1); ray.setFromCamera(ndc, cam);
    ray.ray.intersectPlane(plane, ptr);
  }
  cv.addEventListener('pointermove', e => { toPlane(e); if(!ptrOn) prev.copy(ptr); ptrOn = true; });
  cv.addEventListener('pointerleave', () => { ptrOn = false; hover = -1; tip.classList.remove('on'); });
  cv.addEventListener('pointerdown', e => {
    toPlane(e); wake();
    for(const b of balls){ const d = b.p.clone().sub(ptr); d.z = 0; const l = Math.max(.6, d.length());
      if(l < 7) b.v.addScaledVector(d.normalize(), (7 - l) * 2.4).add(new THREE.Vector3(0, 0, (Math.random() - .5) * 3)); }
  });

  function size(){ const w = cv.clientWidth, h = cv.clientHeight; if(!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h;
    // Keep the whole cluster in view on narrow screens.
    cam.position.z = cam.aspect < 1 ? 29 : 22; kx = cam.aspect < 1 ? 1.1 * 1.6 / cam.aspect : 1.1; cam.updateProjectionMatrix(); }
  let kx = 1.1;
  new ResizeObserver(size).observe(cv); size();

  let vis = false, sleeping = 0;
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if(vis) wake(); }, { rootMargin: '100px' }).observe(cv);
  function wake(){ sleeping = 0; }

  const FRONT = new THREE.Quaternion(), tmp = new THREE.Vector3(), axis = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), dt = 1 / 60;
  function step(){
    // Pointer speed, so a quick swipe hits harder than a slow one.
    const pv = ptrOn ? ptr.clone().sub(prev) : null; if(ptrOn) prev.copy(ptr);
    for(const b of balls){
      b.v.x -= b.p.x * kx * dt;
      b.v.y -= b.p.y * 1.8 * dt;
      b.v.z -= b.p.z * 3 * dt;
      if(ptrOn){ tmp.copy(b.p).sub(ptr); tmp.z *= .3; const l = tmp.length(), R = b.r + 1.5;
        if(l < R && l > 1e-4){ b.v.addScaledVector(tmp.normalize(), (R - l) * 14 * dt + Math.min(2, pv.length()) * .9); } }
      b.v.multiplyScalar(.965);
      b.p.addScaledVector(b.v, dt);
    }
    // Balls push each other apart.
    for(let k = 0; k < 2; k++) for(let i = 0; i < balls.length; i++) for(let j = i + 1; j < balls.length; j++){
      const a = balls[i], c = balls[j]; tmp.copy(c.p).sub(a.p); const l = tmp.length(), min = a.r + c.r;
      if(l < min && l > 1e-4){ tmp.divideScalar(l); const o = (min - l) * .5;
        a.p.addScaledVector(tmp, -o); c.p.addScaledVector(tmp, o);
        const rv = c.v.clone().sub(a.v).dot(tmp); if(rv < 0){ a.v.addScaledVector(tmp, rv * .55); c.v.addScaledVector(tmp, -rv * .55); } }
    }
    let energy = 0;
    for(const b of balls){
      b.m.position.copy(b.p); const sp = b.v.length(); energy += sp;
      if(sp > 1e-3){ axis.crossVectors(Z, b.v).normalize(); b.m.rotateOnWorldAxis(axis, sp * dt / b.r); }
      // Once a ball slows down it turns its logo back to face the viewer.
      if(sp < .6) b.m.quaternion.slerp(FRONT, .035 * (1 - sp / .6));
    }
    return energy;
  }

  const sel = new THREE.Vector3();
  function pick(){
    if(!ptrOn){ return -1; }
    const hits = ray.intersectObjects(balls.map(b => b.m)); return hits.length ? balls.findIndex(b => b.m === hits[0].object) : -1;
  }

  (function loop(){
    requestAnimationFrame(loop);
    if(!vis || document.hidden) return;
    if(sleeping > 120 && !ptrOn) return;     // everything at rest: stop drawing until something moves
    const e = step();
    sleeping = e < .05 && balls.every(b => b.m.quaternion.angleTo(FRONT) < .02) ? sleeping + 1 : 0;
    const h = pick();
    if(h !== hover){ hover = h; cv.style.cursor = h > -1 ? 'pointer' : '';
      if(h > -1){ tip.textContent = balls[h].t.n; tip.style.setProperty('--c', balls[h].t.c); tip.classList.add('on'); } else tip.classList.remove('on'); }
    if(hover > -1){ const b = balls[hover]; sel.copy(b.p); sel.y += b.r * 1.25; sel.project(cam);
      tip.style.transform = `translate(${(sel.x * .5 + .5) * cv.clientWidth}px, ${(-sel.y * .5 + .5) * cv.clientHeight}px) translate(-50%, -100%)`; }
    r.render(sc, cam);
  })();
}
