export const SELLER_PROFILE = {
  businessName: 'Sri Amman Leather & Exports (Demo)',
  state: 'Tamil Nadu',
  stateCode: '33',
  gstin: '33DEMO9999Z1Z0',
  city: 'Hosur',
};

export const SUPPORTED_LANGUAGES = [
  { code: 'Tanglish (ta-IN)', label: 'Tanglish (Tamil + EN)', speechLang: 'ta-IN', ttsLang: 'ta-IN' },
  { code: 'Tamil (ta-IN)', label: 'தமிழ் (Tamil)', speechLang: 'ta-IN', ttsLang: 'ta-IN' },
  { code: 'Hinglish (hi-IN)', label: 'Hinglish (Hindi + EN)', speechLang: 'hi-IN', ttsLang: 'hi-IN' },
  { code: 'Hindi (hi-IN)', label: 'हिन्दी (Hindi)', speechLang: 'hi-IN', ttsLang: 'hi-IN' },
  { code: 'Kannada (kn-IN)', label: 'ಕನ್ನಡ (Kannada)', speechLang: 'kn-IN', ttsLang: 'kn-IN' },
  { code: 'Telugu (te-IN)', label: 'తెలుగు (Telugu)', speechLang: 'te-IN', ttsLang: 'te-IN' },
  { code: 'Malayalam (ml-IN)', label: 'മലയാളം (Malayalam)', speechLang: 'ml-IN', ttsLang: 'ml-IN' },
  { code: 'Bengali (bn-IN)', label: 'বাংলা (Bengali)', speechLang: 'bn-IN', ttsLang: 'bn-IN' },
  { code: 'Marathi (mr-IN)', label: 'मराठी (Marathi)', speechLang: 'mr-IN', ttsLang: 'mr-IN' },
  { code: 'English (en-IN)', label: 'English (India)', speechLang: 'en-IN', ttsLang: 'en-IN' },
];

export const INDIAN_STATES = [
  'Tamil Nadu',
  'Karnataka',
  'Telangana',
  'Andhra Pradesh',
  'Kerala',
  'Maharashtra',
  'Gujarat',
  'West Bengal',
  'Delhi',
  'Uttar Pradesh',
];

export const SEED_BUYERS = [
  {
    id: 'buyer-1',
    name: 'Ramesh Traders',
    city: 'Hosur',
    state: 'Tamil Nadu',
    gstin: '33DEMO0001A1Z5',
    phone: '919000000001',
    balance: 18400,
    lastRates: { 'Leather Belts': 180, 'Wallets': 320, 'Leather Shoes': 650, 'Duffel Bags': 950 },
    history: [
      { id: 'tx-101', date: '2026-11-26', desc: '40 Leather Belts @ ₹180', amount: 7200, type: 'credit', dueDate: '2026-11-30', status: 'Due Today' },
      { id: 'tx-102', date: '2026-11-22', desc: 'Partial Cash Received', amount: -3000, type: 'payment', dueDate: '-', status: 'Paid' },
      { id: 'tx-103', date: '2026-11-18', desc: '45 Wallets @ ₹315.55', amount: 14200, type: 'credit', dueDate: '2026-11-25', status: 'Overdue' },
    ],
  },
  {
    id: 'buyer-2',
    name: 'Ramesh Trading Co.',
    city: 'Ambur',
    state: 'Tamil Nadu',
    gstin: '33DEMO0002B1Z4',
    phone: '919000000002',
    balance: 6000,
    lastRates: { 'Leather Belts': 175, 'Wallets': 310, 'Leather Shoes': 640, 'Duffel Bags': 920 },
    history: [
      { id: 'tx-201', date: '2026-11-24', desc: '20 Wallets @ ₹300', amount: 6000, type: 'credit', dueDate: '2026-12-04', status: 'Pending' },
    ],
  },
  {
    id: 'buyer-3',
    name: 'Balaji Leather Works',
    city: 'Bengaluru',
    state: 'Karnataka',
    gstin: '29DEMO0003C1Z3',
    phone: '919000000003',
    balance: 12500,
    lastRates: { 'Leather Belts': 190, 'Wallets': 340, 'Leather Shoes': 650, 'Duffel Bags': 980 },
    history: [
      { id: 'tx-301', date: '2026-11-21', desc: '25 Leather Shoes @ ₹500', amount: 12500, type: 'credit', dueDate: '2026-11-30', status: 'Due Today' },
    ],
  },
  {
    id: 'buyer-4',
    name: 'Kaveri Footwear',
    city: 'Tiruppur',
    state: 'Tamil Nadu',
    gstin: '33DEMO0004D1Z2',
    phone: '919000000004',
    balance: 0,
    lastRates: { 'Leather Belts': 180, 'Wallets': 320, 'Leather Shoes': 620, 'Duffel Bags': 900 },
    history: [],
  },
  {
    id: 'buyer-5',
    name: 'Deccan Distributors',
    city: 'Hyderabad',
    state: 'Telangana',
    gstin: '36DEMO0005E1Z1',
    phone: '919000000005',
    balance: 9200,
    lastRates: { 'Leather Belts': 185, 'Wallets': 330, 'Leather Shoes': 680, 'Duffel Bags': 960 },
    history: [
      { id: 'tx-501', date: '2026-11-20', desc: '50 Leather Belts @ ₹184', amount: 9200, type: 'credit', dueDate: '2026-11-28', status: 'Overdue' },
    ],
  },
];

