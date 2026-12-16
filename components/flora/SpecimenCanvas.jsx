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
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { isPhone, onMoving } from '@/lib/calm';

/** A photo studio to reflect: a big soft window, a strip, a rim light and a paper floor. */
function studio(night) {
  const s = new THREE.Scene();
  const box = (w, h, at, colour, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0.6, 0);
    s.add(m);
  };
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 p; void main(){
        vec3 floor_ = vec3(.50, .47, .41), wall = vec3(.40, .42, .41), sky = vec3(.92, .95, .97);
        vec3 c = p.y < 0. ? mix(wall * .7, floor_, smoothstep(0., .5, -p.y)) : mix(wall, sky, smoothstep(.0, .9, p.y));
        gl_FragColor = vec4(c${night ? ' * .25' : ''}, 1.); }`,
    }),
  );
  s.add(room);
  // the window is four panes, so metal and glaze carry a readable highlight
  for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) box(2.1, 2.5, [-6 + x * 0.65, 5 + y * 1.35, 5 + x * 0.95], '#fff3df', 13);
  box(1.0, 6.5, [7.5, 3.2, 2.0], '#e9f1ff', 7);
  box(5, 1.4, [1.5, 6.5, -6], '#ffffff', 8);
  box(4, 4, [0, 9, 0], '#ffffff', 2.2);
  return s;
}

function Environment({ intensity, night, size }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const set = studio(night);
    const env = pmrem.fromScene(set, 0.012, 0.1, 100, { size }).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      set.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity, night, size]);
  return null;
}

/**
 * Material finish the GLB format cannot carry. The vertex colours hold baked shading
 * (3d/kit.py `shade`), so they also dim reflections in the hollows; leaves let light through;
 * glass is clear face-on and bright at its edges.
 */
function finish(m) {
  if (m.userData.finished) return;
  m.userData.finished = true;
  const leaf = m.name.startsWith('leaf');
  const glass = m.name.startsWith('glass');
  for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 12;
  m.side = glass ? THREE.FrontSide : THREE.DoubleSide;
  if (m.transparent || m.alphaTest) { // leaf cut-outs: crisp edges, smoothed by the multisampling
    m.transparent = false;
    m.alphaTest = 0.4;
    m.alphaToCoverage = true;
    m.depthWrite = true;
  }
  if (glass) {
    m.transparent = true;
    m.depthWrite = false;
    m.opacity = m.name === 'glass' ? 0.07 : 0.62;
    m.envMapIntensity = 1.5;
  }
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #ifdef USE_COLOR
        reflectedLight.indirectSpecular *= mix(0.2, 1.0, vColor.r);
        reflectedLight.directSpecular *= mix(0.35, 1.0, vColor.r);
      #endif
      ${leaf ? `#if NUM_DIR_LIGHTS > 0
        vec3 sun = directionalLights[0].direction;
        float through = saturate(dot(-normal, sun)) * 0.5 + pow(saturate(dot(-sun, geometryViewDir)), 3.0) * 0.35;
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.15, 1.25, 0.5) * directionalLights[0].color * through * RECIPROCAL_PI;
      #endif` : ''}`);
    if (glass) {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
        float edge = pow(1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))), 2.6);
        diffuseColor.a = clamp(diffuseColor.a + edge * 0.45 + dot(totalSpecular, vec3(0.3)), 0.0, 1.0);
        #include <opaque_fragment>`);
    }
  };
  m.needsUpdate = true;
}

/** Leaf nodes (leaf_*) keep their pivot at the base, so a small rotation is a sway. */
function useLeaves(root) {
  return useMemo(() => {
    const leaves = [];
    root.traverse((o) => {
      if (o.isMesh) {
        const clear = /^(glass|water)/.test(o.material.name);
        o.castShadow = !clear;
        o.receiveShadow = !/^glass/.test(o.material.name);
        if (/^glass/.test(o.material.name)) o.renderOrder = 2;
        finish(o.material);
      }
      if (/^leaf_/.test(o.name) && !/^leaf_(pad|bloom|p\d|b\d)/.test(o.name)) leaves.push({ node: o, rest: o.quaternion.clone(), phase: leaves.length * 1.7 });
    });
    return leaves;
  }, [root]);
}

// Framing, shared with PlateHeader: the canvas shows VIEW units of height, a model stands
// FIT tall, and its foot sits about 18% of the way up, leaving room under it for the shadow.
const FOV = 13;
const VIEW = 1.16;
const FIT = 0.88;
const AIM = 0.375;
const TILT = 0.13; // how far the camera looks down, in radians
const DIST = VIEW / (2 * Math.tan((FOV / 2) * (Math.PI / 180)));

