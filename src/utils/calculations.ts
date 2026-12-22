import { ComputedMetrics, ExpenseItem, WeddingState } from '../types';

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
  effectivePlates: number,
  pricePerPlate: number
): number {
  if (!item.active) return 0;
  if (item.isVenue) {
    return effectivePlates * pricePerPlate;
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

  const effectivePlates = Math.max(Math.max(0, venue.minVenueGuests), totalGuests);
  const venueTotal = effectivePlates * Math.max(0, venue.pricePerPlate);
  const isUnderMinGuests = totalGuests < venue.minVenueGuests;

  const totalExpenses = expenses.reduce((sum, item) => {
    return sum + getExpenseRowTotal(item, effectivePlates, venue.pricePerPlate);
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
