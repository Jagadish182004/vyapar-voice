import { SEED_ITEMS, SELLER_PROFILE } from '../data/seedData';

/* ------------------------------------------------------------------
 *  Formatting / Phone helpers
 * ------------------------------------------------------------------ */
export function formatINR(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function normalizeWhatsAppPhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '919000000099';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  if (digits.length === 13 && digits.startsWith('091')) return `91${digits.slice(3)}`;
  return digits;
}

/* ------------------------------------------------------------------
 *  Date helpers (IST)
 * ------------------------------------------------------------------ */
export function getNowISTDate() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
}
export function formatISODate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
export function getTodayIST() {
  return formatISODate(getNowISTDate());
}
export function addDaysToTodayIST(daysToAdd) {
  const d = getNowISTDate();
  d.setDate(d.getDate() + (Number(daysToAdd) || 0));
  return formatISODate(d);
}
export function resolveNextWeekdayIST(dayName) {
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const targetIdx = days.indexOf(String(dayName || '').toLowerCase());
  const nowIST = getNowISTDate();
  if (targetIdx === -1) {
    nowIST.setDate(nowIST.getDate() + 7);
    return formatISODate(nowIST);
  }
  const currentIdx = nowIST.getDay();
  let diff = (targetIdx - currentIdx + 7) % 7;
  if (diff === 0) diff = 7;
  nowIST.setDate(nowIST.getDate() + diff);
  return formatISODate(nowIST);
}

/* ------------------------------------------------------------------
 *  Indic → Latin transliteration
 *  Covers: Tamil, Devanagari (Hindi/Marathi), Bengali, Kannada,
 *  Telugu, Malayalam. Idempotent for already-Latin input.
 * ------------------------------------------------------------------ */
