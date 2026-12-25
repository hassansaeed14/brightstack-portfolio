import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import mark from "/brightstack-mark.png?url";

/**
 * Builds a single hollow BrightStack "B-ring" shape in 2D:
 * A square rotated 45° with a crisp left spine, subtly rounded top/bottom peaks,
 * and a wide semicircular right curve, matching the exact geometry of the
 * BrightStack studio mark on the business card.
 */
function createRoundedCornerPath(
  halfSize: number,
  radii: { bl: number; tl: number; tr: number; br: number },
  isHole = false,
) {
  const s = halfSize;
  const path = isHole ? new THREE.Path() : new THREE.Shape();

  // Four corners in local square coordinates before 45° rotation:
  // bl (-s, -s) -> projects to LEFT spine
  // tl (-s, +s) -> projects to TOP peak
  // tr (+s, +s) -> projects to RIGHT wide "B" arc
  // br (+s, -s) -> projects to BOTTOM peak
  const { bl, tl, tr, br } = radii;

  if (!isHole) {
    // Counter-clockwise outer contour
    path.moveTo(-s + bl, -s);
    path.lineTo(s - br, -s);
    path.absarc(s - br, -s + br, br, -Math.PI / 2, 0, false);
    path.lineTo(s, s - tr);
    path.absarc(s - tr, s - tr, tr, 0, Math.PI / 2, false);
    path.lineTo(-s + tl, s);
    path.absarc(-s + tl, s - tl, tl, Math.PI / 2, Math.PI, false);
    path.lineTo(-s, -s + bl);
    path.absarc(-s + bl, -s + bl, bl, Math.PI, (Math.PI * 3) / 2, false);
  } else {
    // Clockwise inner hole contour
    path.moveTo(-s + bl, -s);
    path.absarc(-s + bl, -s + bl, bl, (Math.PI * 3) / 2, Math.PI, true);
    path.lineTo(-s, s - tl);
    path.absarc(-s + tl, s - tl, tl, Math.PI, Math.PI / 2, true);
    path.lineTo(s - tr, s);
    path.absarc(s - tr, s - tr, tr, Math.PI / 2, 0, true);
    path.lineTo(s, -s + br);
    path.absarc(s - br, -s + br, br, 0, -Math.PI / 2, true);
    path.lineTo(-s + bl, -s);
  }

  return path;
}

function createBrightStackRingGeometry() {
  const outer = createRoundedCornerPath(
    1.08,
    { bl: 0.14, tl: 0.28, tr: 0.98, br: 0.28 },
    false,
  ) as THREE.Shape;

  const hole = createRoundedCornerPath(0.69, { bl: 0.06, tl: 0.13, tr: 0.6, br: 0.13 }, true);
  outer.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(outer, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.038,
    bevelSize: 0.034,
    bevelOffset: 0,
    bevelSegments: 6,
    curveSegments: 56,
  });

  // Center depth along Z, then rotate into horizontal XZ plane and orient +45°
  // so the sharp spine sits on the left and the semicircular "B" belly faces right.
  geometry.translate(0, 0, -0.085);
  geometry.rotateZ(-Math.PI / 4);
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Generates a subtle procedural brushed-metal roughness map so the metallic
 * faces catch crisp linear anisotropic highlights like machined aluminum/platinum.
 */
function createBrushedMetalTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#404040";
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y++) {
    const tone = 46 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
    ctx.fillRect(0, y, 512, 1);
  }

  // Subtle diagonal micro-grain streaks
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 180; i++) {
    const y = Math.random() * 512;
    const shade = Math.random() > 0.5 ? 215 : 22;
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 512, 1 + Math.random() * 1.5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.6, 1.6);
  return texture;
}

/**
 * Procedural luxury studio softbox environment for PMREM reflections.
 * High-contrast softbox strips on obsidian black give brushed metal
 * unmistakable watchmaking / industrial hardware specular streaks.
 */
function createStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#0b0c0e");

  const addPanel = (
    color: string,
    intensity: number,
    size: [number, number],
    pos: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0],
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // Overhead crisp white key strip
  addPanel("#ffffff", 5.0, [11, 2.8], [-2, 8.5, 4]);
  // Left neutral silver rim softbox
  addPanel("#e6e8ec", 3.6, [3.4, 10], [-9, 2.5, 3]);
  // Right platinum fill strip
  addPanel("#d8dce2", 2.8, [4.8, 8.5], [9, 1.8, -1]);
  // Back neutral silver edge kicker
  addPanel("#c9cdd3", 3.2, [9, 2.0], [1, 5, -9]);
  // Subtle lower bounce so undersides remain sculpted, never muddy
  addPanel("#6d727a", 1.0, [10, 10], [0, -7.5, 2]);

  const envRT = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
  return envRT;
}

interface BrightStack3DProps {
  paused?: boolean;
}

