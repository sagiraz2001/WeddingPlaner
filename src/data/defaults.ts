import {
  AlcoholDrinkItem,
  AlcoholState,
  ExpenseCategory,
  ExpenseItem,
  GiftDepositStatus,
  GiftPaymentMethod,
  GuestGroup,
  GuestRsvpStatus,
  GuestSide,
  PartyIntensity,
  PaymentTimingPreset,
  VendorItem,
  VendorStatus,
  WeddingState,
} from '../types';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'אולם ואוכל',
  'מוזיקה וצילום',
  'לבוש ויופי',
  'דת ורבנות',
  'לוגיסטיקה ושונות',
];

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'אולם ואוכל': '#B8956A',
  'מוזיקה וצילום': '#6F8A72',
  'לבוש ויופי': '#C88E8E',
  'דת ורבנות': '#7B8FA6',
  'לוגיסטיקה ושונות': '#9C89B8',
};

export const PAYMENT_TIMING_OPTIONS: PaymentTimingPreset[] = [
  'לפני האירוע',
  'יום האירוע',
  'עד שבוע לאחר האירוע',
  'עד 30 יום לאחר האירוע',
  'מותאם אישית',
];

export const VENDOR_STATUS_OPTIONS: VendorStatus[] = [
  'בתהליך',
  'סגור',
  'שולם במלואו',
];

export const GIFT_PAYMENT_METHODS: GiftPaymentMethod[] = [
  'מזומן',
  'צ׳ק',
  'ביט',
  'פייבוקס',
  'העברה בנקאית',
];

export const GIFT_DEPOSIT_STATUSES: GiftDepositStatus[] = ['ממתין', 'הופקד'];

export const GUEST_SIDES: GuestSide[] = ['חתן', 'כלה', 'משותף'];
export const GUEST_GROUPS: GuestGroup[] = ['משפחה', 'חברים', 'עבודה', 'אחר'];
export const GUEST_RSVP_STATUSES: GuestRsvpStatus[] = [
  'ממתין',
  'אישר',
  'לא מגיע',
  'אולי',
];

export const PARTY_INTENSITY_PRESETS: Record<
  PartyIntensity,
  { label: string; description: string; drinkersPercent: number; multiplier: number }
> = {
  רגוע: {
    label: 'רגוע',
    description: 'אירוע משפחתי / צהריים עם שתייה קלה',
    drinkersPercent: 45,
    multiplier: 0.75,
  },
  ממוצע: {
    label: 'ממוצע',
    description: 'חתונת ערב ישראלית קלאסית',
    drinkersPercent: 65,
    multiplier: 1.0,
  },
  'מסיבה חזקה': {
    label: 'מסיבה חזקה',
    description: 'הרבה צעירים ורחבה עד השעות הקטנות',
    drinkersPercent: 85,
    multiplier: 1.35,
  },
};

export const DEFAULT_ALCOHOL_ITEMS: AlcoholDrinkItem[] = [
  {
    id: 'alc-vodka',
    name: 'וודקה (פרימיום)',
    unitLabel: 'בקבוק 1 ליטר',
    bottlesPer100Drinkers: 6,
    customQuantity: null,
    pricePerUnit: 120,
  },
  {
    id: 'alc-whiskey',
    name: 'וויסקי',
    unitLabel: 'בקבוק 700 מ״ל',
    bottlesPer100Drinkers: 3.5,
    customQuantity: null,
    pricePerUnit: 145,
  },
  {
    id: 'alc-arak',
    name: 'ערק',
    unitLabel: 'בקבוק 700 מ״ל',
    bottlesPer100Drinkers: 4,
    customQuantity: null,
    pricePerUnit: 65,
  },
  {
    id: 'alc-gin',
    name: 'ג׳ין',
    unitLabel: 'בקבוק 700 מ״ל',
    bottlesPer100Drinkers: 2.5,
    customQuantity: null,
    pricePerUnit: 110,
  },
  {
    id: 'alc-tequila',
    name: 'טקילה',
    unitLabel: 'בקבוק 700 מ״ל',
    bottlesPer100Drinkers: 2,
    customQuantity: null,
    pricePerUnit: 130,
  },
  {
    id: 'alc-vangogh',
    name: 'ואן גוך / ליקרים',
    unitLabel: 'בקבוק 750 מ״ל',
    bottlesPer100Drinkers: 3,
    customQuantity: null,
    pricePerUnit: 135,
  },
  {
    id: 'alc-wine',
    name: 'יין / קאווה',
    unitLabel: 'בקבוק 750 מ״ל',
    bottlesPer100Drinkers: 6,
    customQuantity: null,
    pricePerUnit: 45,
  },
  {
    id: 'alc-energy',
    name: 'משקאות אנרגיה (XL / בלו)',
    unitLabel: 'ארגז (24 פחיות)',
    bottlesPer100Drinkers: 3,
    customQuantity: null,
    pricePerUnit: 95,
  },
];

