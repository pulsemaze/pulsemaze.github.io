// Persistent, illustrative 3D layer (not game footage). One canvas sits behind every section; the camera and the
// maze transform between chapters, driven by the shared scroll state.
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { makeMaze } from '../../shared/maze';
import { scroll } from '../store';

const CH = ['title', 'intro', 'loop', 'enemies', 'rl', 'end'] as const;
type Chapter = (typeof CH)[number];
export const SCENE_SECTIONS: readonly string[] = CH;

const PULSE = new THREE.Color('#FF4B2B');
const BONE = new THREE.Color('#ECE9E2');
const DIM_TOP = new THREE.Color('#34353C');
const DIM_LINE = new THREE.Color('#6A6B73');
const ION = new THREE.Color('#8E9BFF');

// ---------------------------------------------------------------- materials
const wallVert = /* glsl */ `
  attribute float aRise;
  uniform float uRise; uniform float uSink;
  varying vec2 vUv; varying vec3 vN; varying float vH; varying vec3 vW;
  void main(){
    vUv = uv;
    vec3 p = position;
    float t = clamp((uRise - aRise) * 3.0, 0.0, 1.0);
    t = 1.0 - pow(1.0 - t, 3.0);
    float s = clamp((uSink - aRise) * 2.5, 0.0, 1.0);
    float h = t * (1.0 - s);
    p.y = (p.y + 0.5) * max(h, 0.001) - 0.5;
    vH = h;
    vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const wallFrag = /* glsl */ `
  uniform vec3 uSide; uniform vec3 uTop; uniform vec3 uLine; uniform float uOpacity; uniform float uLineAmt;
  varying vec2 vUv; varying vec3 vN; varying float vH; varying vec3 vW;
  void main(){
    if (vH < 0.002) discard;
    vec3 L = normalize(vec3(-0.5, 1.0, 0.35));
    float lit = 0.5 + 0.5 * max(dot(vN, L), 0.0);
    vec3 base = mix(uSide, uTop, step(0.6, vN.y)) * lit;
    float d = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float edge = 1.0 - smoothstep(0.0, 0.045, d);
    vec3 col = mix(base, uLine, edge * uLineAmt);
    gl_FragColor = vec4(col, uOpacity);
  }`;

const floorFrag = /* glsl */ `
  uniform vec3 uLine; uniform float uOpacity; uniform float uSize; uniform float uTime; uniform vec2 uPulse;
  varying vec2 vUv;
  void main(){
    vec2 g = vUv * uSize;
    vec2 f = abs(fract(g) - 0.5);
    float line = 1.0 - smoothstep(0.47, 0.5, max(f.x, f.y));
    float r = length(vUv - 0.5) * 2.0;
    float fade = 1.0 - smoothstep(0.55, 1.0, r);
    float ring = smoothstep(0.03, 0.0, abs(length(g - uPulse) - mod(uTime * 2.2, 9.0))) * (1.0 - mod(uTime * 2.2, 9.0) / 9.0);
    float a = (line * 0.16 + ring * 0.5) * fade * uOpacity;
    gl_FragColor = vec4(uLine, a);
  }`;
const floorVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!; const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- chapter targets
type Target = { pos: [number, number, number]; look: [number, number, number]; dim: number };
function target(ch: Chapter, wide: boolean, p: number): Target {
  const o = wide ? 1 : 1.55; // pull back on narrow screens
  // Screen-right is +x for the top-down views and (+x, -z) for the oblique ones; looking toward the opposite
  // direction pushes the maze to the right of the copy on wide screens, and below it on narrow ones.
  switch (ch) {
    case 'title': return { pos: [15 * o + p * 3, 17 * o - p * 3, 15 * o - p * 4], look: wide ? [-4.2, -1.5, 3.4] : [2.5, -3, -2.5], dim: wide ? 0 : 0.5 };
    case 'intro': return { pos: [14 * o - p * 4, 7 * o + p * 2, 16 * o], look: wide ? [-4.5, 0, 4] : [2.5, -1, -2.5], dim: wide ? 0.78 : 0.9 };
    case 'loop': return { pos: [0.01, 38 * o, 27 * o], look: wide ? [-9, 0, 1] : [0, 0, -7], dim: wide ? 0.55 : 0.85 };
    case 'enemies': { const lx = wide ? -12.5 : 0, lz = wide ? 0 : -9; return { pos: [lx + 0.01, 58 * o, lz + 0.8], look: [lx, 0, lz], dim: wide ? 0.72 : 0.85 } }
    case 'rl': return { pos: [16 * o, 24 * o + p * 6, 22 * o], look: wide ? [-5, 0, 2] : [0, 0, 0], dim: 0 };
    case 'end': return { pos: [0.01 + p * 4, 24 * o - p * 3, 16 * o], look: [0, 0, 0], dim: 0.35 };
  }
}

function currentChapter(): Chapter | null {
  return (CH as readonly string[]).includes(scroll.active) ? (scroll.active as Chapter) : null;
}

// ---------------------------------------------------------------- the scene
function Scene({ reduced }: { reduced: boolean }) {
  const { camera, size } = useThree();
  const maze = useMemo(() => makeMaze(10, 10, 11), []);
  const N = maze.w; // 21
  const half = (N - 1) / 2;
  const cell = (x: number, y: number) => new THREE.Vector3(x - half, 0, y - half);

  // walls
  const wall = useMemo(() => {
    const cells: [number, number][] = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (maze.walls[y][x]) cells.push([x, y]);
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const rise = new Float32Array(cells.length);
    cells.forEach(([x, y], i) => { rise[i] = Math.hypot(x - half, y - half) / (half * 1.45) * 0.7 + ((x * 7 + y * 13) % 10) / 60; });
    geo.setAttribute('aRise', new THREE.InstancedBufferAttribute(rise, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: wallVert, fragmentShader: wallFrag, transparent: true,
      uniforms: {
        uRise: { value: reduced ? 2 : 0 }, uSink: { value: 0 }, uOpacity: { value: 1 }, uLineAmt: { value: 1 },
        uSide: { value: new THREE.Color('#1B1C21') }, uTop: { value: new THREE.Color('#ECE9E2') }, uLine: { value: new THREE.Color('#ECE9E2') },
      },
    });
    const mesh = new THREE.InstancedMesh(geo, mat, cells.length);
    const m = new THREE.Matrix4();
    cells.forEach(([x, y], i) => { m.makeTranslation(x - half, 0.5, y - half); mesh.setMatrixAt(i, m); });
    mesh.frustumCulled = false;
    return mesh;
  }, [maze, N, half, reduced]);

  // floor grid
  const floor = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: floorVert, fragmentShader: floorFrag, transparent: true, depthWrite: false,
    uniforms: { uLine: { value: new THREE.Color('#ECE9E2') }, uOpacity: { value: 1 }, uSize: { value: 44 }, uTime: { value: 0 }, uPulse: { value: new THREE.Vector2(22, 22) } },
  }), []);

  // runner path + trail
  const pts = useMemo(() => maze.path.map(([x, y]) => cell(x, y).setY(0.35)), [maze]);
  const trail = useMemo(() => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
    const g = new THREE.TubeGeometry(path, pts.length * 4, 0.07, 6, false);
    return g;
  }, [pts]);
  const trailMat = useMemo(() => new THREE.MeshBasicMaterial({ color: PULSE, transparent: true }), []);
  const glow = useMemo(() => glowTexture(), []);
  const runner = useRef<THREE.Group>(null);

  // hunter + vision cone (line of sight blocked by walls)
  const patrol = useMemo(() => {
    const p = maze.path; const mid = Math.floor(p.length * 0.55);
    return p.slice(Math.max(0, mid - 14), mid + 14).map(([x, y]) => cell(x, y).setY(0.4));
  }, [maze]);
  const RAYS = 64;
  const cone = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RAYS + 1) * 3), 3));
    const idx: number[] = []; for (let i = 1; i < RAYS; i++) idx.push(0, i, i + 1);
    g.setIndex(idx); return g;
  }, []);
  const coneMat = useMemo(() => new THREE.MeshBasicMaterial({ color: ION, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), []);
  const hunter = useRef<THREE.Group>(null);
  const lastKnown = useRef<THREE.Mesh>(null);
  const enemyGroup = useRef<THREE.Group>(null);
  const seen = useRef({ t: -10, pos: new THREE.Vector3() });

  // training arenas: many small mazes (instanced)
  const arenas = useMemo(() => {
    const grid = 4, size = 6, cells: THREE.Vector3[] = [], runners: { pts: THREE.Vector3[]; off: THREE.Vector3 }[] = [];
    const span = size * 2 + 1, gap = 3, step = span + gap, start = -((grid - 1) * step) / 2;
    for (let gy = 0; gy < grid; gy++) for (let gx = 0; gx < grid; gx++) {
      const mz = makeMaze(size, size, 100 + gy * grid + gx);
      const off = new THREE.Vector3(start + gx * step, 0, start + gy * step);
      for (let y = 0; y < mz.h; y++) for (let x = 0; x < mz.w; x++) if (mz.walls[y][x]) cells.push(new THREE.Vector3(x - size, 0, y - size).add(off));
      runners.push({ pts: mz.path.map(([x, y]) => new THREE.Vector3(x - size, 0.4, y - size).add(off)), off });
    }
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.7, 1), new THREE.MeshBasicMaterial({ color: '#2A2C36', transparent: true }), cells.length);
    const m = new THREE.Matrix4(); cells.forEach((c, i) => { m.makeTranslation(c.x, 0.35, c.z); mesh.setMatrixAt(i, m); });
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 12, 8), new THREE.MeshBasicMaterial({ color: ION, transparent: true }), runners.length * 2);
    mesh.frustumCulled = dots.frustumCulled = false;
    return { mesh, dots, runners, scale: 0.42 };
  }, []);
  const arenaGroup = useRef<THREE.Group>(null);
  const mainGroup = useRef<THREE.Group>(null);

  // loop nodes (diagram emerging from the maze)
  const nodeIdx = useMemo(() => { const n = maze.path.length - 1; return [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * n)); }, [maze]);
  const nodes = useRef<THREE.Group>(null);

  const st = useRef({ dim: 0, rise: reduced ? 2 : 0, sink: 0, op: 1, t0: performance.now(), lookAt: new THREE.Vector3(), first: true, arena: 0, enemy: 0, nodes: 0, visible: true });

  useEffect(() => () => { wall.geometry.dispose(); (wall.material as THREE.Material).dispose(); trail.dispose(); cone.dispose(); }, [wall, trail, cone]);

  const tmp = useMemo(() => ({ v: new THREE.Vector3(), w: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1) }), []);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const s = st.current;
    const ch = currentChapter();
    const time = reduced ? 6 : state.clock.elapsedTime;
    const wide = size.width >= 820 && size.width / size.height > 1.05; // landscape layouts keep copy on the left
    const k = (lambda: number) => (reduced ? 1 : 1 - Math.exp(-lambda * dt));

    // camera
    const lastCh: Chapter = ch ?? 'title';
    const tgt = target(lastCh, wide, scroll.progress[lastCh] ?? 0);
    if (ch) {
      const kk = s.first ? 1 : k(2.4);
      camera.position.lerp(tmp.v.set(...tgt.pos), kk);
      s.lookAt.lerp(tmp.w.set(...tgt.look), kk);
      camera.lookAt(s.lookAt);
      s.first = false;
    }

    // assembly on load, sinking at the end
    s.rise = reduced ? 2 : Math.min(2, (performance.now() - s.t0) / 1000 / 2.4);
    const sinkTarget = ch === 'end' ? Math.min(1.6, (scroll.progress.end ?? 0) * 3.2) : 0;
    s.sink += (sinkTarget - s.sink) * k(3);
    const wm = wall.material as THREE.ShaderMaterial;
    wm.uniforms.uRise.value = s.rise; wm.uniforms.uSink.value = s.sink;
    s.arena += ((ch === 'rl' ? 1 : 0) - s.arena) * k(3);
    s.enemy += ((ch === 'enemies' ? 1 : 0) - s.enemy) * k(4);
    s.nodes += ((ch === 'loop' ? 1 : 0) - s.nodes) * k(4);
    s.dim += (tgt.dim - s.dim) * k(2.5);
    wm.uniforms.uTop.value.lerpColors(BONE, DIM_TOP, s.dim);
    wm.uniforms.uLine.value.lerpColors(BONE, DIM_LINE, s.dim);
    const mainOp = 1 - s.arena;
    wm.uniforms.uOpacity.value = mainOp;
    floor.uniforms.uOpacity.value = mainOp; floor.uniforms.uTime.value = time;

    if (mainGroup.current) { const sc = 1 - s.arena * 0.6; mainGroup.current.scale.setScalar(sc); mainGroup.current.visible = mainOp > 0.01; }

    // runner + trail
    const speed = 3.2; const L = pts.length;
    const along = reduced ? L * 0.6 : ((time * speed) % (L + 6));
    const i0 = Math.min(L - 1, Math.floor(along)), i1 = Math.min(L - 1, i0 + 1), f = Math.min(1, along - i0);
    if (runner.current) runner.current.position.lerpVectors(pts[i0], pts[i1], f);
    const segs = trail.index ? trail.index.count : 0;
    trail.setDrawRange(0, Math.floor(segs * Math.min(1, along / (L - 1))));
    trailMat.opacity = Math.max(0, mainOp);
    if (ch === 'end') { trail.setDrawRange(0, segs); } // the solved path remains when the walls sink

    // hunter patrol and fair line of sight
    if (enemyGroup.current) enemyGroup.current.visible = s.enemy > 0.01;
    if (hunter.current && s.enemy > 0.01) {
      const P = patrol.length; const ht = reduced ? P * 0.5 : (time * 1.6) % (2 * P - 2);
      const hi = ht < P - 1 ? ht : 2 * P - 2 - ht; const a = Math.floor(hi), b = Math.min(P - 1, a + 1), hf = hi - a;
      hunter.current.position.lerpVectors(patrol[a], patrol[b], hf);
      const dir = tmp.v.subVectors(patrol[ht < P - 1 ? b : a], patrol[ht < P - 1 ? a : b]);
      const heading = Math.atan2(dir.x, dir.z) + Math.sin(time * 1.3) * 0.5;
      hunter.current.rotation.y = heading;
      // cast rays on the wall grid
      const pos = cone.getAttribute('position') as THREE.BufferAttribute;
      const hx = hunter.current.position.x + half, hz = hunter.current.position.z + half;
      pos.setXYZ(0, hunter.current.position.x, 0.06, hunter.current.position.z);
      const fov = Math.PI * 0.55, range = 6.5;
      for (let r = 0; r < RAYS; r++) {
        const ang = heading - fov / 2 + (fov * r) / (RAYS - 1);
        const dx = Math.sin(ang), dz = Math.cos(ang);
        let d = 0; for (; d < range; d += 0.08) { const cx = Math.round(hx + dx * d), cz = Math.round(hz + dz * d); if (maze.walls[cz]?.[cx] !== false) break; }
        pos.setXYZ(r + 1, hunter.current.position.x + dx * d, 0.06, hunter.current.position.z + dz * d);
      }
      pos.needsUpdate = true;
      // is the runner visible?
      let visibleRunner = false;
      if (runner.current) {
        const rp = runner.current.position; const vx = rp.x - hunter.current.position.x, vz = rp.z - hunter.current.position.z;
        const dist = Math.hypot(vx, vz); const ang = Math.atan2(vx, vz); let da = ang - heading; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (dist < range && Math.abs(da) < fov / 2) {
          visibleRunner = true;
          for (let d = 0; d < dist; d += 0.08) { const cx = Math.round(hx + (vx / dist) * d), cz = Math.round(hz + (vz / dist) * d); if (maze.walls[cz]?.[cx] !== false) { visibleRunner = false; break; } }
        }
        if (visibleRunner) { seen.current.t = time; seen.current.pos.copy(rp); }
      }
      coneMat.color.copy(visibleRunner ? PULSE : ION); coneMat.opacity = (visibleRunner ? 0.42 : 0.3) * s.enemy;
      if (lastKnown.current) {
        const age = time - seen.current.t; lastKnown.current.visible = age < 5 && !visibleRunner;
        lastKnown.current.position.copy(seen.current.pos).setY(0.05);
        const sc = 0.6 + (age % 1) * 0.8; lastKnown.current.scale.set(sc, sc, sc);
        (lastKnown.current.material as THREE.MeshBasicMaterial).opacity = (1 - (age % 1)) * s.enemy;
      }
    }

    // loop nodes
    if (nodes.current) { nodes.current.visible = s.nodes > 0.01; nodes.current.children.forEach((c, i) => { const sc = s.nodes * (1 + 0.12 * Math.sin(time * 3 - i)); c.scale.setScalar(Math.max(0.001, sc)); }); }

    // arenas
    if (arenaGroup.current) {
      arenaGroup.current.visible = s.arena > 0.01;
      (arenas.mesh.material as THREE.MeshBasicMaterial).opacity = s.arena;
      (arenas.dots.material as THREE.MeshBasicMaterial).opacity = s.arena;
      if (s.arena > 0.01) {
        arenas.runners.forEach((r, i) => {
          const n = r.pts.length; const t = (time * (2.2 + (i % 5) * 0.35) + i * 3) % n; const a = Math.floor(t);
          tmp.v.lerpVectors(r.pts[a], r.pts[Math.min(n - 1, a + 1)], t - a);
          tmp.m.compose(tmp.v, tmp.q, tmp.s); arenas.dots.setMatrixAt(i * 2, tmp.m);
          const h = (n - 1 - ((time * 1.9 + i * 5) % n)); const b = Math.max(0, Math.floor(h));
          tmp.w.lerpVectors(r.pts[b], r.pts[Math.min(n - 1, b + 1)], h - b);
          tmp.m.compose(tmp.w, tmp.q, tmp.s.set(0.7, 0.7, 0.7)); arenas.dots.setMatrixAt(i * 2 + 1, tmp.m); tmp.s.set(1, 1, 1);
        });
        arenas.dots.instanceMatrix.needsUpdate = true;
        arenaGroup.current.scale.setScalar(arenas.scale * (0.85 + 0.15 * s.arena));
      }
    }
  });

  return (
    <>
      <group ref={mainGroup}>
        <primitive object={wall} />
        <mesh rotation-x={-Math.PI / 2} position-y={0.001} material={floor}>
          <planeGeometry args={[44, 44]} />
        </mesh>
        <mesh geometry={trail} material={trailMat} />
        <group ref={runner}>
          <mesh><sphereGeometry args={[0.24, 20, 14]} /><meshBasicMaterial color={PULSE} /></mesh>
          <sprite scale={[2.4, 2.4, 2.4]}><spriteMaterial map={glow} color={PULSE} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
        </group>
        <group ref={nodes}>
          {nodeIdx.map((i, n) => (
            <mesh key={n} position={pts[i].clone().setY(0.08)} rotation-x={-Math.PI / 2}>
              <ringGeometry args={[0.45, 0.62, 40]} /><meshBasicMaterial color={n === 4 ? PULSE : '#ECE9E2'} transparent depthWrite={false} />
            </mesh>
          ))}
        </group>
        <group ref={enemyGroup} visible={false}>
          <mesh geometry={cone} material={coneMat} />
          <group ref={hunter}>
            <mesh rotation-x={Math.PI / 2}><coneGeometry args={[0.55, 1.3, 4]} /><meshBasicMaterial color={ION} /></mesh>
            <sprite scale={[3.2, 3.2, 3.2]}><spriteMaterial map={glow} color={ION} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
          </group>
          <mesh ref={lastKnown} rotation-x={-Math.PI / 2}><ringGeometry args={[0.5, 0.66, 40]} /><meshBasicMaterial color={PULSE} transparent depthWrite={false} /></mesh>
        </group>
      </group>
      <group ref={arenaGroup} visible={false}>
        <primitive object={arenas.mesh} />
        <primitive object={arenas.dots} />
      </group>
    </>
  );
}

export default function World3D({ reduced, running }: { reduced: boolean; running: boolean }) {
  return (
    <Canvas
      className="world3d"
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 30, near: 0.1, far: 200, position: [15, 17, 15] }}
      frameloop={running ? 'always' : 'never'}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      <Scene reduced={reduced} />
    </Canvas>
  );
}
