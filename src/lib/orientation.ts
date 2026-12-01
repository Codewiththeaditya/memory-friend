// ---------------------------------------------------------------------------
// Orientation game — questions computed from the REAL current date/time.
// ---------------------------------------------------------------------------
// Nothing here is hard-coded: the day, the time of day, the month and
// the season all come from `new Date()` at play time, so the correct
// answers change every day. A festival question is added only in a
// month that has a clear Assam festival (January, April, October,
// November). All names are given in EN/HI/AS from the tables below.
// MoCA domain: Orientation. No timer; up to 3 tries per question.
// ---------------------------------------------------------------------------
import type { Lang } from './types';
import { shuffle } from './gameLogic';

export interface OrientationQuestion {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
}

const WEEKDAYS: Record<Lang, string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  as: ['দেওবাৰ', 'সোমবাৰ', 'মঙলবাৰ', 'বুধবাৰ', 'বৃহস্পতিবাৰ', 'শুকুৰবাৰ', 'শনিবাৰ'],
};

const MONTHS: Record<Lang, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  as: ['জানুৱাৰী', 'ফেব্ৰুৱাৰী', 'মাৰ্চ', 'এপ্ৰিল', 'মে’', 'জুন', 'জুলাই', 'আগষ্ট', 'ছেপ্টেম্বৰ', 'অক্টোবৰ', 'নৱেম্বৰ', 'ডিচেম্বৰ'],
};

export type Season = 'winter' | 'summer' | 'rainy' | 'autumn';

const SEASONS: Record<Lang, Record<Season, string>> = {
  en: { winter: 'Winter', summer: 'Summer', rainy: 'Rainy season', autumn: 'Autumn' },
  hi: { winter: 'सर्दी', summer: 'गर्मी', rainy: 'बरसात', autumn: 'पतझड़' },
  as: { winter: 'শীত', summer: 'গৰম', rainy: 'বৰষুণ', autumn: 'শৰৎ' },
};

/** Assam seasons by month (simple, familiar four-season split). */
export function seasonForMonth(month: number): Season {
  if (month <= 1 || month === 11) return 'winter';
  if (month >= 2 && month <= 5) return 'summer';
  if (month >= 6 && month <= 8) return 'rainy';
  return 'autumn';
}

export function timeOfDay(hour: number): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

const TIME_OF_DAY: Record<Lang, Record<string, string>> = {
  en: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night' },
  hi: { morning: 'सुबह', afternoon: 'दोपहर', evening: 'शाम', night: 'रात' },
  as: { morning: 'পুৱা', afternoon: 'দুপৰীয়া', evening: 'সন্ধিয়া', night: 'ৰাতি' },
};

/** Month (0-based) -> the well-known Assam festival in that month, if any. */
const FESTIVAL_BY_MONTH: Record<number, Record<Lang, string>> = {
  0: { en: 'Magh Bihu', hi: 'माघ बिहू', as: 'মাঘ বিহু' },
  3: { en: 'Bohag Bihu', hi: 'बोहाग बिहू', as: 'বহাগ বিহু' },
  9: { en: 'Durga Puja', hi: 'दुर्गा पूजा', as: 'দুৰ্গা পূজা' },
  10: { en: 'Diwali', hi: 'दिवाली', as: 'দীপাৱলী' },
};

const QUESTION_TEXT: Record<Lang, { day: string; time: string; month: string; season: string; festival: string }> = {
  en: {
    day: 'What day is it today?',
    time: 'Is it morning, afternoon, evening or night now?',
    month: 'Which month is it now?',
    season: 'Which season is it now?',
    festival: 'Which festival is celebrated in this month?',
  },
  hi: {
    day: 'आज कौन-सा दिन है?',
    time: 'अभी सुबह, दोपहर, शाम या रात है?',
    month: 'अभी कौन-सा महीना है?',
    season: 'अभी कौन-सा मौसम है?',
    festival: 'इस महीने कौन-सा त्योहार मनाया जाता है?',
  },
  as: {
    day: 'আজি কি বাৰ?',
    time: 'এতিয়া পুৱা, দুপৰীয়া, সন্ধিয়া নে ৰাতি?',
    month: 'এতিয়া কোনটো মাহ?',
    season: 'এতিয়া কোনটো ঋতু?',
    festival: 'এই মাহত কোনটো উৎসৱ পালন কৰা হয়?',
  },
};

function pickOptions(correct: string, distractors: string[], rand: () => number): { options: string[]; answerIndex: number } {
  const options = shuffle([correct, ...distractors.slice(0, 3)], rand);
  return { options, answerIndex: options.indexOf(correct) };
}

/**
 * Build the orientation questions for `now` in `lang`.
 * Returns 4 questions, or 5 when the month has a festival.
 */
export function buildOrientationQuestions(
  now: Date,
  lang: Lang,
  rand: () => number = Math.random,
): OrientationQuestion[] {
  const text = QUESTION_TEXT[lang];
  const dayIdx = now.getDay();
  const monthIdx = now.getMonth();
  const tod = timeOfDay(now.getHours());
  const season = seasonForMonth(monthIdx);

  const questions: OrientationQuestion[] = [];

  const dayOpts = pickOptions(
    WEEKDAYS[lang][dayIdx],
    WEEKDAYS[lang].filter((_, i) => i !== dayIdx),
    rand,
  );
  questions.push({ id: 'day', question: text.day, ...dayOpts });

  const timeOpts = pickOptions(
    TIME_OF_DAY[lang][tod],
    Object.values(TIME_OF_DAY[lang]).filter((v) => v !== TIME_OF_DAY[lang][tod]),
    rand,
  );
  questions.push({ id: 'time', question: text.time, ...timeOpts });

  const monthOpts = pickOptions(
    MONTHS[lang][monthIdx],
    MONTHS[lang].filter((_, i) => i !== monthIdx),
    rand,
  );
  questions.push({ id: 'month', question: text.month, ...monthOpts });

  const seasonOpts = pickOptions(
    SEASONS[lang][season],
    Object.values(SEASONS[lang]).filter((v) => v !== SEASONS[lang][season]),
    rand,
  );
  questions.push({ id: 'season', question: text.season, ...seasonOpts });

  const festival = FESTIVAL_BY_MONTH[monthIdx];
  if (festival) {
    const allFestivals = Object.values(FESTIVAL_BY_MONTH).map((f) => f[lang]);
    const festOpts = pickOptions(
      festival[lang],
      allFestivals.filter((f) => f !== festival[lang]),
      rand,
    );
    questions.push({ id: 'festival', question: text.festival, ...festOpts });
  }

  return questions;
}
