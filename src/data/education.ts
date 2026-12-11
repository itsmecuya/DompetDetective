import { ExperienceMode } from '../types/dompet';

export interface QuizQuestion {
  id: string;
  topic: string;
  modes: ExperienceMode[];
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  xpReward: number;
}

export interface EscapeRoomStage {
  id: string;
  title: string;
  story: string;
  clue: string;
  options: { label: string; isCorrect: boolean; feedback: string }[];
}

export const FINANCIAL_QUIZZES: QuizQuestion[] = [
  {
    id: 'quiz-needs-wants-1',
    topic: 'Needs vs. Wants',
    modes: ['junior', 'teen', 'pro'],
    question:
      'You have Rp30.000 left today. You need a notebook for tomorrow’s math class (Rp18.000), and you also see a limited-edition keychain (Rp25.000). What does a smart Dompet Detective do first?',
    options: [
      'Buy the keychain first and hope to borrow paper tomorrow',
      'Buy the notebook (Need) first and save the remaining Rp12.000',
      'Spend Rp30.000 on snacks so neither problem exists',
    ],
    correctIndex: 1,
    explanation:
      'Needs keep your daily life and learning running smoothly. Covering Needs first lets you save the leftover Rp12.000 toward Wants later!',
    xpReward: 45,
  },
  {
    id: 'quiz-saving-first',
    topic: 'Saving vs. Spending',
    modes: ['junior', 'teen', 'pro'],
    question:
      'What is the golden "Pay Yourself First" rule when you receive Rp100.000 allowance or income?',
    options: [
      'Set aside a fixed savings portion (like 20% = Rp20.000) immediately before spending',
      'Wait until the end of the month and save only if coins remain',
      'Spend everything fast so inflation cannot touch it',
    ],
    correctIndex: 0,
    explanation:
      'Moving Rp20.000 into your savings goal right away guarantees progress instead of hoping money is left over.',
    xpReward: 50,
  },
  {
    id: 'quiz-emergency-fund',
    topic: 'Emergency Fund',
    modes: ['teen', 'pro'],
    question:
      'Why does an Emergency Fund exist separately from a Dream Wishlist goal like new headphones?',
    options: [
      'So sudden surprises (broken tire, urgent medicine) don’t force debt or ruin your wishlist',
      'Because banks give extra stickers only for emergency accounts',
      'So you can spend it on flash sales without guilt',
    ],
    correctIndex: 0,
    explanation:
      'An emergency fund acts as a shield against unexpected costs, keeping your long-term savings and peace of mind safe.',
    xpReward: 55,
  },
  {
    id: 'quiz-profit-loss',
    topic: 'Profit & Loss',
    modes: ['junior', 'teen', 'pro'],
    question:
      'You spend Rp40.000 on lemons, tea, and cups, and sell 12 drinks at Rp5.000 each. What is your net profit?',
    options: ['Rp60.000 profit', 'Rp20.000 profit', 'Rp10.000 loss'],
    correctIndex: 1,
    explanation:
      'Revenue is 12 × Rp5.000 = Rp60.000. Subtracting Rp40.000 in costs leaves Rp20.000 real profit!',
    xpReward: 60,
  },
  {
    id: 'quiz-budget-503020',
    topic: 'Budgeting',
    modes: ['pro', 'teen'],
    question:
      'Under the classic 50 / 30 / 20 guideline, if monthly income is Rp2.000.000, how much goes to Savings & Goals?',
    options: ['Rp200.000 (10%)', 'Rp400.000 (20%)', 'Rp1.000.000 (50%)'],
    correctIndex: 1,
    explanation:
      '50% (Rp1.000.000) covers Needs, 30% (Rp600.000) covers Wants, and 20% (Rp400.000) builds Savings & Emergency Funds.',
    xpReward: 60,
  },
];

