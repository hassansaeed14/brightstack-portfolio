// The cartoon avatar in the tech stack section (#avatarCanvas). The picture is drawn on a mesh that is pushed
// forward by a depth map made from its own outline, so when the head turns toward the cursor it turns like a
// rounded shape rather than a flat card. Only the head and shoulders turn much; the legs hardly move.
import * as THREE from '../3d/three.js';

export function startAvatar({ canvas: cv, src, reduce, lite }){
  let r;
  try { r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch(e){ return; }
  r.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 2));
  r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 50);
  cam.position.set(0, 0, 9);

  const img = new Image();
  img.onload = () => build(img);
  img.src = src;

  let mesh, uni;
  function build(img){
    // Depth from the outline: distance to the nearest transparent pixel, rounded off.
    const W = 160, H = Math.round(160 * img.height / img.width);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, W, H); const a = x.getImageData(0, 0, W, H).data;
    const INF = 1e9, d = new Float32Array(W * H);
    for(let i = 0; i < W * H; i++) d[i] = a[i * 4 + 3] > 40 ? INF : 0;
    const at = (X, Y) => (X < 0 || Y < 0 || X >= W || Y >= H) ? 0 : d[Y * W + X];
    for(let y = 0; y < H; y++) for(let X = 0; X < W; X++){ const i = y * W + X; if(d[i]) d[i] = Math.min(d[i], at(X - 1, y) + 1, at(X, y - 1) + 1, at(X - 1, y - 1) + 1.414, at(X + 1, y - 1) + 1.414); }
    for(let y = H - 1; y >= 0; y--) for(let X = W - 1; X >= 0; X--){ const i = y * W + X; if(d[i]) d[i] = Math.min(d[i], at(X + 1, y) + 1, at(X, y + 1) + 1, at(X + 1, y + 1) + 1.414, at(X - 1, y + 1) + 1.414); }
    let mx = 1; for(const v of d) if(v > mx) mx = v;
    const dep = new Uint8Array(W * H * 4);
    for(let i = 0; i < W * H; i++){ const v = Math.sqrt(d[i] / mx) * 255; dep[i * 4] = v; dep[i * 4 + 3] = 255; }
    const dt = new THREE.DataTexture(dep, W, H); dt.flipY = true; dt.magFilter = dt.minFilter = THREE.LinearFilter; dt.needsUpdate = true;

    // The neck: narrowest row of the outline just under the head (searched in the top 40%).
    const rows = []; let top = -1;
    for(let y = 0; y < H; y++){ let n = 0; for(let X = 0; X < W; X++) if(a[(y * W + X) * 4 + 3] > 40) n++; rows.push(n); if(n && top < 0) top = y; }
    let widest = top, neck = top;
    for(let y = top; y < top + H * .2; y++) if(rows[y] > rows[widest]) widest = y;
    neck = widest; for(let y = widest; y < top + H * .4; y++) if(rows[y] < rows[neck] * 1.0001) neck = y; else if(rows[y] > rows[neck] * 1.6) break;
    const neckV = 1 - neck / H;

    const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
    const aspect = img.width / img.height, h = 4.4, w = h * aspect;
    uni = { map: { value: tex }, depth: { value: dt }, yaw: { value: 0 }, pitch: { value: 0 }, neck: { value: neckV }, h: { value: h }, breathe: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false,
      vertexShader: `
        uniform sampler2D depth; uniform float yaw, pitch, neck, h, breathe; varying vec2 vUv;
        void main(){
          vUv = uv;
          vec3 p = position;
          float z = texture2D(depth, uv).r * 0.55;
          // How much each part turns: the head fully, shoulders a little, legs barely.
          float head = smoothstep(neck - 0.05, neck + 0.02, uv.y);
          float wgt = mix(0.12 + 0.25 * smoothstep(0.25, neck, uv.y), 1.0, head);
          float py = (neck - 0.5) * h + 0.25;            // the head turns around the neck
          p.z += z;
          float ay = yaw * wgt, ax = pitch * head;
          vec3 q = p - vec3(0.0, py, 0.0);
          q = vec3(q.x * cos(ay) + q.z * sin(ay), q.y, -q.x * sin(ay) + q.z * cos(ay));
          q = vec3(q.x, q.y * cos(ax) - q.z * sin(ax), q.y * sin(ax) + q.z * cos(ax));
          p = q + vec3(0.0, py, 0.0);
          p.y += breathe * (1.0 - head) * smoothstep(0.3, neck, uv.y) * 0.03 + breathe * head * 0.03;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D map; varying vec2 vUv;
        void main(){ vec4 c = texture2D(map, vUv); if(c.a < 0.02) discard; gl_FragColor = c;
        #include <colorspace_fragment>
        }` });
    mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, lite ? 80 : 140, lite ? 120 : 210), mat);
    sc.add(mesh); size();
  }

  function size(){ const W = cv.clientWidth, H = cv.clientHeight; if(!W || !H) return; r.setSize(W, H, false); cam.aspect = W / H;
    cam.position.z = cam.aspect < .45 ? 9 * .45 / cam.aspect : 9; cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(cv); size();

  // Where the cursor is, anywhere on the page, relative to the avatar.
  let tx = 0, ty = 0;
  addEventListener('pointermove', e => {
    const b = cv.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height * .25;
    const dx = e.clientX - cx; tx = Math.max(-1, Math.min(1, dx / Math.max(160, dx < 0 ? cx : innerWidth - cx) * 1.4));
    ty = Math.max(-1, Math.min(1, (e.clientY - cy) / (innerHeight * .6)));
  }, { passive: true });

  let vis = false; new IntersectionObserver(es => vis = es[0].isIntersecting).observe(cv);
  let yaw = 0, pitch = 0;
  (function loop(now){
    requestAnimationFrame(loop);
    if(!vis || document.hidden || !mesh) return;
    const k = reduce ? 1 : .08;
    yaw += (tx * .36 - yaw) * k; pitch += (ty * .2 - pitch) * k;
    uni.yaw.value = yaw; uni.pitch.value = pitch;
    uni.breathe.value = reduce ? 0 : Math.sin(now * .0018);
    r.render(sc, cam);
  })(0);
}
