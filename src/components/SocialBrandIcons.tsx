import {
  FOUNDER_CONTACT_CHANNELS,
  FOUNDER_DONATION_CHANNELS,
  FOUNDER_IDENTITY,
  FOUNDER_SOCIAL_CHANNELS,
  FOUNDER_WEBSITE_CHANNEL,
  SocialChannel,
} from '../founder/founderConfig';
import { ExternalLink } from 'lucide-react';

interface SocialBrandIconsRowProps {
  instagramAria: string;
  tiktokAria: string;
  whatsappAria: string;
  variant?: 'compact' | 'categorized';
  groupLabels?: {
    social: string;
    website: string;
    support: string;
    contact: string;
  };
  onOpenQris?: () => void;
  qrisLabel?: string;
}

function BrandGlyph({ id }: { id: SocialChannel['id'] }) {
  switch (id) {
    case 'github':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#0F1E3D] dark:text-white" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.11.78-.25.78-.55 0-.27-.01-1-.02-1.96-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.74.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.67.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
          />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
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
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#0F1E3D] dark:text-white" aria-hidden="true">
          <path
            fill="currentColor"
            d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z"
          />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            fill="#FF0000"
            d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.56 12 3.56 12 3.56s-7.5 0-9.38.51A3.01 3.01 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3.01 3.01 0 0 0 2.12 2.13c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.01 3.01 0 0 0 2.12-2.13c.33-1.91.5-3.85.5-5.8 0-1.95-.17-3.89-.5-5.8Z"
          />
          <path fill="#FFFFFF" d="M9.6 15.6V8.4L15.9 12l-6.3 3.6Z" />
        </svg>
      );
    case 'website':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="12" r="9.2" fill="#059669" fillOpacity="0.18" stroke="#34D399" strokeWidth="1.9" />
          <ellipse cx="12" cy="12" rx="4.2" ry="9.2" fill="none" stroke="#34D399" strokeWidth="1.6" />
          <line x1="3" y1="12" x2="21" y2="12" stroke="#6EE7B7" strokeWidth="1.6" />
          <path d="M5 7.5h14M5 16.5h14" stroke="#34D399" strokeWidth="1.3" strokeOpacity="0.85" />
        </svg>
      );
    case 'saweria':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          {/* Saweria signature golden gift-coin crest */}
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="#F59E0B" stroke="#FDE68A" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="5.8" fill="#FFFBEB" fillOpacity="0.22" stroke="#0F1E3D" strokeWidth="1.5" />
          <path
            fill="#0F1E3D"
            d="M12.2 8.2c-1.5 0-2.5.75-2.5 1.85 0 1.2.95 1.72 2.38 2.02 1.1.24 1.48.46 1.48.94 0 .48-.53.8-1.37.8-.86 0-1.52-.28-2.06-.78l-.92 1.22c.68.62 1.56.98 2.68 1.04V16.4h1.18v-1.15c1.55-.18 2.48-1.02 2.48-2.08 0-1.2-.84-1.76-2.42-2.08-1.02-.22-1.42-.44-1.42-.88 0-.44.45-.73 1.18-.73.7 0 1.28.22 1.74.58l.86-1.16c-.55-.45-1.24-.74-2.03-.82V7.1h-1.18v1.1Z"
          />
        </svg>
      );
    case 'trakteer':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          {/* Trakteer signature crimson treat-cup badge */}
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="#BE123C" stroke="#FDA4AF" strokeWidth="1.4" />
          <path
            fill="#FFF1F2"
            d="M7.2 10.6c0-2.3 2.15-4.1 4.8-4.1s4.8 1.8 4.8 4.1c0 .58-.42 1.05-1 1.05H8.2c-.58 0-1-.47-1-1.05Z"
          />
          <circle cx="14.2" cy="6.6" r="1.4" fill="#FDE047" />
          <path
            fill="#FFE4E6"
            d="M8.1 12.4h7.8l-1.05 5.3a1.3 1.3 0 0 1-1.28 1.05h-3.14a1.3 1.3 0 0 1-1.28-1.05L8.1 12.4Z"
          />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            fill="#25D366"
            d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Z"
          />
          <path
            fill="#FFFFFF"
            d="M17.47 14.38c-.29-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.29-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.18-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z"
          />
        </svg>
      );
  }
}

