import { useEffect, useRef } from "react";
import * as THREE from "three";

// A slow 3D scene behind the whole home page: graphite plates shaped like the BrightStack layers
// drift through a dark, foggy space with soft studio reflections and fine dust. The camera eases
// toward the pointer and glides down as the page scrolls. It renders at a low resolution, stops
// while the tab is hidden, and moves at half speed for visitors who ask for reduced motion.

function plateShape(r: number, c: { bl: number; tl: number; tr: number; br: number }, hole: boolean) {
  const s = hole ? new THREE.Path() : new THREE.Shape();
  const { bl, tl, tr, br } = c;
  if (hole) {
    s.moveTo(-r + bl, -r);
    s.absarc(-r + bl, -r + bl, bl, Math.PI * 1.5, Math.PI, true);
    s.lineTo(-r, r - tl);
    s.absarc(-r + tl, r - tl, tl, Math.PI, Math.PI / 2, true);
    s.lineTo(r - tr, r);
    s.absarc(r - tr, r - tr, tr, Math.PI / 2, 0, true);
    s.lineTo(r, -r + br);
    s.absarc(r - br, -r + br, br, 0, -Math.PI / 2, true);
    s.lineTo(-r + bl, -r);
  } else {
    s.moveTo(-r + bl, -r);
    s.lineTo(r - br, -r);
    s.absarc(r - br, -r + br, br, -Math.PI / 2, 0, false);
    s.lineTo(r, r - tr);
    s.absarc(r - tr, r - tr, tr, 0, Math.PI / 2, false);
    s.lineTo(-r + tl, r);
    s.absarc(-r + tl, r - tl, tl, Math.PI / 2, Math.PI, false);
    s.lineTo(-r, -r + bl);
    s.absarc(-r + bl, -r + bl, bl, Math.PI, Math.PI * 1.5, false);
  }
  return s;
}

export default function Background3D() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 760;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1 : 1.25));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b0c0e, 0.06);
    const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    cam.position.set(0, 0, 9);

    // Studio reflections: a few bright soft panels around a dark room.
    const pm = new THREE.PMREMGenerator(renderer);
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x0b0c0e);
    const panel = (c: string, k: number, w: number, h: number, p: [number, number, number]) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.set(...p);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    panel("#ffffff", 4, 12, 2.4, [-2, 9, 4]);
    panel("#e6e8ec", 2.6, 3, 10, [-9, 2, 3]);
    panel("#c9cdd3", 2.2, 5, 8, [9, 1, -2]);
    panel("#6d727a", 0.8, 12, 12, [0, -8, 2]);
    const envRT = pm.fromScene(env, 0.04);
    pm.dispose();
    scene.environment = envRT.texture;

    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(4, 6, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xc9cdd3, 0.9);
    rim.position.set(-6, -2, -4);
    scene.add(rim);

    // One plate geometry, many copies.
    const outer = plateShape(1.08, { bl: 0.14, tl: 0.28, tr: 0.98, br: 0.28 }, false) as THREE.Shape;
    outer.holes.push(plateShape(0.69, { bl: 0.06, tl: 0.13, tr: 0.6, br: 0.13 }, true));
    const geo = new THREE.ExtrudeGeometry(outer, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 3,
      curveSegments: 20,
    });
    geo.center();
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xa3a9b1,
      metalness: 0.95,
      roughness: 0.22,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.2,
    });
    const COUNT = small ? 14 : 30;
    const plates = new THREE.InstancedMesh(geo, mat, COUNT);
    scene.add(plates);
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const items = Array.from({ length: COUNT }, (_, i) => {
      // Keep the middle of the screen clear so the text stays easy to read.
      const side = i % 2 ? 1 : -1;
      return {
        p: new THREE.Vector3(side * rnd(4, 11), rnd(-14, 6), rnd(-16, -3)),
        r: new THREE.Euler(rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28)),
        spin: new THREE.Vector3(rnd(-0.3, 0.3), rnd(-0.4, 0.4), rnd(-0.2, 0.2)),
        rise: rnd(0.25, 0.55),
        s: rnd(0.4, 0.95),
      };
    });

    // Fine dust that catches the light.
    const DUST = small ? 220 : 520;
    const dpos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) dpos.set([rnd(-14, 14), rnd(-16, 10), rnd(-18, 4)], i * 3);
    const dgeo = new THREE.BufferGeometry();
    dgeo.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
    const dust = new THREE.Points(
      dgeo,
      new THREE.PointsMaterial({ color: 0xdfe2e6, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    scene.add(dust);

    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const sv = new THREE.Vector3();
    const place = () => {
      items.forEach((it, i) => {
        q.setFromEuler(it.r);
        sv.setScalar(it.s);
        m4.compose(it.p, q, sv);
        plates.setMatrixAt(i, m4);
      });
      plates.instanceMatrix.needsUpdate = true;
    };

    const fit = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    fit();
    window.addEventListener("resize", fit);

    let mx = 0;
    let my = 0;
    let cx = 0;
    let cy = 0;
    const onMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) {
        last = now;
        return;
      }
      // Slower, but still moving, when the system asks for reduced motion.
      const dt = Math.min(0.05, (now - last) / 1000) * (reduced ? 0.5 : 1);
      last = now;
      items.forEach((it) => {
        it.r.x += it.spin.x * dt;
        it.r.y += it.spin.y * dt;
        it.r.z += it.spin.z * dt;
        it.p.y += it.rise * dt;
        if (it.p.y > 8) it.p.y = -16;
      });
      place();
      dust.rotation.y += dt * 0.03;
      dust.position.y = (dust.position.y + dt * 0.25) % 6;
      const scroll = window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      cx += (mx * 0.6 - cx) * 0.03;
      cy += (-my * 0.4 - scroll * 5 - cy) * 0.03;
      cam.position.set(cx, cy, 9);
      cam.lookAt(cx * 0.3, cy * 0.9, 0);
      renderer.render(scene, cam);
    };

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
      window.removeEventListener("pointermove", onMove);
      geo.dispose();
      mat.dispose();
      dgeo.dispose();
      envRT.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={host}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 [&>canvas]:block [&>canvas]:size-full"
    />
  );
}
