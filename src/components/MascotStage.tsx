import { motion, AnimatePresence } from 'motion/react';
import { MascotMood } from '../types/dompet';
import { MascotDecision } from '../utils/financeMath';
import { useI18n } from '../i18n';
import { Search } from 'lucide-react';
import { useState } from 'react';

const MASCOT_IMAGES: Record<MascotMood, string> = {
  happy: '/src/assets/images/mascot_happy_1796005577040.jpg',
  curious: '/src/assets/images/mascot_curious_1796005578141.jpg',
  celebrating: '/src/assets/images/mascot_celebrating_1796005578155.jpg',
  thinking: '/src/assets/images/mascot_thinking_1796005579451.jpg',
};

interface MascotStageProps {
  decision: MascotDecision;
  greeting?: string;
  compact?: boolean;
}

export function MascotStage({ decision, greeting, compact = false }: MascotStageProps) {
  const { t } = useI18n();
  const [imgError, setImgError] = useState(false);

  const moodLabel = t.mascot.moods[decision.mood];

  const borderTone =
    decision.mood === 'celebrating'
      ? 'border-amber-300 dark:border-amber-500/40'
      : decision.mood === 'thinking'
      ? 'border-slate-300 dark:border-slate-700'
      : decision.mood === 'curious'
      ? 'border-sky-300 dark:border-sky-500/40'
      : 'border-emerald-300 dark:border-emerald-500/40';

  const moodMotion =
    decision.mood === 'celebrating'
      ? { y: [0, -6, 0], rotate: [0, 2, -2, 0] }
      : decision.mood === 'curious'
      ? { rotate: [0, -2, 0] }
      : { y: [0, -3, 0] };

  return (
    <section
      aria-label={t.app.name}
      data-mascot-mood={decision.mood}
      className={`rounded-3xl bg-white dark:bg-[#132242] border ${borderTone} p-4 sm:p-5 shadow-sm transition-colors`}
    >
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
        <motion.div
          animate={moodMotion}
          transition={{ duration: decision.mood === 'celebrating' ? 1.4 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
          className={`shrink-0 rounded-2xl overflow-hidden bg-slate-50 dark:bg-[#0F1E3D] border border-slate-200 dark:border-slate-700 flex items-center justify-center ${
            compact ? 'w-20 h-20' : 'w-24 h-24 sm:w-28 sm:h-28'
          }`}
        >
          <AnimatePresence mode="wait">
            {!imgError ? (
              <motion.img
                key={decision.mood}
                src={MASCOT_IMAGES[decision.mood]}
                alt={`${t.app.name} — ${moodLabel}`}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-[#0F1E3D] dark:text-amber-300 p-2">
                <Search className="w-8 h-8" aria-hidden="true" />
                <span className="text-[11px] font-semibold mt-1">{moodLabel}</span>
              </div>
            )}
          </AnimatePresence>
        </motion.div>

        <div className="flex-1 text-center sm:text-start min-w-0">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-300 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
            {greeting && <span>{greeting}</span>}
            {greeting && <span aria-hidden="true">·</span>}
            <span className="font-semibold text-emerald-700 dark:text-emerald-300">
              {t.mascot.moodLabel}: {moodLabel}
            </span>
          </div>
          <h2 className="mt-1 text-lg sm:text-xl font-bold text-[#0F1E3D] dark:text-white tracking-tight">
            {decision.headline}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {decision.message}
          </p>
        </div>
      </div>
    </section>
  );
}