const CHAR_MAP = {
  // ---------- Tamil ----------
  'அ': 'a', 'ஆ': 'aa', 'இ': 'i', 'ஈ': 'ee', 'உ': 'u', 'ஊ': 'oo',
  'எ': 'e', 'ஏ': 'ae', 'ஐ': 'ai', 'ஒ': 'o', 'ஓ': 'oo', 'ஔ': 'au',
  'க': 'ka', 'ங': 'nga', 'ச': 'cha', 'ஜ': 'ja', 'ஞ': 'gna', 'ட': 'ta',
  'ண': 'na', 'த': 'tha', 'ந': 'na', 'ன': 'na', 'ப': 'pa', 'ம': 'ma',
  'ய': 'ya', 'ர': 'ra', 'ற': 'ra', 'ல': 'la', 'ள': 'la', 'ழ': 'zha',
  'வ': 'va', 'ஶ': 'sha', 'ஷ': 'sha', 'ஸ': 'sa', 'ஹ': 'ha',
  'ா': 'a', 'ி': 'i', 'ீ': 'ee', 'ு': 'u', 'ூ': 'oo', 'ெ': 'e',
  'ே': 'ae', 'ை': 'ai', 'ொ': 'o', 'ோ': 'oo', 'ௌ': 'au', '்': '',
  // ---------- Devanagari ----------
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo',
  'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
  'क': 'ka', 'ख': 'kha', 'ग': 'ga', 'घ': 'gha', 'ङ': 'nga',
  'च': 'cha', 'छ': 'chha', 'ज': 'ja', 'झ': 'jha', 'ञ': 'gnya',
  'ट': 'ta', 'ठ': 'tha', 'ड': 'da', 'ढ': 'dha', 'ण': 'na',
  'त': 'ta', 'थ': 'tha', 'द': 'da', 'ध': 'dha', 'न': 'na',
  'प': 'pa', 'फ': 'pha', 'ब': 'ba', 'भ': 'bha', 'म': 'ma',
  'य': 'ya', 'र': 'ra', 'ल': 'la', 'व': 'va', 'श': 'sha', 'ष': 'sha', 'स': 'sa', 'ह': 'ha',
  'ा': 'a', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', '्': '',
  // ---------- Bengali ----------
  'অ': 'a', 'আ': 'aa', 'ই': 'i', 'ঈ': 'ee', 'উ': 'u', 'ঊ': 'oo',
  'ঋ': 'ri', 'এ': 'e', 'ঐ': 'ai', 'ও': 'o', 'ঔ': 'au',
  'ক': 'ka', 'খ': 'kha', 'গ': 'ga', 'ঘ': 'gha', 'ঙ': 'nga',
  'চ': 'cha', 'ছ': 'chha', 'জ': 'ja', 'ঝ': 'jha', 'ঞ': 'gnya',
  'ট': 'ta', 'ঠ': 'tha', 'ড': 'da', 'ঢ': 'dha', 'ণ': 'na',
  'ত': 'ta', 'থ': 'tha', 'দ': 'da', 'ধ': 'dha', 'ন': 'na',
  'প': 'pa', 'ফ': 'pha', 'ব': 'ba', 'ভ': 'bha', 'ম': 'ma',
  'য': 'ya', 'র': 'ra', 'ল': 'la', 'শ': 'sha', 'ষ': 'sha', 'স': 'sa', 'হ': 'ha',
  'য়': 'ya', 'ড়': 'ra', 'ঢ়': 'rha',
  'া': 'a', 'ি': 'i', 'ী': 'ee', 'ু': 'u', 'ূ': 'oo', 'ৃ': 'ri',
  'ে': 'e', 'ৈ': 'ai', 'ো': 'o', 'ৌ': 'au', '্': '',
  'ং': 'ng', 'ঃ': 'h', 'ঁ': '',
  // ---------- Kannada ----------
  'ಅ': 'a', 'ಆ': 'aa', 'ಇ': 'i', 'ಈ': 'ee', 'ಉ': 'u', 'ಊ': 'oo',
  'ಋ': 'ru', 'ಎ': 'e', 'ಏ': 'ee', 'ಐ': 'ai', 'ಒ': 'o', 'ಓ': 'oo', 'ಔ': 'au',
  'ಕ': 'ka', 'ಖ': 'kha', 'ಗ': 'ga', 'ಘ': 'gha', 'ಙ': 'nga',
  'ಚ': 'cha', 'ಛ': 'chha', 'ಜ': 'ja', 'ಝ': 'jha', 'ಞ': 'gnya',
  'ಟ': 'ta', 'ಠ': 'tha', 'ಡ': 'da', 'ಢ': 'dha', 'ಣ': 'na',
  'ತ': 'tha', 'ಥ': 'tha', 'ದ': 'da', 'ಧ': 'dha', 'ನ': 'na',
  'ಪ': 'pa', 'ಫ': 'pha', 'ಬ': 'ba', 'ಭ': 'bha', 'ಮ': 'ma',
  'ಯ': 'ya', 'ರ': 'ra', 'ಲ': 'la', 'ವ': 'va', 'ಶ': 'sha', 'ಷ': 'sha', 'ಸ': 'sa', 'ಹ': 'ha', 'ಳ': 'la',
  'ಾ': 'a', 'ಿ': 'i', 'ೀ': 'ee', 'ು': 'u', 'ೂ': 'oo', 'ೃ': 'ru',
  'ೆ': 'e', 'ೇ': 'ee', 'ೈ': 'ai', 'ೊ': 'o', 'ೋ': 'oo', 'ೌ': 'au', '್': '',
  'ಂ': 'm', 'ಃ': 'h',
  // ---------- Telugu ----------
  'అ': 'a', 'ఆ': 'aa', 'ఇ': 'i', 'ఈ': 'ee', 'ఉ': 'u', 'ఊ': 'oo',
  'ఋ': 'ru', 'ఎ': 'e', 'ఏ': 'ee', 'ఐ': 'ai', 'ఒ': 'o', 'ఓ': 'oo', 'ఔ': 'au',
  'క': 'ka', 'ఖ': 'kha', 'గ': 'ga', 'ఘ': 'gha', 'ఙ': 'nga',
  'చ': 'cha', 'ఛ': 'chha', 'జ': 'ja', 'ఝ': 'jha', 'ఞ': 'gnya',
  'ట': 'ta', 'ఠ': 'tha', 'డ': 'da', 'ఢ': 'dha', 'ణ': 'na',
  'త': 'tha', 'థ': 'tha', 'ద': 'da', 'ధ': 'dha', 'న': 'na',
  'ప': 'pa', 'ఫ': 'pha', 'బ': 'ba', 'భ': 'bha', 'మ': 'ma',
  'య': 'ya', 'ర': 'ra', 'ల': 'la', 'వ': 'va', 'శ': 'sha', 'ష': 'sha', 'స': 'sa', 'హ': 'ha', 'ళ': 'la',
  'ా': 'a', 'ి': 'i', 'ీ': 'ee', 'ు': 'u', 'ూ': 'oo', 'ృ': 'ru',
  'ె': 'e', 'ే': 'ee', 'ై': 'ai', 'ొ': 'o', 'ో': 'oo', 'ౌ': 'au', '్': '',
  'ం': 'm', 'ః': 'h',
  // ---------- Malayalam ----------
  'അ': 'a', 'ആ': 'aa', 'ഇ': 'i', 'ഈ': 'ee', 'ഉ': 'u', 'ഊ': 'oo',
  'ഋ': 'ru', 'എ': 'e', 'ഏ': 'ee', 'ഐ': 'ai', 'ഒ': 'o', 'ഓ': 'oo', 'ഔ': 'au',
  'ക': 'ka', 'ഖ': 'kha', 'ഗ': 'ga', 'ഘ': 'gha', 'ങ': 'nga',
  'ച': 'cha', 'ഛ': 'chha', 'ജ': 'ja', 'ഝ': 'jha', 'ഞ': 'gnya',
  'ട': 'ta', 'ഠ': 'tha', 'ഡ': 'da', 'ഢ': 'dha', 'ണ': 'na',
  'ത': 'tha', 'ഥ': 'tha', 'ദ': 'da', 'ധ': 'dha', 'ന': 'na',
  'പ': 'pa', 'ഫ': 'pha', 'ബ': 'ba', 'ഭ': 'bha', 'മ': 'ma',
  'യ': 'ya', 'ര': 'ra', 'ല': 'la', 'വ': 'va', 'ശ': 'sha', 'ഷ': 'sha', 'സ': 'sa', 'ഹ': 'ha', 'ള': 'la', 'ഴ': 'zha', 'റ': 'ra',
  'ാ': 'a', 'ി': 'i', 'ീ': 'ee', 'ു': 'u', 'ൂ': 'oo', 'ൃ': 'ru',
  'െ': 'e', 'േ': 'ee', 'ൈ': 'ai', 'ൊ': 'o', 'ോ': 'oo', 'ൌ': 'au', '്': '',
  'ം': 'm', 'ഃ': 'h',
};

