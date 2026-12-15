/** A title set across the full width: the words split into two halves of similar length. */
export default function Spread({ as: Tag = 'h1', text, right, className = '', ...rest }) {
  const words = String(text || '').trim().split(/\s+/);
  let halves = [words.join(' ')];
  if (right !== undefined) halves.push(String(right));
  else if (words.length > 1) {
    const bracket = words.findIndex((w, i) => i > 0 && w.startsWith('(')); // "Tool Kit | (3 pieces)"
    let best = bracket > 0 ? bracket : 1;
    const len = (a) => a.join(' ').length;
    for (let i = 1; bracket < 1 && i < words.length; i++) {
      const gap = (k) => Math.abs(len(words.slice(0, k)) - len(words.slice(k)));
      if (gap(i) < gap(best)) best = i;
    }
    halves = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
  }
  const style = { '--len': Math.max(7, halves.join('  ').length), '--longest': Math.max(5, ...halves.map((h) => h.length)) };
  return (
    <Tag className={`spread ${className}`} style={style} {...rest}>
      {halves.map((h, i) => <span key={i}>{h}{i < halves.length - 1 ? ' ' : ''}</span>)}
    </Tag>
  );
}
