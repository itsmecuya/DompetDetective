export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export const APP_CHANGELOG: readonly ChangelogEntry[] = [
  {
    version: '2.0.0',
    date: '2026-12-11',
    title: 'Phase 3–6: Detective Intelligence, Multi-Wallet & Offline PWA',
    highlights: [
      'Multi-wallet ledger (Cash, Bank, E-Wallet, Savings) with instant transfers and fees',
      'Split transactions, refund/cashback linking, and payday cycle budgeting (days 1–28)',
      'Recurring bills & income engine with 80% warning and 100% over-budget alerts',
      'Detective Intelligence A–H: Safe-to-Spend, 5-Rule Anomaly Detector, Survival Mode, Leak Map, Case Report Dossier (MD + Print/HTML), Unified What-If Simulator, 6-Axis Financial DNA Radar, and Impulse Cooling Vault',
      'Offline Bank/E-Wallet CSV Importer with Indonesian/US format auto-detection & dedup',
      'Adaptive Academy Coach, Daily Micro-Tips, Streak Freeze protection & optional Minimal Gamification Mode',
      'Optional Zero-PII BYOK AI Coach, Installable Offline PWA, and 12-Language Parity',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-11-30',
    title: 'Phase 1–2: AES-256 Vault, Google Drive Sync & Debt Payoff',
    highlights: [
      'Google Sign-In + Drive AppData encrypted backup, Safe Merge, and Conflict Resolver UI',
      'Local DDENC2 AES-256-GCM encrypted JSON export/import interoperable with Android',
      'Debt & Receivable Ledger with Snowball vs Avalanche interactive payoff simulator',
      '12-language dynamic localization including full Arabic RTL layout mirroring',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-11-15',
    title: 'Phase 0: Offline-First Foundation',
    highlights: [
      'IndexedDB + LocalStorage offline vault with Rp0 core principle and Privacy Mask mode',
      'Money Mysteries detector, Dream Wishlist goals, Money Time Machine, and Detective Academy',
    ],
  },
];

export const APP_PRIVACY_AUDIT: readonly string[] = [
  'Rp0 Core Promise: Zero ads, zero paywalls, and zero financial feature gating',
  'Zero Server Financial Storage: Transactions, wallets, goals, debts, and notes stay in your local browser vault or your own personal Google Drive',
  'Zero-Knowledge Encryption: Local/Drive JSON backups can use AES-256-GCM (PBKDF2-SHA256) where passphrases never leave your device',
  'Optional Zero-PII BYOK Coach: Sends only anonymous ratios & percentages with session-only API key memory',
];