export default function BrightStack3D({ paused = false }: BrightStack3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  const [webglFailed, setWebglFailed] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.32;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.inset = "0";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 2.35, 6.2);
    camera.lookAt(0, 0, 0);

    const envRT = createStudioEnvironment(renderer);
    scene.environment = envRT.texture;

    // Crisp studio lighting to complement the PMREM reflections
    const keyLight = new THREE.DirectionalLight("#ffffff", 1.9);
    keyLight.position.set(4.5, 7, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#d8dce2", 1.45);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    const underFill = new THREE.PointLight("#c9cdd3", 1.2, 15);
    underFill.position.set(0, -3.2, 2.5);
    scene.add(underFill);

    const brushedMap = createBrushedMetalTexture();
    const ringGeometry = createBrightStackRingGeometry();

    const platinumMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e8ebef"),
      metalness: 0.96,
      roughness: 0.2,
      roughnessMap: brushedMap,
      clearcoat: 0.55,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.35,
    });

    const chromeMiddleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d6d9df"),
      metalness: 0.99,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.55,
    });

    const bottomMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#c8cdd4"),
      metalness: 0.95,
      roughness: 0.23,
      roughnessMap: brushedMap,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.25,
    });

    const root = new THREE.Group();
    // Subtle signature resting angle that immediately presents the BrightStack "B" silhouette
    const baseRotX = 0.28;
    const baseRotY = -0.18;
    const baseRotZ = -0.05;
    root.rotation.set(baseRotX, baseRotY, baseRotZ);
    scene.add(root);

    const baseOffsets = [0.64, 0, -0.64];
    const materials = [platinumMat, chromeMiddleMat, bottomMat];
    const rings = baseOffsets.map((y, index) => {
      const mesh = new THREE.Mesh(ringGeometry, materials[index]);
      mesh.position.y = y;
      root.add(mesh);
      return mesh;
    });

    // Resize handling
    let lastWidth = 0;
    let lastHeight = 0;
    const resize = () => {
      const width = Math.max(1, Math.min(2400, Math.round(container.clientWidth || 1)));
      const height = Math.max(1, Math.min(1400, Math.round(container.clientHeight || 1)));
      if (width === lastWidth && height === lastHeight) return;
      lastWidth = width;
      lastHeight = height;
      camera.aspect = width / height;
      // Keep the stack comfortably framed across narrow & wide screens
      const zoomFactor = width < 420 ? 1.16 : 1;
      camera.position.set(0, 2.35 * zoomFactor, 6.2 * zoomFactor);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    // Interaction state (cursor parallax + drag-to-orbit + scroll parallax)
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pointerX = 0;
    let pointerY = 0;
    let isDragging = false;
    let lastClientX = 0;
    let lastClientY = 0;
    let dragYaw = 0;
    let dragPitch = 0;
    let targetDragYaw = 0;
    let targetDragPitch = 0;
    let scrollProgress = 0;
    let smoothScroll = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - lastClientX;
        const dy = e.clientY - lastClientY;
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        targetDragYaw += dx * 0.0085;
        targetDragPitch = Math.max(-0.55, Math.min(0.55, targetDragPitch + dy * 0.006));
        return;
      }
      if (e.pointerType !== "mouse") return;
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      setDragging(true);
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      try {
        container.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic pointer events in preview hosts may not have an active pointerId
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      setDragging(false);
      try {
        if (container.hasPointerCapture(e.pointerId)) {
          container.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore if capture was already released
      }
    };

    const onScroll = () => {
      const rect = container.getBoundingClientRect();
      scrollProgress = Math.max(-0.3, Math.min(1.2, (80 - rect.top) / Math.max(rect.height, 1)));
    };
    onScroll();

    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("scroll", onScroll, { passive: true });

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // The logo keeps turning gently even when the visitor's system asks for reduced motion
      // (Windows "Animation effects" off), just at half speed.
      const motionAllowed = !pausedRef.current;
      if (motionAllowed) {
        elapsed += dt * (reducedMotion.matches ? 0.5 : 1);
      }

      // Smoothly damp scroll and drag values
      smoothScroll += (scrollProgress - smoothScroll) * 0.08;
      dragYaw += (targetDragYaw - dragYaw) * 0.09;
      dragPitch += (targetDragPitch - dragPitch) * 0.09;

      // Gently return pitch after drag release so the emblem stays dignified
      if (!isDragging) {
        targetDragPitch *= 0.96;
      }

      const idleYaw = motionAllowed ? Math.sin(elapsed * 0.42) * 0.34 : 0;
      const idlePitch = motionAllowed ? Math.cos(elapsed * 0.32) * 0.07 : 0;
      const idleBob = motionAllowed ? Math.sin(elapsed * 0.85) * 0.055 : 0;

      const cursorYaw = motionAllowed ? pointerX * 0.24 : 0;
      const cursorPitch = motionAllowed ? pointerY * 0.14 : 0;

      root.rotation.y = baseRotY + idleYaw + cursorYaw + dragYaw + smoothScroll * 0.45;
      root.rotation.x = baseRotX + idlePitch + cursorPitch + dragPitch;
      root.rotation.z = baseRotZ - pointerX * (motionAllowed ? 0.04 : 0);
      root.position.y = idleBob - smoothScroll * 0.35;

      // Subtle layer separation (breathing + scroll parallax explosion)
      const breath = motionAllowed ? Math.sin(elapsed * 0.9) * 0.032 : 0;
      const scrollSpread = Math.max(0, smoothScroll) * 0.24;
      const spread = breath + scrollSpread;

      rings[0].position.y = baseOffsets[0] + spread;
      rings[1].position.y = baseOffsets[1];
      rings[2].position.y = baseOffsets[2] - spread;

      // Micro staggered twist between layers for true kinetic depth
      const twist = motionAllowed ? Math.sin(elapsed * 0.55) * 0.045 : 0;
      rings[0].rotation.y = twist + smoothScroll * 0.08;
      rings[1].rotation.y = 0;
      rings[2].rotation.y = -twist - smoothScroll * 0.08;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("scroll", onScroll);
      ringGeometry.dispose();
      platinumMat.dispose();
      chromeMiddleMat.dispose();
      bottomMat.dispose();
      brushedMap?.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="grid size-full place-items-center">
        <img src={mark} alt="BrightStack emblem" className="h-56 w-auto opacity-90" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`relative size-full min-h-0 overflow-hidden touch-pan-y select-none ${
        dragging ? "cursor-grabbing" : "cursor-grab"
      }`}
    />
  );
}
