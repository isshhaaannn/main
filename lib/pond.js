/**
 * The homepage pond: WebGL2 water plus floating lily pads.
 *
 * Ripples are a short list of circular waves. The shader draws them and the
 * same maths runs here for each pad centre, so pads bob exactly when a ring
 * reaches them. Loaded on demand by PondHero; nothing here runs on the server.
 */

const MAX_DROPS = 28;
const SPEED = 150; // ring speed, px per second
const K = (Math.PI * 2) / 34; // 34px wavelength
const DECAY = 1.15;
const LIFE = 3.2; // seconds
// Water is soft, so it is drawn small and upscaled, at 30 frames a second.
const RENDER_SCALE = 0.5;
const MAX_PIXELS = 220000;
const WATER_INTERVAL = 1000 / 30 - 2; // ms
const PAD_INTERVAL = 1000 / 60 - 2; // no faster on 120Hz+ screens
// With no pointer activity for this long the pond goes still and costs nothing.
const AWAKE_MS = 6000;
const NOISE_SIZE = 256;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uSize;
uniform float uDpr;
uniform float uTime;
uniform vec4 uDrops[${MAX_DROPS}]; // x, y, start time, strength
uniform int uCount;
uniform sampler2D uNoise; // random values, so noise costs one lookup
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise, (i + f + 0.5) / ${NOISE_SIZE.toFixed(1)}).r;
}