export function normalizeIndicToLatin(input = '') {
  let out = '';
  for (const ch of String(input || '').toLowerCase()) {
    out += CHAR_MAP[ch] !== undefined ? CHAR_MAP[ch] : ch;
  }
  return out
    .replace(/aa+/g, 'a')
    .replace(/ee+/g, 'i')
    .replace(/oo+/g, 'u')
    .replace(/\s+/g, ' ')
    .trim();
}

function phoneticKey(str = '') {
  return normalizeIndicToLatin(str)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/nn+/g, 'n')
    .replace(/mm+/g, 'm')
    .replace(/ll+/g, 'l')
    .replace(/tt+/g, 't')
    .replace(/dd+/g, 'd')
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/dh/g, 'd')
    .replace(/sh|ch/g, 's')
    .replace(/v/g, 'w')
    .replace(/[aeiou]+/g, 'a')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeSpokenNumbersAndMonths(text) {
  let clean = normalizeIndicToLatin(text);

  const wordMap = {
    naappadhu: '40', irupathu: '20', muppathu: '30', aimpathu: '50',
    nooru: '100', 'saat hazaar': '7000', 'das hazaar': '10000',
    bees: '20', tees: '30', chalis: '40', pachas: '50', sau: '100',
  };
  Object.entries(wordMap).forEach(([word, num]) => {
    clean = clean.replace(new RegExp(`\\b${word}\\b`, 'g'), num);
  });

  clean = clean.replace(/(\d+(?:\.\d+)?)\s*k\b/g, (_, n) => String(Math.round(parseFloat(n) * 1000)));
  clean = clean.replace(/(\d),(\d)/g, '$1$2');
  return clean;
}

