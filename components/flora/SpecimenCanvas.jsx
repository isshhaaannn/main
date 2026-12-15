'use client';
/**
 * A live 3D specimen (a Blender-built GLB from public/3d) for a Flora plate.
 *
 * - Drag (or swipe) turns the plant; it settles with inertia and then drifts slowly.
 * - Leaves sway on their own and lean away from a moving pointer, like a breath of air.
 * - Callouts are pinned to points on the model and turn with it; a callout facing away fades.
 * - variant "night": dark ground, the only light is a lamp that follows the pointer.
 *
 * Loaded with next/dynamic (ssr: false) by Specimen.jsx, which shows the Blender render
 * of the same model until this is ready, and instead of it when WebGL or motion is off.
 */
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

function Environment({ intensity }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
}

/** Leaf nodes (leaf_*, mleaf_*) keep their pivot at the base, so a small rotation is a sway. */
function useLeaves(root) {
  return useMemo(() => {
    const leaves = [];
    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        if (o.material) {
          o.material.side = THREE.DoubleSide;
          if (o.material.map) o.material.map.anisotropy = 4;
        }
      }
      if (/^m?leaf_/.test(o.name)) leaves.push({ node: o, rest: o.quaternion.clone(), phase: leaves.length * 1.7 });
    });
    return leaves;
  }, [root]);
}

const FIT = 0.86; // every specimen is scaled to stand this tall (or wide) in the plate

function Model({ src, scale, turn, wind, callouts, onReady }) {
  // Our GLBs are uncompressed: skip the Draco/meshopt decoders (their WASM is blocked by the CSP).
  const { scene } = useGLTF(src, false, false);
  const root = useMemo(() => {
    const r = scene.clone(true);
    // fit: stand it on the ground, centred, at a common size
    const box = new THREE.Box3().setFromObject(r);
    const size = box.getSize(new THREE.Vector3());
    const k = FIT / Math.max(size.y, Math.max(size.x, size.z) * 1.15);
    const c = box.getCenter(new THREE.Vector3());
    const holder = new THREE.Group();
    r.position.set(-c.x, -box.min.y, -c.z);
    holder.add(r);
    holder.scale.setScalar(k);
    return holder;
  }, [scene]);
  const leaves = useLeaves(root);
  const group = useRef();
  const tmpQ = useMemo(() => new THREE.Quaternion(), []);
  const tmpE = useMemo(() => new THREE.Euler(), []);

  useEffect(() => { onReady?.(); }, [onReady]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    // turning: velocity from drag, inertia, then a slow drift
    const tv = turn.current;
    if (!tv.dragging) {
      tv.velocity *= Math.pow(0.04, dt);
      if (Math.abs(tv.velocity) < 0.08) tv.velocity += (0.08 * Math.sign(tv.velocity || 1) - tv.velocity) * dt;
      tv.angle += tv.velocity * dt;
    }
    g.rotation.y = tv.angle;
    // wind: decays toward calm; leaves lean with it plus their own breathing
    const w = wind.current;
    w.x *= Math.pow(0.15, dt);
    w.z *= Math.pow(0.15, dt);
    for (let i = 0; i < leaves.length; i++) {
      const l = leaves[i];
      const breathe = Math.sin(t * 0.9 + l.phase) * 0.018;
      tmpE.set(breathe + w.z * 0.12, 0, Math.cos(t * 0.7 + l.phase) * 0.014 + w.x * 0.12);
      tmpQ.setFromEuler(tmpE);
      l.node.quaternion.copy(l.rest).multiply(tmpQ);
    }
  });

  return (
    <group ref={group} scale={scale}>
      <primitive object={root} />
      {callouts?.map((c) => (
        <Callout key={c.label} {...c} />
      ))}
    </group>
  );
}

function Callout({ at, label, value, side = 'right' }) {
  const anchor = useRef();
  const face = useRef();
  const world = useMemo(() => new THREE.Vector3(), []);
  const centre = useMemo(() => new THREE.Vector3(), []);
  const toCam = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    const a = anchor.current;
    const el = face.current;
    if (!a || !el) return;
    a.getWorldPosition(world);
    a.parent.getWorldPosition(centre);
    centre.y = world.y;
    toCam.copy(camera.position).sub(world).normalize();
    // 1 when the anchor faces the camera, 0 when it is round the back
    const facing = world.sub(centre).normalize().dot(toCam);
    const o = THREE.MathUtils.clamp((facing + 0.15) * 2.2, 0, 1);
    el.style.opacity = o.toFixed(3);
    el.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
  });
  return (
    <group ref={anchor} position={at}>
      <Html zIndexRange={[20, 0]} className={`specimen-callout specimen-callout--${side}`}>
        <span ref={face} className="specimen-callout__body">
          <span className="specimen-callout__dot" aria-hidden="true" />
          <span className="specimen-callout__rule" aria-hidden="true" />
          <span className="specimen-callout__text">
            <em>{label}</em>
            <span>{value}</span>
          </span>
        </span>
      </Html>
    </group>
  );
}