float fbm(vec2 p) {
  return 0.57 * noise(p) + 0.29 * noise(p * 2.03 + 11.7) + 0.14 * noise(p * 4.01 + 3.1);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;

  // slope of the water surface: a slow swell plus every live ripple
  vec2 g = 0.014 * vec2(
    cos(p.x * 0.021 + uTime * 0.6 + sin(p.y * 0.013) * 2.0),
    cos(p.y * 0.027 - uTime * 0.5 + sin(p.x * 0.011) * 2.0));

  for (int i = 0; i < uCount; i++) {
    vec4 drop = uDrops[i];
    float age = uTime - drop.z;
    if (drop.w <= 0.0 || age < 0.0 || age > ${LIFE.toFixed(2)}) continue;

    vec2 away = p - drop.xy;
    float d = max(length(away), 0.001);
    float x = d - age * ${SPEED.toFixed(1)};
    float w = 16.0 + age * 26.0;
    float env = exp(-(x * x) / (w * w));
    if (env < 0.004) continue;

    float amp = drop.w * exp(-age * ${DECAY.toFixed(2)}) * (1.0 - age / ${LIFE.toFixed(2)}) / (1.0 + d * 0.003);
    float slope = amp * env * (${K.toFixed(5)} * cos(x * ${K.toFixed(5)}) - 2.0 * x / (w * w) * sin(x * ${K.toFixed(5)}));
    g += away / d * slope;
  }

  // depth: clearer green in the middle, dark toward the banks
  vec2 c = p / uSize - vec2(0.5, 0.45);
  float depth = smoothstep(0.05, 0.72, length(c * vec2(1.0, 1.15)));
  vec3 col = mix(vec3(0.050, 0.270, 0.180), vec3(0.012, 0.100, 0.068), depth);

  // things under the surface shift with the slope (refraction)
  vec2 r = p + g * 95.0;
  col *= 0.80 + 0.40 * fbm(r / 150.0);

  float sun = smoothstep(1.1, 0.0, length((p / uSize - vec2(0.85, 0.0)) * vec2(1.0, 1.2)));

  vec2 q = r / 95.0;
  q += vec2(noise(q + uTime * 0.12), noise(q + 5.2 - uTime * 0.10)) * 1.4;
  float caustic = pow(1.0 - abs(noise(q + uTime * 0.08) * 2.0 - 1.0), 7.0);
  col += vec3(0.16, 0.42, 0.28) * caustic * (0.07 + 0.20 * sun);

  // reflections on the surface: leaves overhead and a patch of sky
  vec2 m = (p + g * 270.0) / 260.0;
  float canopy = fbm(m + vec2(uTime * 0.015, 0.0));
  col = mix(col, vec3(0.006, 0.055, 0.038), smoothstep(0.50, 0.72, canopy) * 0.55);
  float sky = smoothstep(0.54, 0.80, fbm(m * 0.7 + 7.3));
  col = mix(col, vec3(0.22, 0.48, 0.40), sky * 0.22 * (0.4 + sun));

  // light on the ripples
  vec3 normal = normalize(vec3(-g * 5.0, 1.0));
  vec3 light = normalize(vec3(0.5, -0.7, 0.55));
  col += (dot(normal, light) - light.z) * vec3(0.15, 0.32, 0.25);
  vec3 halfway = normalize(light + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(normal, halfway), 0.0), 60.0) - pow(halfway.z, 60.0);
  col += max(spec, 0.0) * vec3(0.75, 0.92, 0.82) * 0.55;

  col += (hash(p) - 0.5) / 60.0; // grain, stops banding
  outColor = vec4(col, 1.0);
}`;

function createWater(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const program = gl.createProgram();
  const shaders = [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ].map(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) {
      console.error('Pond shader failed:', gl.getProgramInfoLog(program), ...shaders.map((s) => gl.getShaderInfoLog(s)));
    }
    return null;
  }
  gl.useProgram(program);

  const size = gl.getUniformLocation(program, 'uSize');
  const dpr = gl.getUniformLocation(program, 'uDpr');
  const time = gl.getUniformLocation(program, 'uTime');
  const drops = gl.getUniformLocation(program, 'uDrops');
  const count = gl.getUniformLocation(program, 'uCount');

  const noise = gl.createTexture();
  const values = new Uint8Array(NOISE_SIZE * NOISE_SIZE);
  for (let i = 0; i < values.length; i++) values[i] = Math.random() * 256;
  gl.bindTexture(gl.TEXTURE_2D, noise);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, NOISE_SIZE, NOISE_SIZE, 0, gl.RED, gl.UNSIGNED_BYTE, values);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(program, 'uNoise'), 0);

  return {
    resize(width, height) {
      const ratio = Math.min(RENDER_SCALE, Math.sqrt(MAX_PIXELS / (width * height || 1)));
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, width, height);
      gl.uniform1f(dpr, ratio);
    },
    draw(t, data, live) {
      gl.uniform1f(time, t);
      gl.uniform4fv(drops, data);
      gl.uniform1i(count, live);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      gl.deleteTexture(noise);
      gl.deleteProgram(program);
      shaders.forEach((s) => gl.deleteShader(s));
    },
  };
}

/** Height and slope of all live ripples at one point (mirrors the shader). */
function sampleWaves(drops, x, y, t, owner) {
  let h = 0;
  let gx = 0;
  let gy = 0;
  for (const drop of drops) {
    const age = t - drop.t;
    if (drop.owner === owner || age < 0 || age > LIFE) continue;
    const dx = x - drop.x;
    const dy = y - drop.y;
    const d = Math.max(Math.hypot(dx, dy), 0.001);
    const off = d - age * SPEED;
    const w = 16 + age * 26;
    const env = Math.exp(-(off * off) / (w * w));
    if (env < 0.004) continue;
    const amp = (drop.s * Math.exp(-age * DECAY) * (1 - age / LIFE)) / (1 + d * 0.003);
    const slope = amp * env * (K * Math.cos(off * K) - ((2 * off) / (w * w)) * Math.sin(off * K));
    h += amp * env * Math.sin(off * K);
    gx += (dx / d) * slope;
    gy += (dy / d) * slope;
  }
  return { h, gx, gy };
}

export function createPond(root, canvas) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const drops = [];
  const data = new Float32Array(MAX_DROPS * 4);
  const pads = [...root.querySelectorAll('[data-pad]')].map((el, i) => ({
    el,
    phase: i * 2.1,
    x: 0,
    y: 0,
    r: 0,
    ox: 0,
    oy: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    vr: 0,
    dip: 0,
    vdip: 0,
    inside: false,
  }));
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false, at: 0 };
  const lastRipple = { x: -999, y: -999, at: 0 };

  let water = createWater(canvas);
  let width = 0;
  let height = 0;
  let nextDrop = 0;
  let frame = 0;
  let last = 0;
  let lastWater = 0;
  let scrolledAt = -1000;
  let onScreen = true;
  let still = reduced.matches;
  let awakeUntil = performance.now() + AWAKE_MS;
  // pond time only moves while frames are drawn, so nothing jumps on waking
  let time = 0;

  const addDrop = (x, y, s, { delay = 0, owner = null } = {}) => {
    const t = time + delay;
    drops.push({ x, y, t, s, owner });
    if (drops.length > MAX_DROPS) drops.shift();
  };

  const render = (t) => {
    if (!water) return;
    data.fill(0);
    drops.forEach((drop, i) => data.set([drop.x, drop.y, drop.t, drop.s], i * 4));
    water.draw(t, data, drops.length);
    canvas.dataset.ready = 'true';
  };

  const movePad = (pad, t, dt) => {
    if (!pad.r) return; // hidden at this screen size
    const cx = pad.x + pad.ox;
    const cy = pad.y + pad.oy;
    const { h, gx, gy } = sampleWaves(drops, cx, cy, t, pad);

    let inside = false;
    if (pointer.active) {
      const dx = cx - pointer.x;
      const dy = cy - pointer.y;
      const d = Math.max(Math.hypot(dx, dy), 1);
      const reach = pad.r * 1.3;
      if (d < reach) {
        const push = (1 - d / reach) * 420;
        pad.vx += (dx / d) * push * dt;
        pad.vy += (dy / d) * push * dt;
        // an off-centre brush spins the pad
        pad.vr += ((dx * pointer.vy - dy * pointer.vx) / (pad.r * pad.r)) * 2.4 * dt;
      }
      inside = d < pad.r;
    }
    if (inside && !pad.inside) {
      pad.vdip += 5.5;
      addDrop(cx, cy, 0.9, { owner: pad });
    }
    pad.inside = inside;

    pad.vx += (-pad.ox * 6 - pad.vx * 2.4 - gx * 800) * dt;
    pad.vy += (-pad.oy * 6 - pad.vy * 2.4 - gy * 800) * dt;
    pad.vr += (-pad.rot * 3 - pad.vr * 1.6) * dt;
    pad.vdip += (-pad.dip * 70 - pad.vdip * 6) * dt;
    pad.ox += pad.vx * dt;
    pad.oy += pad.vy * dt;
    pad.rot += pad.vr * dt;
    pad.dip += pad.vdip * dt;

    const x = pad.ox + Math.sin(t * 0.45 + pad.phase) * 3;
    const y = pad.oy + Math.cos(t * 0.36 + pad.phase * 1.7) * 3;
    const rot = pad.rot + Math.sin(t * 0.3 + pad.phase) * 2.5;
    const scale = 1 + h * 0.045 - pad.dip * 0.09;
    pad.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
  };

  const tick = (now) => {
    if (now > awakeUntil) {
      frame = 0; // asleep until the next wake()
      return;
    }
    frame = requestAnimationFrame(tick);
    // hold the last picture while the page scrolls, so scrolling gets the whole frame
    if (now - scrolledAt < 140) {
      last = now;
      return;
    }
    if (now - last < PAD_INTERVAL) return;
    const dt = Math.min((now - last) / 1000 || 0.016, 1 / 30);
    last = now;
    time += dt;
    const t = time;

    // no new raindrops near the end, so the water is calm when it stops
    if (t > nextDrop && awakeUntil - now > LIFE * 1000) {
      addDrop(Math.random() * width, Math.random() * height, 0.35 + Math.random() * 0.3);
      nextDrop = t + 1.4 + Math.random() * 2.2;
    }
    while (drops.length && t - drops[0].t > LIFE) drops.shift();

    pads.forEach((pad) => movePad(pad, t, dt));
    pointer.vx *= 0.85;
    pointer.vy *= 0.85;
    if (now - lastWater >= WATER_INTERVAL) {
      lastWater = now;
      render(t);
    }
  };

  const onScroll = () => {
    scrolledAt = performance.now();
  };

  const wake = () => {
    awakeUntil = performance.now() + AWAKE_MS;
    if (!frame) sync();
  };

  const sync = () => {
    const run = onScreen && !document.hidden && !still && performance.now() < awakeUntil;
    if (run && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const measure = () => {
    width = root.clientWidth;
    height = root.clientHeight;
    pads.forEach((pad) => {
      pad.x = pad.el.offsetLeft;
      pad.y = pad.el.offsetTop;
      pad.r = pad.el.offsetWidth * 0.39; // the leaf fills 78% of its box
    });
    water?.resize(width, height);
    render(time);
  };

  const locate = (e) => {
    const box = root.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };

  const onMove = (e) => {
    if (still) return;
    wake();
    const { x, y } = locate(e);
    const now = performance.now();
    const elapsed = Math.max(now - pointer.at, 8) / 1000;
    pointer.vx = pointer.active ? (x - pointer.x) / elapsed : 0;
    pointer.vy = pointer.active ? (y - pointer.y) / elapsed : 0;
    pointer.x = x;
    pointer.y = y;
    pointer.at = now;
    pointer.active = true;

    const travelled = Math.hypot(x - lastRipple.x, y - lastRipple.y);
    if (travelled > 36 && now - lastRipple.at > 100) {
      const speed = Math.hypot(pointer.vx, pointer.vy);
      addDrop(x, y, 0.4 + Math.min(speed / 1600, 1) * 0.45);
      Object.assign(lastRipple, { x, y, at: now });
    }
  };

  const onDown = (e) => {
    if (still) return;
    onMove(e);
    const { x, y } = locate(e);
    addDrop(x, y, 1.6);
    addDrop(x, y, 0.9, { delay: 0.18 });
  };

  const onLeave = () => {
    pointer.active = false;
  };

  const onUp = (e) => {
    if (e.pointerType !== 'mouse') onLeave();
  };

  const onMotionChange = () => {
    still = reduced.matches;
    if (still) {
      drops.length = 0;
      pads.forEach((pad) => (pad.el.style.transform = ''));
      render(0);
    }
    sync();
  };

  const onLost = (e) => {
    e.preventDefault();
    water = null;
    delete canvas.dataset.ready;
  };

  const onRestored = () => {
    water = createWater(canvas);
    measure();
  };

  const events = [
    [root, 'pointermove', onMove],
    [root, 'pointerdown', onDown],
    [root, 'pointerup', onUp],
    [root, 'pointerleave', onLeave],
    [root, 'pointercancel', onLeave],
    [canvas, 'webglcontextlost', onLost],
    [canvas, 'webglcontextrestored', onRestored],
    [document, 'visibilitychange', sync],
    [window, 'scroll', onScroll],
    [reduced, 'change', onMotionChange],
  ];
  events.forEach(([target, type, fn]) => target.addEventListener(type, fn, { passive: type !== 'webglcontextlost' }));

  const resizer = new ResizeObserver(measure);
  resizer.observe(root);
  const visibility = new IntersectionObserver(([entry]) => {
    const returning = entry.isIntersecting && !onScreen;
    onScreen = entry.isIntersecting;
    if (returning) wake();
    else sync();
  });
  visibility.observe(root);

  measure();
  sync();

  return () => {
    cancelAnimationFrame(frame);
    frame = 0;
    resizer.disconnect();
    visibility.disconnect();
    events.forEach(([target, type, fn]) => target.removeEventListener(type, fn));
    water?.destroy();
  };
}
