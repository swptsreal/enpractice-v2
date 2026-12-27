/**
 * The Lexi asset library (25 solo stickers: 10 core moods, 10+1 extended
 * expressive stickers, and 4 IELTS Band Rank evolution stickers).
 *
 * Kept in its own module so Lexi.jsx exports only the component (react-refresh).
 * Reserve roster "Lexi & Friends" (Sylla & Lingo) stays in `_design/assets/`
 * until social/friends features ship.
 */
export const LEXI_MOODS = {
    /* Core 10 moods */
    idle: { file: 'lexi-yes', w: 299, h: 317 },
    happy: { file: 'lexi-yeah', w: 332, h: 346 },
    sad: { file: 'lexi-cry', w: 256, h: 345 },
    thinking: { file: 'lexi-study-2', w: 285, h: 334 },
    celebrate: { file: 'lexi-laugh', w: 285, h: 351 },
    explain: { file: 'lexi-study-1', w: 277, h: 334 },
    sleepy: { file: 'lexi-sleep', w: 276, h: 309 },
    excited: { file: 'lexi-love', w: 309, h: 322 },
    approve: { file: 'lexi-like', w: 284, h: 351 },
    coffee: { file: 'lexi-cup', w: 322, h: 320 },
    /* Extended 10+1 expressive Lexi stickers */
    hi: { file: 'lexi-hi', w: 468, h: 582 },
    cheerful: { file: 'lexi-happy', w: 431, h: 555 },
    haha: { file: 'lexi-haha', w: 405, h: 559 },
    congrats: { file: 'lexi-congratulation', w: 498, h: 555 },
    ok: { file: 'lexi-ok', w: 451, h: 582 },
    reading: { file: 'lexi-reading', w: 413, h: 553 },
    think: { file: 'lexi-think', w: 470, h: 582 },
    wow: { file: 'lexi-wow', w: 393, h: 555 },
    sadSoft: { file: 'lexi-sad', w: 379, h: 555 },
    sleepySoft: { file: 'lexi-sleepy', w: 438, h: 555 },
    studyChill: { file: 'lexi-study-chill', w: 360, h: 426 },
    /* 4 IELTS Band Rank evolution stickers */
    rankBeginner: { file: 'lexi-beginner', w: 320, h: 320 },
    rankTryhard: { file: 'lexi-tryhard', w: 320, h: 320 },
    rankAdvanced: { file: 'lexi-advanced', w: 320, h: 320 },
    rankGraduated: { file: 'lexi-graduated', w: 320, h: 320 },
};

export const LEXI_RANK_TIERS = [
    { mood: 'rankBeginner', range: '3.0–4.5', minBand: 0, maxBand: 4.5 },
    { mood: 'rankTryhard', range: '4.5–6.5', minBand: 4.5, maxBand: 6.5 },
    { mood: 'rankAdvanced', range: '6.5–7.5', minBand: 6.5, maxBand: 7.5 },
    { mood: 'rankGraduated', range: '7.5–9.0', minBand: 7.5, maxBand: 9.0 },
];

/** Map an IELTS band (or target band) to the matching Lexi Band Rank sticker. */
export function getLexiRankMood(band) {
    const n = Number(band);
    if (!Number.isFinite(n) || n <= 0) return 'rankBeginner';
    if (n >= 7.5) return 'rankGraduated';
    if (n >= 6.5) return 'rankAdvanced';
    if (n >= 4.5) return 'rankTryhard';
    return 'rankBeginner';
}

export const LEXI_SIZES = {
    xs: { box: 'size-10', w: 40 },
    sm: { box: 'size-14', w: 56 },
    md: { box: 'size-[88px]', w: 88 },
    lg: { box: 'w-[120px] h-[120px]', w: 120 },
    xl: { box: 'w-[200px] h-[200px]', w: 200 },
};