/* ------------------------------------------------------------------
 *  Due-date parser
 * ------------------------------------------------------------------ */
export function resolveVoiceDueDateIST(normalizedText) {
  const text = String(normalizedText || '').toLowerCase();

  // 1. ISO YYYY-MM-DD
  const isoMatch = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  // 2. DD/MM/YYYY or DD-MM (valid day 1-31, month 1-12)
  const slashMatch = text.match(/\b(0?[1-9]|[12]\d|3[01])[/-](0?[1-9]|1[0-2])(?:[/-](20\d{2}))?\b/);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]) - 1;
    const year = slashMatch[3] ? Number(slashMatch[3]) : getNowISTDate().getFullYear();
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime())) return formatISODate(d);
  }

  // 3. "in/coming/upcoming/after/within 15 days"
  const relDays = text.match(
    /\b(?:in|coming|upcoming|next|after|within)\s+(\d{1,3})\s*(?:days?|day|naal|din)\b/i
  );
  if (relDays) return addDaysToTodayIST(Number(relDays[1]));

  // 4. Bare "15 days" (only if not followed by rate)
  const bareDays = text.match(/\b(\d{1,3})\s*(?:days?|day)\b/i);
  if (bareDays && !/\brate\b/.test(text.slice(0, text.indexOf(bareDays[0])))) {
    return addDaysToTodayIST(Number(bareDays[1]));
  }

  if (/\b(today|aaj|inaiku|inraiku)\b/i.test(text)) return getTodayIST();
  if (/\b(tomorrow|kal|naalai)\b/i.test(text)) return addDaysToTodayIST(1);

  // 5. "15 december" / "december 15"
  const months = {
    jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
    apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
    aug: 7, august: 7, sep: 8, sept: 8, september: 8,
    oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
  };
  const dayFirst = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i
  );
  const monthFirst = text.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i
  );
  const monthToken = dayFirst?.[2] || monthFirst?.[1];
  const dayToken = dayFirst?.[1] || monthFirst?.[2];
  if (monthToken && dayToken) {
    const mIdx = months[monthToken.toLowerCase()];
    const dayNum = Number(dayToken);
    const nowIST = getNowISTDate();
    let targetYear = nowIST.getFullYear();
    const candidate = new Date(targetYear, mIdx, dayNum);
    if (candidate < new Date(nowIST.getFullYear(), nowIST.getMonth(), nowIST.getDate())) {
      targetYear += 1;
    }
    return formatISODate(new Date(targetYear, mIdx, dayNum));
  }

  // 6. Weekday
  const weekday = text.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);
  if (weekday) return resolveNextWeekdayIST(weekday[1]);

  return addDaysToTodayIST(7);
}

/* ------------------------------------------------------------------
 *  Buyer matching
 * ------------------------------------------------------------------ */