export function createDefaultAlcoholState(): AlcoholState {
  return {
    intensity: 'ממוצע',
    drinkersPercent: 65,
    items: DEFAULT_ALCOHOL_ITEMS.map((item) => ({ ...item })),
  };
}

export function getDefaultWeddingDate(): string {
  const d = new Date();
  d.setMonth(d.getMonth() + 6);
  return d.toISOString().split('T')[0];
}

export const DEFAULT_EXPENSES: ExpenseItem[] = [
  {
    id: 'exp-venue',
    name: 'אולם (אוכל)',
    category: 'אולם ואוכל',
    quantity: 250,
    unitPrice: 235,
    active: true,
    isVenue: true,
  },
  { id: 'exp-bar', name: 'שירותי בר', category: 'אולם ואוכל', quantity: 1, unitPrice: 2500, active: true },
  { id: 'exp-sound', name: 'הגברה ותאורה', category: 'מוזיקה וצילום', quantity: 1, unitPrice: 6000, active: true },
  { id: 'exp-alcohol', name: 'שתייה חריפה לבר', category: 'אולם ואוכל', quantity: 1, unitPrice: 2500, active: true },
  { id: 'exp-design', name: 'עיצוב חופה ושולחנות', category: 'לוגיסטיקה ושונות', quantity: 1, unitPrice: 9000, active: true },
  { id: 'exp-dj', name: 'תקליטן (DJ)', category: 'מוזיקה וצילום', quantity: 1, unitPrice: 5000, active: true },
  { id: 'exp-photo', name: 'צלם (סטילס + וידאו)', category: 'מוזיקה וצילום', quantity: 1, unitPrice: 11500, active: true },
  { id: 'exp-rsvp', name: 'אישורי הגעה', category: 'לוגיסטיקה ושונות', quantity: 1, unitPrice: 1000, active: true },
  { id: 'exp-invites', name: 'הזמנות + Save the Date', category: 'לוגיסטיקה ושונות', quantity: 1, unitPrice: 500, active: true },
  { id: 'exp-magnets', name: 'צלם מגנטים + אפקט עשן', category: 'מוזיקה וצילום', quantity: 1, unitPrice: 1500, active: true },
  { id: 'exp-dress', name: 'שמלת כלה', category: 'לבוש ויופי', quantity: 1, unitPrice: 15000, active: true },
  { id: 'exp-makeup-hair', name: 'איפור וסידור שיער', category: 'לבוש ויופי', quantity: 1, unitPrice: 5800, active: true },
  { id: 'exp-prep', name: 'מקום התארגנות / סלון כלות + לינה', category: 'לבוש ויופי', quantity: 1, unitPrice: 3000, active: true },
  { id: 'exp-suit', name: 'חליפת חתן ונעליים', category: 'לבוש ויופי', quantity: 1, unitPrice: 3000, active: true },
  { id: 'exp-car', name: 'קישוט רכב', category: 'לוגיסטיקה ושונות', quantity: 1, unitPrice: 500, active: true },
  { id: 'exp-rings', name: 'טבעות נישואין', category: 'לבוש ויופי', quantity: 1, unitPrice: 3000, active: true },
  { id: 'exp-rabbi', name: 'רב', category: 'דת ורבנות', quantity: 1, unitPrice: 900, active: true },
  { id: 'exp-rabbinate', name: 'רבנות', category: 'דת ורבנות', quantity: 1, unitPrice: 700, active: true },
  { id: 'exp-mikveh', name: 'מקווה', category: 'דת ורבנות', quantity: 1, unitPrice: 0, active: true },
  { id: 'exp-shabbat', name: 'לבוש שבת חתן', category: 'לבוש ויופי', quantity: 1, unitPrice: 0, active: true },
  { id: 'exp-counseling', name: 'הדרכת חתן וכלה', category: 'דת ורבנות', quantity: 1, unitPrice: 3500, active: true },
  { id: 'exp-tallit', name: 'טלית', category: 'דת ורבנות', quantity: 1, unitPrice: 350, active: true },
  { id: 'exp-acum', name: 'אקו"ם', category: 'לוגיסטיקה ושונות', quantity: 1, unitPrice: 400, active: true },
];

