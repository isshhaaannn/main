import Link from 'next/link';
import { Droplets, Leaf, TreeDeciduous } from 'lucide-react';
import { Counter } from '@/components/Homepage/ImpactCounter';
import '@/styles/impactStrip.scss';

const FIGURES = [
  { icon: Droplets, value: 500, unit: 'L', label: 'water saved' },
  { icon: Leaf, value: 10, unit: 'kg', label: 'waste composted' },
  { icon: TreeDeciduous, value: 1000, unit: '+', label: 'trees planted' },
];

export default function ImpactStrip() {
  return (
    <div className="impactStrip">
      <h2>Our impact</h2>
      <ul>
        {FIGURES.map(({ icon: Icon, value, unit, label }) => (
          <li key={label}>
            <span className="impactStrip__icon"><Icon size={20} aria-hidden="true" /></span>
            <span className="impactStrip__value"><Counter value={value} /><small>{unit}</small></span>
            <span className="impactStrip__label">{label}</span>
          </li>
        ))}
      </ul>
      <Link href="/where-nature-meets-nurture">Where Nature Meets Nurture</Link>
    </div>
  );
}
