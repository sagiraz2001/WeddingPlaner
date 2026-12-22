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

export type ActiveTab = 'simulator' | 'expenses' | 'vendors';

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
  expenseItemId: string; // links to an ExpenseItem id (or custom label)
  expenseLabel: string; // display label of expense item / category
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
  totalExpenses: number;
  avgCostPerGuest: number;
  netProfitLoss: number;
  breakEvenPerEnvelope: number;
  breakEvenPerGuest: number;
  coveragePercent: number;
}