export const DEFAULT_VENDORS: VendorItem[] = [
  {
    id: 'ven-1',
    expenseItemId: 'exp-venue',
    expenseLabel: 'אולם (אוכל)',
    vendorName: 'אולם אירועים (לדוגמה)',
    agreedPrice: 58750,
    depositPaid: 15000,
    paymentTiming: 'עד שבוע לאחר האירוע',
    status: 'סגור',
    notes: 'כולל מע״מ, מינימום 250 מנות',
  },
  {
    id: 'ven-2',
    expenseItemId: 'exp-photo',
    expenseLabel: 'צלם (סטילס + וידאו)',
    vendorName: 'סטודיו צילום (לדוגמה)',
    agreedPrice: 11500,
    depositPaid: 2500,
    paymentTiming: 'יום האירוע',
    status: 'סגור',
    notes: 'יתרה בהעברה בנקאית / מזומן',
  },
  {
    id: 'ven-3',
    expenseItemId: 'exp-dj',
    expenseLabel: 'תקליטן (DJ)',
    vendorName: 'תקליטן אירועים (לדוגמה)',
    agreedPrice: 5000,
    depositPaid: 1000,
    paymentTiming: 'יום האירוע',
    status: 'סגור',
    notes: 'להכין מעטפה ביום האירוע',
  },
  {
    id: 'ven-4',
    expenseItemId: 'exp-makeup-hair',
    expenseLabel: 'איפור וסידור שיער',
    vendorName: 'מאפרת כלות (לדוגמה)',
    agreedPrice: 3000,
    depositPaid: 500,
    paymentTiming: 'יום האירוע',
    status: 'סגור',
    notes: 'כולל ליווי לאולם',
  },
  {
    id: 'ven-5',
    expenseItemId: 'exp-makeup-hair',
    expenseLabel: 'איפור וסידור שיער',
    vendorName: 'מעצב שיער (לדוגמה)',
    agreedPrice: 2800,
    depositPaid: 500,
    paymentTiming: 'יום האירוע',
    status: 'סגור',
    notes: 'ניסיון חודש לפני האירוע',
  },
];

export function createDefaultState(): WeddingState {
  return {
    coupleNames: 'החתונה שלנו',
    weddingDate: getDefaultWeddingDate(),
    simulation: {
      totalGuests: 250,
      couplesRatio: 65,
      giftPerCouple: 800,
      giftPerSingle: 400,
      familyContribution: 0,
      includeFamilyContribution: false,
    },
    venue: {
      pricePerPlate: 235,
      minVenueGuests: 250,
      personalReserveQuota: 30,
      seatsPerTable: 10,
      sameReservePlatePrice: true,
      reservePlatePrice: 235,
    },
    expenses: DEFAULT_EXPENSES.map((item) => ({ ...item })),
    vendors: DEFAULT_VENDORS.map((item) => ({ ...item })),
    gifts: [],
    guests: [],
    alcohol: createDefaultAlcoholState(),
    lastUpdated: new Date().toISOString(),
  };
}

export function createBlankState(): WeddingState {
  return {
    coupleNames: 'החתונה שלנו',
    weddingDate: getDefaultWeddingDate(),
    simulation: {
      totalGuests: 250,
      couplesRatio: 65,
      giftPerCouple: 800,
      giftPerSingle: 400,
      familyContribution: 0,
      includeFamilyContribution: false,
    },
    venue: {
      pricePerPlate: 235,
      minVenueGuests: 250,
      personalReserveQuota: 30,
      seatsPerTable: 10,
      sameReservePlatePrice: true,
      reservePlatePrice: 235,
    },
    expenses: [
      {
        id: 'exp-venue',
        name: 'אולם (אוכל)',
        category: 'אולם ואוכל',
        quantity: 250,
        unitPrice: 235,
        active: true,
        isVenue: true,
      },
    ],
    vendors: [],
    gifts: [],
    guests: [],
    alcohol: createDefaultAlcoholState(),
    lastUpdated: new Date().toISOString(),
  };
}

export const SCENARIO_PRESETS = {
  conservative: {
    label: 'תרחיש שמרני',
    description: 'פחות אורחים ומתנות ממוצעות נמוכות יותר',
    values: {
      totalGuests: 210,
      couplesRatio: 65,
      giftPerCouple: 700,
      giftPerSingle: 350,
    },
  },
  realistic: {
    label: 'תרחיש ריאלי',
    description: 'ממוצע שוק ריאלי לחתונה בישראל',
    values: {
      totalGuests: 250,
      couplesRatio: 65,
      giftPerCouple: 800,
      giftPerSingle: 400,
    },
  },
  optimistic: {
    label: 'תרחיש אופטימי',
    description: 'הגעה מלאה ומתנות נדיבות מהממוצע',
    values: {
      totalGuests: 270,
      couplesRatio: 65,
      giftPerCouple: 950,
      giftPerSingle: 450,
    },
  },
} as const;