function NightLamp({ pointer }) {
  const light = useRef();
  // the spot's aim point, made once so the light is aimed from the first frame
  const [target] = useState(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0.35, 0);
    return o;
  });
  useFrame((_, dt) => {
    const l = light.current;
    if (!l) return;
    const p = pointer.current;
    const k = 1 - Math.pow(0.002, dt);
    l.position.x += (p.x * 1.1 - l.position.x) * k;
    l.position.y += (0.9 + p.y * 0.5 - l.position.y) * k;
    l.position.z += (0.9 - l.position.z) * k;
  });
  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={light}
        position={[0.3, 1, 0.9]}
        angle={0.42}
        penumbra={0.85}
        intensity={16}
        distance={4}
        decay={1.6}
        color="#ffd9a8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        target={target}
      />
    </>
  );
}

export default function SpecimenCanvas({
  src,
  variant = 'day',
  scale = 1,
  callouts = [],
  label,
  onReady,
}) {
  const host = useRef(null);
  const turn = useRef({ angle: -0.5, velocity: 0.6, dragging: false, lastX: 0, lastT: 0 });
  const wind = useRef({ x: 0, z: 0 });
  const pointer = useRef({ x: 0.3, y: 0.3, px: null, py: null });
  const [active, setActive] = useState(true);

  // render only while on screen
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '120px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onPointerDown = (e) => {
    const tv = turn.current;
    tv.dragging = true;
    tv.lastX = e.clientX;
    tv.lastT = performance.now();
    tv.velocity = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    const r = host.current.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
    const p = pointer.current;
    if (p.px !== null) {
      // pointer speed becomes a breeze across the leaves
      wind.current.x = THREE.MathUtils.clamp(wind.current.x + (nx - p.px) * 2.2, -1, 1);
      wind.current.z = THREE.MathUtils.clamp(wind.current.z - (ny - p.py) * 2.2, -1, 1);
    }
    p.px = nx; p.py = ny; p.x = nx; p.y = ny;
    const tv = turn.current;
    if (tv.dragging) {
      const now = performance.now();
      const dx = e.clientX - tv.lastX;
      const step = (dx / r.width) * Math.PI * 1.6;
      tv.angle += step;
      tv.velocity = step / Math.max(0.008, (now - tv.lastT) / 1000);
      tv.lastX = e.clientX;
      tv.lastT = now;
    }
  };
  const endDrag = () => { turn.current.dragging = false; };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') { turn.current.velocity = -2.4; e.preventDefault(); }
    if (e.key === 'ArrowRight') { turn.current.velocity = 2.4; e.preventDefault(); }
  };

  const night = variant === 'night';

  return (
    <div
      ref={host}
      className={`specimen-canvas specimen-canvas--${variant}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => { endDrag(); pointer.current.px = null; }}
      onKeyDown={onKeyDown}
      tabIndex={0}
      role="img"
      aria-roledescription="3D model"
      aria-label={`${label}. Drag, or use the arrow keys, to turn it.`}
    >
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 1.75]}
        shadows
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        // the night plate shows the whole plant, pot included; day plates crop tighter
        camera={{ position: night ? [0, 0.62, 1.95] : [0, 0.58, 1.6], fov: 28, near: 0.05, far: 20 }}
        onCreated={({ gl, camera }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = night ? 1.05 : 1.0;
          camera.lookAt(0, night ? 0.4 : 0.42, 0);
        }}
      >
        <Environment intensity={night ? 0.035 : 0.85} />
        {night ? (
          <>
            <ambientLight intensity={0.05} color="#9fc2a5" />
            <NightLamp pointer={pointer} />
          </>
        ) : (
          <>
            <directionalLight position={[-1.2, 2.2, 1.4]} intensity={1.6} color="#fff6ea" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
            <directionalLight position={[1.5, 0.8, -1]} intensity={0.5} color="#dfe8ff" />
          </>
        )}
        <Suspense fallback={null}>
          <Model key={src} src={src} scale={scale} turn={turn} wind={wind} callouts={callouts} onReady={onReady} />
        </Suspense>
        <ContactShadows
          position={[0, 0.001, 0]}
          opacity={night ? 0.7 : 0.42}
          scale={1.6}
          blur={2.6}
          far={0.8}
          resolution={512}
          color={night ? '#000000' : '#14321f'}
        />
      </Canvas>
    </div>
  );
}

export const preloadSpecimens = (names) => names.forEach((n) => useGLTF.preload(`/3d/${n}.glb`, false, false));