export const ESCAPE_ROOM_STAGES: EscapeRoomStage[] = [
  {
    id: 'stage-1',
    title: 'Vault Door 1: The Missing Snack Leak',
    story: 'Detective, the Vault Lock needs a 1-week snack budget rescue! You spent Rp15.000 every afternoon for 6 days on impulse drinks.',
    clue: 'Total spent = 6 × Rp15.000. If you bring water from home 4 of those days, how much do you save?',
    options: [
      { label: 'Rp45.000 saved', isCorrect: false, feedback: 'Check again: 4 days × Rp15.000!' },
      { label: 'Rp60.000 saved', isCorrect: true, feedback: 'Click! Vault Door 1 opens — 4 × Rp15.000 = Rp60.000 rescued!' },
      { label: 'Rp90.000 saved', isCorrect: false, feedback: 'Rp90.000 is the full 6 days, not 4 days.' },
    ],
  },
  {
    id: 'stage-2',
    title: 'Vault Door 2: The Needs vs. Wants Cipher',
    story: 'Three items sit on the desk before payday: Bus fare (Rp24.000), Internet quota for homework (Rp30.000), and Glowing phone case (Rp45.000). You only have Rp60.000.',
    clue: 'Which combination covers ALL Needs and keeps change for savings?',
    options: [
      {
        label: 'Bus fare + Phone case (Rp69.000)',
        isCorrect: false,
        feedback: 'Over budget by Rp9.000 and skips homework quota!',
      },
      {
        label: 'Bus fare + Internet quota (Rp54.000, saving Rp6.000)',
        isCorrect: true,
        feedback: 'Vault Door 2 unlocks! Every Need is covered with Rp6.000 left to save.',
      },
      {
        label: 'Internet quota + Phone case (Rp75.000)',
        isCorrect: false,
        feedback: 'Too pricey—you would have to walk without bus fare!',
      },
    ],
  },
  {
    id: 'stage-3',
    title: 'Final Vault: The Mini Business Margin',
    story: 'To escape with the Golden Ledger, price your homemade cookies fairly. Each box costs Rp12.000 to bake.',
    clue: 'If you want Rp8.000 profit per box and sell 5 boxes, what must the selling price per box be?',
    options: [
      { label: 'Rp16.000 per box', isCorrect: false, feedback: 'That only gives Rp4.000 profit per box.' },
      { label: 'Rp20.000 per box', isCorrect: true, feedback: 'CHAMBER UNLOCKED! Rp12.000 cost + Rp8.000 profit = Rp20.000/box (Rp40.000 total profit)!' },
      { label: 'Rp24.000 per box', isCorrect: false, feedback: 'That makes Rp12.000 profit per box, more than the target Rp8.000.' },
    ],
  },
];

export const EDUCATION_CARDS: Array<{
  id: string;
  title: string;
  summary: string;
  example: string;
  modes: ExperienceMode[];
}> = [
  {
    id: 'edu-needs-wants',
    title: 'Needs vs. Wants Radar',
    summary: 'Needs are essentials for health, school, or work. Wants are fun extras you can plan and save for.',
    example: 'School shoes = Need. Limited sticker pack = Want.',
    modes: ['junior', 'teen', 'pro'],
  },
  {
    id: 'edu-503020',
    title: 'Smart Jar Budgeting',
    summary: 'Divide money as soon as it arrives: Essentials first, Savings second, Fun third.',
    example: 'From Rp50.000: Rp25.000 essentials, Rp15.000 fun, Rp10.000 celengan.',
    modes: ['junior', 'teen', 'pro'],
  },
  {
    id: 'edu-emergency',
    title: 'Your Financial Umbrella',
    summary: 'An Emergency Fund protects you when unexpected repairs or medical needs appear.',
    example: 'Even Rp200.000 saved prevents borrowing when a bike tire bursts.',
    modes: ['teen', 'pro'],
  },
  {
    id: 'edu-profit',
    title: 'Mini Business Profit Math',
    summary: 'Revenue is all money coming in; Profit is what stays AFTER subtracting ingredient and tool costs.',
    example: 'Sold Rp100.000 minus Rp65.000 supplies = Rp35.000 real profit.',
    modes: ['junior', 'teen', 'pro'],
  },
];