export function SocialBrandIconsRow({
  instagramAria,
  tiktokAria,
  whatsappAria,
  variant = 'compact',
  groupLabels = {
    social: 'Social',
    website: 'Website',
    support: 'Support / Donations',
    contact: 'Contact',
  },
  onOpenQris,
  qrisLabel = 'QRIS (PapSky)',
}: SocialBrandIconsRowProps) {
  if (variant === 'compact') {
    const compactChannels: SocialChannel[] = [
      FOUNDER_SOCIAL_CHANNELS[0],
      FOUNDER_SOCIAL_CHANNELS[1],
      FOUNDER_SOCIAL_CHANNELS[2],
      FOUNDER_SOCIAL_CHANNELS[3],
      FOUNDER_WEBSITE_CHANNEL,
      ...FOUNDER_CONTACT_CHANNELS,
    ];
    return (
      <div className="flex flex-wrap items-center gap-2">
        {compactChannels.map((ch) => {
          const aria =
            ch.id === 'instagram'
              ? instagramAria
              : ch.id === 'tiktok'
              ? tiktokAria
              : ch.id === 'whatsapp'
              ? whatsappAria
              : `${ch.label} ${ch.handle}`;
          return (
            <a
              key={ch.id}
              href={ch.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={aria}
              title={`${ch.label} (${ch.handle})`}
              className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 hover:border-emerald-400 flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
            >
              <BrandGlyph id={ch.id} />
            </a>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Social */}
        <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-2.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
            {groupLabels.social}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {FOUNDER_SOCIAL_CHANNELS.map((ch) => (
              <a
                key={ch.id}
                href={ch.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 flex items-center justify-between gap-2 text-xs transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <BrandGlyph id={ch.id} />
                  <span className="min-w-0">
                    <span className="block font-bold text-white leading-tight">{ch.label}</span>
                    <span className="block text-[11px] text-emerald-300 truncate">{ch.handle}</span>
                  </span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        {/* Website & Contact */}
        <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-2.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
            {groupLabels.website} &amp; {groupLabels.contact}
          </p>
          <div className="space-y-2">
            <a
              href={FOUNDER_WEBSITE_CHANNEL.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 flex items-center justify-between gap-2 text-xs transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <BrandGlyph id="website" />
                <span className="min-w-0">
                  <span className="block font-bold text-white">{FOUNDER_WEBSITE_CHANNEL.label}</span>
                  <span className="block text-[11px] text-emerald-300 truncate">
                    {FOUNDER_IDENTITY.websiteDisplay}
                  </span>
                </span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />
            </a>

            {FOUNDER_CONTACT_CHANNELS.map((ch) => (
              <a
                key={ch.id}
                href={ch.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={whatsappAria}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 flex items-center justify-between gap-2 text-xs transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <BrandGlyph id={ch.id} />
                  <span className="min-w-0">
                    <span className="block font-bold text-white">{ch.label}</span>
                    <span className="block text-[11px] text-emerald-300 truncate">{ch.handle}</span>
                  </span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Support / Donations */}
      <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-2.5">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
          {groupLabels.support}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {FOUNDER_DONATION_CHANNELS.map((ch) => (
            <a
              key={ch.id}
              href={ch.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 flex items-center justify-between gap-2 text-xs transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <BrandGlyph id={ch.id} />
                <span className="min-w-0">
                  <span className="block font-bold text-white">{ch.label}</span>
                  <span className="block text-[11px] text-emerald-300 truncate">{ch.handle}</span>
                </span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />
            </a>
          ))}

          {onOpenQris && (
            <button
              type="button"
              onClick={onOpenQris}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white border border-emerald-400/40 flex items-center justify-center gap-2 text-xs font-bold transition-colors"
            >
              <span>{qrisLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
