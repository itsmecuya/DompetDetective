import { FOUNDER_IDENTITY } from '../founder/founderConfig';

interface SocialBrandIconsRowProps {
  instagramAria: string;
  tiktokAria: string;
  whatsappAria: string;
}

export function SocialBrandIconsRow({
  instagramAria,
  tiktokAria,
  whatsappAria,
}: SocialBrandIconsRowProps) {
  return (
    <div className="flex items-center gap-3">
      {/* Instagram */}
      <a
        href={FOUNDER_IDENTITY.instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={instagramAria}
        title="@itsme.cuya"
        className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 hover:border-pink-400 dark:hover:border-pink-400 flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
      >
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <defs>
            <linearGradient id="ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="50%" stopColor="#DD2A7B" />
              <stop offset="100%" stopColor="#8134AF" />
            </linearGradient>
          </defs>
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="url(#ig-grad)" strokeWidth="2.1" />
          <circle cx="12" cy="12" r="4.2" fill="none" stroke="url(#ig-grad)" strokeWidth="2.1" />
          <circle cx="17.2" cy="6.8" r="1.25" fill="#DD2A7B" />
        </svg>
      </a>

      {/* TikTok */}
      <a
        href={FOUNDER_IDENTITY.tiktokUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={tiktokAria}
        title="@itsme.cuya"
        className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-cyan-400 flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
      >
        <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#0F1E3D] dark:text-white" aria-hidden="true">
          <path
            fill="currentColor"
            d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z"
          />
        </svg>
      </a>

      {/* WhatsApp */}
      <a
        href={FOUNDER_IDENTITY.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={whatsappAria}
        title="08172300004"
        className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 hover:border-emerald-500 flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
      >
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <path
            fill="#25D366"
            d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Z"
          />
          <path
            fill="#FFFFFF"
            d="M17.47 14.38c-.29-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.29-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.18-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z"
          />
        </svg>
      </a>
    </div>
  );
}
