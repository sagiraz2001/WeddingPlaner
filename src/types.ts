export type ExpenseCategory =
  | 'אולם ואוכל'
  | 'מוזיקה וצילום'
  | 'לבוש ויופי'
  | 'דת ורבנות'
  | 'לוגיסטיקה ושונות';

export type PaymentTimingPreset =
  | 'לפני האירוע'
  | 'יום האירוע'
  | 'עד שבוע לאחר האירוע'
  | 'עד 30 יום לאחר האירוע'
  | 'מותאם אישית';

export type VendorStatus = 'בתהליך' | 'סגור' | 'שולם במלואו';

export type ActiveTab =
  | 'simulator'
  | 'expenses'
  | 'vendors'
  | 'guests'
  | 'gifts';

export type GiftPaymentMethod =
  | 'מזומן'
  | 'צ׳ק'
  | 'ביט'
  | 'פייבוקס'
  | 'העברה בנקאית';

export type GiftDepositStatus = 'הופקד' | 'ממתין';

export interface GiftItem {
  id: string;
  guestName: string;
  sideGroup: string;
  amount: number;
  paymentMethod: GiftPaymentMethod;
  checkNumberOrNotes: string;
  depositStatus: GiftDepositStatus;
}

export type GuestSide = 'חתן' | 'כלה' | 'משותף';
export type GuestGroup = 'משפחה' | 'חברים' | 'עבודה' | 'אחר';
export type GuestRsvpStatus = 'ממתין' | 'אישר' | 'לא מגיע' | 'אולי';

export interface GuestItem {
  id: string;
  fullName: string;
  side: GuestSide;
  group: GuestGroup;
  count: number;
  rsvpStatus: GuestRsvpStatus;
  phone: string;
  notes: string;
}

export type PartyIntensity = 'רגוע' | 'ממוצע' | 'מסיבה חזקה';

export interface AlcoholDrinkItem {
  id: string;
  name: string;
  unitLabel: string;
  bottlesPer100Drinkers: number;
  customQuantity: number | null;
  pricePerUnit: number;
}

export interface AlcoholState {
  intensity: PartyIntensity;
  drinkersPercent: number;
  items: AlcoholDrinkItem[];
}

export interface SimulationParams {
  totalGuests: number;
  couplesRatio: number; // 0 - 100 (percentage)
  giftPerCouple: number;
  giftPerSingle: number;
  familyContribution: number;
  includeFamilyContribution: boolean;
}

export interface VenueParams {
  pricePerPlate: number;
  minVenueGuests: number;
  personalReserveQuota: number;
  seatsPerTable: number;
  sameReservePlatePrice: boolean;
  reservePlatePrice: number;
}

export interface ExpenseItem {
  id: string;
  name: string;
  category: ExpenseCategory;
  quantity: number;
  unitPrice: number;
  active: boolean;
  isVenue?: boolean;
}

export interface VendorItem {
  id: string;
  expenseItemId: string;
  expenseLabel: string;
  vendorName: string;
  agreedPrice: number;
  depositPaid: number;
  paymentTiming: PaymentTimingPreset;
  customTimingNote?: string;
  status: VendorStatus;
  notes: string;
}

export interface WeddingState {
  coupleNames: string;
  weddingDate: string; // YYYY-MM-DD
  simulation: SimulationParams;
  venue: VenueParams;
  expenses: ExpenseItem[];
  vendors: VendorItem[];
  gifts: GiftItem[];
  guests: GuestItem[];
  alcohol: AlcoholState;
  lastUpdated: string;
}

export interface ComputedMetrics {
  coupleGuests: number;
  couplesCount: number;
  singleGuests: number;
  envelopesCount: number;
  couplesIncome: number;
  singlesIncome: number;
  effectiveFamilyContribution: number;
  totalIncome: number;
  effectivePlates: number;
  venueTotal: number;
  isUnderMinGuests: boolean;
  venueTier: 'below_or_equal_min' | 'personal_reserve' | 'extra_tables';
  effectiveReservePrice: number;
  personalReservePlates: number;
  overflowGuests: number;
  openedExtraTables: number;
  extraTablePlates: number;
  extraTablesCost: number;
  totalReservePlates: number;
  totalExpenses: number;
  avgCostPerGuest: number;
  netProfitLoss: number;
  breakEvenPerEnvelope: number;
  breakEvenPerGuest: number;
  coveragePercent: number;
}