export function findMatchingParties(rawParty, buyers) {
  if (!rawParty || !Array.isArray(buyers) || buyers.length === 0) return [];
  const cleanedRaw = String(rawParty)
    .replace(/-ku\b|-ke\b|-ki\b|-ge\b|\b(to|ka|ko|ke liye|se|for|buyer|party|name)\b/gi, ' ')
    .trim();
  if (!cleanedRaw) return [];

  const queryNorm = normalizeIndicToLatin(cleanedRaw).toLowerCase();
  const queryPhon = phoneticKey(cleanedRaw);
  const queryTokens = queryNorm.split(/\s+/).filter((t) => t.length >= 2);
  const queryPhonTokens = queryPhon.split(/\s+/).filter((t) => t.length >= 2);

  const scored = buyers
    .map((b) => {
      const buyerNorm = normalizeIndicToLatin(b.name).toLowerCase();
      const buyerPhon = phoneticKey(b.name);
      const buyerWords = buyerNorm.split(/\s+/).filter(Boolean);
      const buyerPhonWords = buyerPhon.split(/\s+/).filter(Boolean);
      const firstWord = buyerWords[0] || '';
      const firstPhon = buyerPhonWords[0] || '';

      let score = 0;
      if (buyerNorm === queryNorm || buyerPhon === queryPhon) {
        score = 100;
      } else if (
        buyerNorm.startsWith(queryNorm) ||
        queryNorm.startsWith(buyerNorm) ||
        (firstPhon.length >= 3 &&
          (firstPhon === queryPhon || queryPhon.includes(firstPhon) || firstPhon.includes(queryPhon)))
      ) {
        score = 88;
      } else if (
        (firstWord && queryTokens.includes(firstWord)) ||
        (firstPhon && queryPhonTokens.includes(firstPhon))
      ) {
        score = 80;
      } else if (
        (firstWord && queryNorm.includes(firstWord)) ||
        (buyerPhon.includes(queryPhon) && queryPhon.length >= 3)
      ) {
        score = 70;
      }

      return { buyer: b, score };
    })
    .filter((entry) => entry.score >= 70)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return [];
  const topScore = scored[0].score;
  return scored.filter((s) => s.score >= topScore - 10).map((s) => s.buyer).slice(0, 3);
}

