import type { ComputedMetrics, ExpenseItem, WeddingState } from '../types';

/**
 * Matches Excel: EVEN(ROUND(TotalGuests * CouplesRatio, 0)), capped at TotalGuests
 * Ensures CoupleGuests is always an even integer and <= TotalGuests.
 */
export function computeCoupleGuests(totalGuests: number, couplesRatioPercent: number): number {
  const safeGuests = Math.max(0, Math.round(totalGuests));
  const safeRatio = Math.min(100, Math.max(0, couplesRatioPercent)) / 100;
  const rounded = Math.round(safeGuests * safeRatio);
  const evenVal = rounded % 2 === 0 ? rounded : rounded + 1;
  const maxEven = safeGuests - (safeGuests % 2);
  return Math.min(evenVal, maxEven);
}

export function getExpenseRowTotal(
  item: ExpenseItem,
  venueTotal: number
): number {
  if (!item.active) return 0;
  if (item.isVenue) {
    return venueTotal;
  }
  return Math.max(0, item.quantity) * Math.max(0, item.unitPrice);
}

export function computeWeddingMetrics(state: WeddingState): ComputedMetrics {
  const { simulation, venue, expenses } = state;
  const totalGuests = Math.max(0, simulation.totalGuests);

  const coupleGuests = computeCoupleGuests(totalGuests, simulation.couplesRatio);
  const couplesCount = coupleGuests / 2;
  const singleGuests = Math.max(0, totalGuests - coupleGuests);
  const envelopesCount = singleGuests + couplesCount;

  const couplesIncome = couplesCount * Math.max(0, simulation.giftPerCouple);
  const singlesIncome = singleGuests * Math.max(0, simulation.giftPerSingle);
  const effectiveFamilyContribution = simulation.includeFamilyContribution
    ? Math.max(0, simulation.familyContribution)
    : 0;

  const totalIncome = couplesIncome + singlesIncome + effectiveFamilyContribution;

  // 3-Tier Venue Reserve & Extra Table Opening Logic
  const minGuests = Math.max(0, venue.minVenueGuests);
  const basePrice = Math.max(0, venue.pricePerPlate);
  const personalReserveQuota = Math.max(0, venue.personalReserveQuota ?? 30);
  const seatsPerTable = Math.max(1, Math.round(venue.seatsPerTable ?? 10));
  const sameReservePlatePrice = venue.sameReservePlatePrice ?? true;
  const effectiveReservePrice = sameReservePlatePrice
    ? basePrice
    : Math.max(0, venue.reservePlatePrice ?? basePrice);

  let venueTier: ComputedMetrics['venueTier'] = 'below_or_equal_min';
  let effectivePlates = minGuests;
  let venueTotal = minGuests * basePrice;
  let personalReservePlates = 0;
  let overflowGuests = 0;
  let openedExtraTables = 0;
  let extraTablePlates = 0;
  let extraTablesCost = 0;
  let totalReservePlates = 0;

  if (totalGuests <= minGuests) {
    // Tier 1: At or below minimum venue commitment
    venueTier = 'below_or_equal_min';
    effectivePlates = minGuests;
    venueTotal = minGuests * basePrice;
  } else if (totalGuests <= minGuests + personalReserveQuota) {
    // Tier 2: Inside personal reserve quota (pay per plate, no full extra table penalty)
    venueTier = 'personal_reserve';
    personalReservePlates = totalGuests - minGuests;
    totalReservePlates = personalReservePlates;
    effectivePlates = minGuests + personalReservePlates;
    venueTotal = minGuests * basePrice + personalReservePlates * effectiveReservePrice;
  } else {
    // Tier 3: Exceeded personal reserve -> full extra reserve tables opened
    venueTier = 'extra_tables';
    personalReservePlates = personalReserveQuota;
    overflowGuests = totalGuests - (minGuests + personalReserveQuota);
    openedExtraTables = Math.ceil(overflowGuests / seatsPerTable);
    extraTablePlates = openedExtraTables * seatsPerTable;
    extraTablesCost = extraTablePlates * effectiveReservePrice;
    totalReservePlates = personalReserveQuota + extraTablePlates;
    effectivePlates = minGuests + totalReservePlates;
    venueTotal = minGuests * basePrice + totalReservePlates * effectiveReservePrice;
  }

  const isUnderMinGuests = totalGuests < minGuests;

  const totalExpenses = expenses.reduce((sum, item) => {
    return sum + getExpenseRowTotal(item, venueTotal);
  }, 0);

  const avgCostPerGuest = totalGuests > 0 ? totalExpenses / totalGuests : 0;
  const netProfitLoss = totalIncome - totalExpenses;
  const breakEvenPerEnvelope = envelopesCount > 0 ? totalExpenses / envelopesCount : 0;
  const breakEvenPerGuest = totalGuests > 0 ? totalExpenses / totalGuests : 0;
  const coveragePercent = totalExpenses > 0 ? (totalIncome / totalExpenses) * 100 : 100;

  return {
    coupleGuests,
    couplesCount,
    singleGuests,
    envelopesCount,
    couplesIncome,
    singlesIncome,
    effectiveFamilyContribution,
    totalIncome,
    effectivePlates,
    venueTotal,
    isUnderMinGuests,
    venueTier,
    effectiveReservePrice,
    personalReservePlates,
    overflowGuests,
    openedExtraTables,
    extraTablePlates,
    extraTablesCost,
    totalReservePlates,
    totalExpenses,
    avgCostPerGuest,
    netProfitLoss,
    breakEvenPerEnvelope,
    breakEvenPerGuest,
    coveragePercent,
  };
}

export function formatILS(amount: number, showDecimals = false): string {
  const rounded = showDecimals ? amount : Math.round(amount);
  const absFormatted = Math.abs(rounded).toLocaleString('he-IL', {
    minimumFractionDigits: showDecimals ? 0 : 0,
    maximumFractionDigits: showDecimals ? 1 : 0,
  });
  return rounded < 0 ? `-${absFormatted} ₪` : `${absFormatted} ₪`;
}

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString('he-IL');
}

export function getDaysUntilWedding(dateStr: string): number | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const wedding = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = wedding.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}
