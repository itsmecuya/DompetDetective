import { DreamIconType } from '../types/dompet';
import {
  Bike,
  BookOpen,
  Camera,
  Gift,
  Headphones,
  Laptop,
  Plane,
  ShieldCheck,
} from 'lucide-react';

export function DreamIllustration({ icon, className = 'w-11 h-11' }: { icon: DreamIconType; className?: string }) {
  const palette: Record<DreamIconType, { bg: string; fg: string; Icon: typeof Bike }> = {
    bicycle: { bg: 'bg-emerald-50 dark:bg-emerald-950/60', fg: 'text-emerald-600 dark:text-emerald-300', Icon: Bike },
    laptop: { bg: 'bg-sky-50 dark:bg-sky-950/60', fg: 'text-sky-600 dark:text-sky-300', Icon: Laptop },
    books: { bg: 'bg-amber-50 dark:bg-amber-950/60', fg: 'text-amber-600 dark:text-amber-300', Icon: BookOpen },
    headphones: { bg: 'bg-indigo-50 dark:bg-indigo-950/60', fg: 'text-indigo-600 dark:text-indigo-300', Icon: Headphones },
    emergency: { bg: 'bg-teal-50 dark:bg-teal-950/60', fg: 'text-teal-600 dark:text-teal-300', Icon: ShieldCheck },
    travel: { bg: 'bg-cyan-50 dark:bg-cyan-950/60', fg: 'text-cyan-600 dark:text-cyan-300', Icon: Plane },
    camera: { bg: 'bg-orange-50 dark:bg-orange-950/60', fg: 'text-orange-600 dark:text-orange-300', Icon: Camera },
    gift: { bg: 'bg-rose-50 dark:bg-rose-950/60', fg: 'text-rose-600 dark:text-rose-300', Icon: Gift },
  };

  const item = palette[icon] ?? palette.gift;
  const IconComp = item.Icon;

  return (
    <div
      className={`${className} rounded-2xl ${item.bg} ${item.fg} flex items-center justify-center shrink-0 border border-slate-200/70 dark:border-slate-700/70`}
      aria-hidden="true"
    >
      <IconComp className="w-5 h-5" />
    </div>
  );
}