export const SEED_ITEMS = [
  { id: 'item-1', name: 'Leather Belts', aliases: ['belt', 'belts', 'leather belt', 'leather belts', 'பட்டை'], hsn: '4203', gstRate: 18, defaultRate: 180 },
  { id: 'item-2', name: 'Wallets', aliases: ['wallet', 'wallets', 'purse', 'பணப்பை'], hsn: '4202', gstRate: 18, defaultRate: 320 },
  { id: 'item-3', name: 'Leather Shoes', aliases: ['shoe', 'shoes', 'leather shoe', 'leather shoes', 'ஷூ'], hsn: '6403', gstRate: 5, highSlabRate: 18, slabThreshold: 2500, defaultRate: 650 },
  { id: 'item-4', name: 'Duffel Bags', aliases: ['bag', 'bags', 'duffel', 'duffel bag', 'duffel bags', 'பேக்'], hsn: '4202', gstRate: 18, defaultRate: 950 },
];

export const DEMO_SCRIPTS = [
  {
    id: 'demo-clean',
    label: '1. Clean Tanglish Entry',
    badge: 'Happy Path',
    transcript: 'Ramesh Traders-ku 40 leather belts 180 rate-la anupinen, 7200 credit podu, Friday remind pannu',
    confidence: 0.94,
    language: 'Tanglish (ta-IN)',
  },
  {
    id: 'demo-new-buyer',
    label: '2. New Buyer ("Senthil Mart")',
    badge: 'Auto-Create Buyer',
    transcript: 'Senthil Leather Mart-ku 30 wallets 320 rate-la anupinen, 9600 credit podu, Monday remind pannu',
    confidence: 0.91,
    language: 'Tanglish (ta-IN)',
  },
  {
    id: 'demo-mismatch',
    label: '3. Math Mismatch (₹17,200)',
    badge: 'Blocks Error',
    transcript: 'Ramesh Traders-ku 40 leather belts 180 rate-la anupinen, 17200 credit podu, Friday remind pannu',
    confidence: 0.91,
    language: 'Tanglish (ta-IN)',
  },
  {
    id: 'demo-ambiguous',
    label: '4. Ambiguous ("Ramesh")',
    badge: 'Fuzzy Match',
    transcript: 'Ramesh-ku 25 wallets 320 rate-la anupinen, 8000 credit podu, Monday remind pannu',
    confidence: 0.89,
    language: 'Tanglish (ta-IN)',
  },
  {
    id: 'demo-noise',
    label: '5. Loud Noise (<0.75)',
    badge: 'Low Confidence',
    transcript: 'hhmm... belt... anupinen... credit...',
    confidence: 0.56,
    language: 'Tanglish (ta-IN)',
  },
  {
    id: 'demo-highvalue',
    label: '6. High-Value Guard (₹65,000)',
    badge: 'Tap-Only >₹50k',
    transcript: 'Balaji Leather Works-ku 100 leather shoes 650 rate-la anupinen, 65000 credit podu, Friday remind pannu',
    confidence: 0.95,
    language: 'Hinglish (hi-IN)',
  },
];