function Model({ src, scale, turn, wind, callouts, night, still, onReady }) {
  // Our GLBs are uncompressed: skip the Draco/meshopt decoders (their WASM is blocked by the CSP).
  const { scene } = useGLTF(src, false, false);
  const aspect = useThree((st) => st.size.width / st.size.height);
  const { root, w, h, foot } = useMemo(() => {
    const r = scene.clone(true);
    const box = new THREE.Box3().setFromObject(r, true);
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const holder = new THREE.Group();
    r.position.set(-c.x, -box.min.y, -c.z);
    holder.add(r);
    // how wide it is where it touches the ground
    const v = new THREE.Vector3();
    let foot = 0;
    r.updateWorldMatrix(true, true);
    r.traverse((o) => {
      const p = o.isMesh && o.geometry.attributes.position;
      for (let i = 0; p && i < p.count; i += 3) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        if (v.y < size.y * 0.04) foot = Math.max(foot, Math.hypot(v.x, v.z));
      }
    });
    return { root: holder, w: size.x, h: size.y, foot: foot * 2 };
  }, [scene]);
  // as tall as the frame allows, unless that would push it out of the sides
  const fit = Math.min(FIT / h, (VIEW * aspect * 0.86) / w);
  const leaves = useLeaves(root);
  const group = useRef();
  const tmpQ = useMemo(() => new THREE.Quaternion(), []);
  const tmpE = useMemo(() => new THREE.Euler(), []);

  useEffect(() => { onReady?.(); }, [onReady]);

  // its own clock, so it starts exactly where the still picture left it
  const time = useRef(0);
  useFrame((_, dt) => {
    if (!still) time.current += Math.min(dt, 0.05);
    const t = time.current;
    const g = group.current;
    if (!g) return;
    // turning: velocity from drag, inertia, then a slow drift
    const tv = turn.current;
    if (!tv.dragging) {
      tv.velocity *= Math.pow(0.04, dt);
      tv.angle += tv.velocity * dt;
    }
    // at rest it rocks slowly round the side it was left on, so its best face stays in view
    g.rotation.y = tv.angle + Math.sin(t * 0.35) * 0.3;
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
    <>
    <Ground width={Math.min(foot * fit, VIEW * aspect * 0.66)} night={night} />
    <group ref={group} scale={scale * fit}>
      <primitive object={root} />
      {callouts?.map((c) => (
        <Callout key={c.label} {...c} />
      ))}
    </group>
    </>
  );
}

/** The floor: the sun's cast shadow, and a soft dark pool where the model rests. */
function Ground({ width, night }) {
  const pool = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, a] of [[0, 0.85], [0.5, 0.75], [0.66, 0.4], [0.82, 0.12], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => pool.dispose(), [pool]);
  const colour = night ? '#000000' : '#2a2a1c';
  return (
    <group rotation-x={-Math.PI / 2}>
      <mesh receiveShadow position-z={0.0005}>
        <planeGeometry args={[6, 3]} />
        <shadowMaterial transparent opacity={night ? 0.5 : 0.15} color={colour} depthWrite={false} />
      </mesh>
      <mesh position-z={0.001} scale={[width * 1.45, width * 1.3, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={pool} color={colour} transparent opacity={night ? 0.8 : 0.5} depthWrite={false} toneMapped={false} />
      </mesh>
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
  still = false,
  label,
  onReady,
}) {
  const host = useRef(null);
  const turn = useRef({ angle: 0, velocity: 0, dragging: false, lastX: 0, lastT: 0 });
  const wind = useRef({ x: 0, z: 0 });
  const pointer = useRef({ x: 0.3, y: 0.3, px: null, py: null });
  const [active, setActive] = useState(true);

  // a phone draws fewer pixels and a smaller shadow map, and holds the model still while the
  // page is scrolled, so the scroll has the whole frame to itself
  const [phone] = useState(isPhone);
  const [moving, setMoving] = useState(false);
  useEffect(() => (phone ? onMoving(setMoving) : undefined), [phone]);

  // render only while on screen
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: phone ? '0px' : '120px' });
    io.observe(el);
    return () => io.disconnect();
  }, [phone]);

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
  // the first picture is always drawn, even if the page moves meanwhile
  const [shown, setShown] = useState(false);
  const ready = useCallback(() => { onReady?.(); requestAnimationFrame(() => requestAnimationFrame(() => setShown(true))); }, [onReady]);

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
        frameloop={active && !(moving && shown) ? 'always' : 'never'}
        dpr={[1, phone ? 1.75 : 2]}
        shadows
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, AIM + DIST * Math.sin(TILT), DIST * Math.cos(TILT)], fov: FOV, near: 0.5, far: 16 }}
        onCreated={({ gl, camera }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1.05;
          camera.lookAt(0, AIM, 0);
        }}
      >
        <Environment intensity={night ? 0.4 : 0.62} night={night} size={phone ? 256 : 512} />
        {night ? (
          <>
            <ambientLight intensity={0.05} color="#9fc2a5" />
            <NightLamp pointer={pointer} />
          </>
        ) : (
          <>
            {/* the sun comes from the same side as the window in the reflections */}
            <directionalLight position={[-1.4, 2.9, 1.5]} intensity={2.7} color="#fff1dc" castShadow shadow-mapSize={phone ? [1024, 1024] : [2048, 2048]} shadow-radius={phone ? 5 : 9} shadow-bias={-0.0003} shadow-normalBias={0.004}>
              <orthographicCamera attach="shadow-camera" args={[-1.1, 1.1, 1.1, -1.1, 0.5, 6]} />
            </directionalLight>
            <directionalLight position={[1.8, 1.2, -1.6]} intensity={0.9} color="#e6eeff" />
          </>
        )}
        <Suspense fallback={null}>
          <Model key={src} src={src} scale={scale} turn={turn} wind={wind} callouts={callouts} night={night} still={still} onReady={ready} />
        </Suspense>
      </Canvas>
    </div>
  );
}

export const preloadSpecimens = (names) => names.forEach((n) => useGLTF.preload(`/3d/${n}.glb`, false, false));