function extractCandidateParty(normalizedText, buyers) {
  // 1. Explicit markers
  const markerMatch = normalizedText.match(
    /\b(?:buyer|party|name|to|for)\s+([a-z0-9.'\s]{2,35}?)(?=\s+(?:\d+|credit|cash|belt|belts|wallet|wallets|shoe|shoes|bag|bags|in|coming|upcoming|next|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|$)/i
  );
  if (markerMatch && markerMatch[1]) return markerMatch[1].trim();

  // 2. Suffix "-ku / -ke / -ki / -ge"
  const suffixMatch = normalizedText.match(/\b([a-z.'\s]{2,35}?)(?:-ku\b|-ke\b|-ki\b|-ge\b)/i);
  if (suffixMatch && suffixMatch[1]) {
    const candidate = suffixMatch[1]
      .replace(/^(?:in|coming|upcoming|next|after|within|\d+\s*days?|today|tomorrow)\b/gi, '')
      .trim();
    if (candidate.length >= 2) return candidate;
  }

  // 3. Scan local buyers by normalized & phonetic first/full name
  const textPhon = phoneticKey(normalizedText);
  for (const b of buyers) {
    const firstNorm = normalizeIndicToLatin(b.name).split(/\s+/)[0] || '';
    const firstPhon = phoneticKey(b.name).split(/\s+/)[0] || '';
    if (
      (firstNorm.length >= 3 && new RegExp(`\\b${firstNorm}\\b`, 'i').test(normalizedText)) ||
      (firstPhon.length >= 3 && new RegExp(`\\b${firstPhon}\\b`, 'i').test(textPhon))
    ) {
      return b.name;
    }
  }

  // 4. Fallback: first words before a number
  const beforeNum = normalizedText.match(/^([a-z.'\s]{2,30}?)\s+\d+/i);
  if (beforeNum && beforeNum[1]) {
    const stripped = beforeNum[1]
      .replace(/\b(?:in|coming|upcoming|next|after|within|days?|day|credit|cash|rate|anupinen)\b/gi, '')
      .trim();
    if (stripped.length >= 2) return stripped;
  }

  return '';
}

/* ------------------------------------------------------------------
 *  Main parser
 * ------------------------------------------------------------------ */
export function parseVoiceTranscript(
  rawTranscript,
  buyers,
  confidence = 0.92,
  language = 'Tanglish (ta-IN)',
  itemsCatalog = SEED_ITEMS
) {
  const normalized = normalizeSpokenNumbersAndMonths(rawTranscript);
  const rawParty = extractCandidateParty(normalized, buyers);
  const matchedParties = findMatchingParties(rawParty, buyers);

  let matchedItem = itemsCatalog[0] || SEED_ITEMS[0];
  for (const item of itemsCatalog) {
    const aliases = item.aliases || [item.name.toLowerCase()];
    if (
      aliases.some((alias) => normalized.includes(normalizeIndicToLatin(alias))) ||
      normalized.includes(normalizeIndicToLatin(item.name))
    ) {
      matchedItem = item;
      break;
    }
  }

  // Strip ALL date-ish tokens before extracting numbers
  const withoutDates = normalized
    .replace(/\b(?:in|coming|upcoming|next|after|within)\s+\d{1,3}\s*(?:days?|day|naal|din)\b/gi, ' ')
    .replace(/\b\d{1,3}\s*(?:days?|day|naal|din)\b/gi, ' ')
    .replace(/\b\d{1,2}[/-]\d{1,2}(?:[/-]20\d{2})?\b/g, ' ')
    .replace(
      /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/gi,
      ' '
    )
    .replace(
      /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b/gi,
      ' '
    );

  const numbers = (withoutDates.match(/\b\d+\b/g) || []).map(Number);
  const qty = numbers[0] || 0;
  let rate = numbers[1] || null;
  let rateSuggested = false;

  if (!rate && matchedParties.length === 1) {
    rate = matchedParties[0].lastRates?.[matchedItem.name] || matchedItem.defaultRate;
    rateSuggested = true;
  }

  const statedTotal = numbers.length >= 3 ? numbers[2] : qty * (rate || 0);
  const dueDate = resolveVoiceDueDateIST(normalized);
  const paymentType = /\b(cash|nagad|rokda|paid)\b/i.test(normalized) ? 'Cash' : 'Credit';

  return {
    rawTranscript,
    confidence,
    language,
    rawParty,
    matchedParties,
    selectedPartyId: matchedParties.length === 1 ? matchedParties[0].id : '',
    itemName: matchedItem.name,
    hsn: matchedItem.hsn,
    gstRate: matchedItem.gstRate,
    qty,
    rate: rate || 0,
    rateSuggested,
    statedTotal,
    paymentType,
    dueDate,
  };
}

/* ------------------------------------------------------------------
 *  Validation
 * ------------------------------------------------------------------ */
export function validateEntry(entry) {
  const expectedTotal = (Number(entry.qty) || 0) * (Number(entry.rate) || 0);
  const statedTotal = Number(entry.statedTotal) || 0;
  const isLowConfidence = entry.confidence < 0.75;
  const isMathMismatch = expectedTotal > 0 && statedTotal !== expectedTotal;
  const isPartyAmbiguous = !entry.selectedPartyId;
  const isHighValue = expectedTotal >= 50000;

  return {
    expectedTotal,
    isLowConfidence,
    isMathMismatch,
    isPartyAmbiguous,
    isMissingDate: !entry.dueDate,
    isHighValue,
    canConfirm: !isLowConfidence && !isMathMismatch && !isPartyAmbiguous && expectedTotal > 0,
  };
}

/* ------------------------------------------------------------------
 *  GST
 * ------------------------------------------------------------------ */
export function calculateGST(amount, rate, buyerState, isGstEnabled) {
  const baseAmount = Number(amount) || 0;
  if (!isGstEnabled) {
    return {
      taxable: baseAmount, cgst: 0, sgst: 0, igst: 0,
      grandTotal: baseAmount, taxLabel: 'Non-GST Credit Slip',
    };
  }
  const effectiveRate = Number(rate) || 18;
  const taxAmount = Math.round((baseAmount * effectiveRate) / 100);
  const isSameState = (buyerState || '').toLowerCase() === SELLER_PROFILE.state.toLowerCase();

  if (isSameState) {
    const half = Math.round(taxAmount / 2);
    return {
      taxable: baseAmount, cgst: half, sgst: taxAmount - half, igst: 0,
      grandTotal: baseAmount + taxAmount,
      taxLabel: `CGST ${effectiveRate / 2}% + SGST ${effectiveRate / 2}%`,
    };
  }
  return {
    taxable: baseAmount, cgst: 0, sgst: 0, igst: taxAmount,
    grandTotal: baseAmount + taxAmount,
    taxLabel: `IGST ${effectiveRate}%`,
  };
}