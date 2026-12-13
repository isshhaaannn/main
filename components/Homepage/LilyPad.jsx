/**
 * A lily pad seen from above, drawn as SVG, with an optional flower and
 * water beads. Decorative only: the pond script moves the wrapping element.
 */

const NOTCH = 15; // half-width of the slit, degrees

const round = (n) => Math.round(n * 100) / 100;

function polar(angle, radius) {
  const a = (angle * Math.PI) / 180;
  return [round(Math.cos(a) * radius), round(Math.sin(a) * radius)];
}

// Slightly uneven rim so no two pads look stamped from the same die.
function outline(seed) {
  const points = [];
  for (let angle = NOTCH; angle <= 360 - NOTCH; angle += 5) {
    const a = (angle * Math.PI) / 180;
    const radius = 46 + 1.3 * Math.sin(a * 5 + seed) + 0.7 * Math.sin(a * 11 + seed * 2);
    points.push(polar(angle, radius).join(' '));
  }
  return `M0 0L${points.join('L')}Z`;
}

function veins() {
  const lines = [];
  for (let angle = 38; angle <= 322; angle += 23.7) {
    const [mx, my] = polar(angle + 5, 22);
    const [ex, ey] = polar(angle, 40);
    lines.push(`M0 0Q${mx} ${my} ${ex} ${ey}`);
  }
  return lines.join('');
}

const VEINS = veins();
const PETAL = 'M0 0C7 -5 8 -16 0 -25C-8 -16 -7 -5 0 0Z';

function Flower() {
  return (
    <g transform="translate(13 -9)">
      <ellipse cx="4" cy="7" rx="23" ry="21" fill="#00140b" opacity="0.28" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <path key={a} d={PETAL} transform={`rotate(${a})`} fill="#f1d5d8" stroke="#cf8f9f" strokeWidth="0.5" />
      ))}
      {[22, 82, 142, 202, 262, 322].map((a) => (
        <path key={a} d={PETAL} transform={`rotate(${a}) scale(0.68)`} fill="#fdf4ef" stroke="#dba9b4" strokeWidth="0.7" />
      ))}
      <circle r="5" fill="#fbbf24" />
      {[0, 60, 120, 180, 240, 300].map((a) => {
        const [x, y] = polar(a, 3);
        return <circle key={a} cx={x} cy={y} r="1" fill="#b7791f" />;
      })}
    </g>
  );
}

function Bead({ x, y, r }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="0.8" cy="1.1" r={r} fill="#00140b" opacity="0.3" />
      <circle r={r} fill="#bfe8c8" opacity="0.45" />
      <circle cx={-r * 0.35} cy={-r * 0.35} r={r * 0.28} fill="#ffffff" opacity="0.85" />
    </g>
  );
}

export default function LilyPad({ id, turn = 0, light = '#5a9e4a', dark = '#2b6a37', flower = false, beads = false }) {
  const shape = outline(id * 1.7);
  const fill = `pondPad-${id}`;

  return (
    <svg viewBox="-60 -60 120 120" focusable="false">
      <defs>
        <radialGradient id={fill} cx="0" cy="0" r="48" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <path d={shape} transform={`translate(5 8) rotate(${turn})`} fill="#00140b" opacity="0.34" />
      <g transform={`rotate(${turn})`}>
        <path d={shape} fill={`url(#${fill})`} stroke="#86c06a" strokeWidth="1" strokeLinejoin="round" />
        <path d={VEINS} fill="none" stroke="#b4dd93" strokeWidth="0.7" strokeLinecap="round" opacity="0.4" />
        <circle r="2.4" fill="#b4dd93" opacity="0.6" />
      </g>
      {beads && (
        <>
          <Bead x={-19} y={14} r={3.2} />
          <Bead x={-11} y={23} r={1.6} />
        </>
      )}
      {flower && <Flower />}
    </svg>
  );
}
