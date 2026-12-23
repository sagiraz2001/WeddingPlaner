import { createDefaultAlcoholState, createDefaultState } from '../data/defaults';
import { ComputedMetrics, WeddingState } from '../types';
import { formatILS, getDaysUntilWedding, getExpenseRowTotal } from './calculations';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCSV(state: WeddingState, metrics: ComputedMetrics): void {
  const rows: (string | number)[][] = [];

  rows.push(['מתכנן תקציב חתונה - דוח מפורט']);
  rows.push(['שם האירוע', state.coupleNames]);
  rows.push(['תאריך החתונה', state.weddingDate || 'לא הוזן']);
  rows.push([]);

  rows.push(['=== סיכום פיננסי ===']);
  rows.push(['מדד', 'ערך']);
  rows.push(['מספר מוזמנים צפוי', state.simulation.totalGuests]);
  rows.push(['אורחים בזוגות', `${metrics.coupleGuests} (${metrics.couplesCount} זוגות)`]);
  rows.push(['אורחים בודדים', metrics.singleGuests]);
  rows.push(['סה"כ הכנסות צפויות (₪)', Math.round(metrics.totalIncome)]);
  rows.push(['סה"כ הוצאות (₪)', Math.round(metrics.totalExpenses)]);
  rows.push(['רווח / הפסד צפוי (₪)', Math.round(metrics.netProfitLoss)]);
  rows.push(['עלות ממוצעת לאורח (₪)', Math.round(metrics.avgCostPerGuest)]);
  rows.push(['נקודת איזון למעטפה (₪)', Math.round(metrics.breakEvenPerEnvelope)]);
  rows.push(['נקודת איזון לאורח (₪)', Math.round(metrics.breakEvenPerGuest)]);
  rows.push([]);

  rows.push(['=== טבלת הוצאות ותקציב ===']);
  rows.push(['פעיל', 'תיאור שירות', 'קטגוריה', 'כמות', 'מחיר ליחידה (₪)', 'עלות לאורח (₪)', 'סה"כ (₪)']);
  for (const exp of state.expenses) {
    const qty = exp.isVenue ? metrics.effectivePlates : exp.quantity;
    const unitPrice = exp.isVenue ? state.venue.pricePerPlate : exp.unitPrice;
    const rowTotal = getExpenseRowTotal(exp, metrics.venueTotal);
    const perGuest = state.simulation.totalGuests > 0 ? rowTotal / state.simulation.totalGuests : 0;
    rows.push([
      exp.active ? 'כן' : 'לא',
      exp.name,
      exp.category,
      qty,
      unitPrice,
      Math.round(perGuest),
      Math.round(rowTotal),
    ]);
  }
  rows.push(['', 'סה"כ הוצאות פעילות', '', '', '', Math.round(metrics.avgCostPerGuest), Math.round(metrics.totalExpenses)]);
  rows.push([]);

  rows.push(['=== מעקב ספקים ותשלומים ===']);
  rows.push(['קטגוריית הוצאה', 'שם ספק', 'מחיר סגור (₪)', 'מקדמה ששולמה (₪)', 'יתרה לתשלום (₪)', 'מועד תשלום', 'סטטוס', 'הערות']);
  for (const v of state.vendors) {
    const remaining = Math.max(0, v.agreedPrice - v.depositPaid);
    rows.push([
      v.expenseLabel,
      v.vendorName,
      v.agreedPrice,
      v.depositPaid,
      remaining,
      v.paymentTiming === 'מותאם אישית' && v.customTimingNote ? v.customTimingNote : v.paymentTiming,
      v.status,
      v.notes,
    ]);
  }

  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = (state.coupleNames || 'wedding-budget').replace(/[^\u0590-\u05FFa-zA-Z0-9_-]+/g, '_');
  link.href = url;
  link.download = `תקציב_חתונה_${safeName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToJSON(state: WeddingState): void {
  const jsonContent = JSON.stringify(state, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = (state.coupleNames || 'wedding-budget').replace(/[^\u0590-\u05FFa-zA-Z0-9_-]+/g, '_');
  link.href = url;
  link.download = `גיבוי_חתונה_${safeName}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedJSON(fileText: string): WeddingState | null {
  try {
    const parsed = JSON.parse(fileText) as WeddingState;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !parsed.simulation ||
      !parsed.venue ||
      !Array.isArray(parsed.expenses)
    ) {
      return null;
    }
    const defaults = createDefaultState();
    return {
      ...parsed,
      venue: {
        ...defaults.venue,
        ...(parsed.venue || {}),
      },
      vendors: Array.isArray(parsed.vendors) ? parsed.vendors : [],
      gifts: Array.isArray(parsed.gifts) ? parsed.gifts : [],
      guests: Array.isArray(parsed.guests) ? parsed.guests : [],
      alcohol:
        parsed.alcohol &&
        Array.isArray(parsed.alcohol.items) &&
        parsed.alcohol.items.length > 0
          ? parsed.alcohol
          : createDefaultAlcoholState(),
      lastUpdated: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function buildWhatsAppSummary(
  state: WeddingState,
  metrics: ComputedMetrics
): string {
  const days = getDaysUntilWedding(state.weddingDate);
  const dateDisplay = state.weddingDate
    ? state.weddingDate.split('-').reverse().join('/')
    : 'טרם נקבע';
  const countdownText =
    days === null
      ? ''
      : days < 0
        ? ' (האירוע התקיים! 🎉)'
        : days === 0
          ? ' (היום היום הגדול! 💍)'
          : ` (עוד ${days.toLocaleString('he-IL')} ימים)`;

  const totalAgreed = state.vendors.reduce(
    (sum, v) => sum + Math.max(0, v.agreedPrice),
    0
  );
  const totalDeposits = state.vendors.reduce(
    (sum, v) => sum + Math.max(0, v.depositPaid),
    0
  );
  const totalRemaining = state.vendors.reduce(
    (sum, v) => sum + Math.max(0, v.agreedPrice - v.depositPaid),
    0
  );
  const weddingDayCash = state.vendors
    .filter((v) => v.paymentTiming === 'יום האירוע')
    .reduce((sum, v) => sum + Math.max(0, v.agreedPrice - v.depositPaid), 0);

  const profitLabel =
    metrics.netProfitLoss >= 0 ? '📈 רווח צפוי' : '📉 השלמה נדרשת';
  const profitValue =
    metrics.netProfitLoss > 0
      ? `+${formatILS(metrics.netProfitLoss)}`
      : formatILS(metrics.netProfitLoss);

  const lines: string[] = [
    `💍 *סיכום תקציב חתונה — ${state.coupleNames || 'החתונה שלנו'}*`,
    `📅 תאריך: ${dateDisplay}${countdownText}`,
    '',
    `👥 *מוזמנים ונקודת איזון:*`,
    `• מוזמנים צפויים: ${state.simulation.totalGuests.toLocaleString('he-IL')} (${metrics.envelopesCount.toLocaleString('he-IL')} מעטפות)`,
    `• נקודת איזון למעטפה: ${formatILS(metrics.breakEvenPerEnvelope)}`,
    '',
    `💰 *סיכום פיננסי צפוי:*`,
    `• הכנסות צפויות: ${formatILS(metrics.totalIncome)}`,
    `• סה״כ הוצאות: ${formatILS(metrics.totalExpenses)} (${formatILS(metrics.avgCostPerGuest)} לאורח)`,
    `• ${profitLabel}: ${profitValue}`,
    '',
    `🤝 *מצב ספקים ותזרים:*`,
    `• סה״כ ספקים סגורים: ${formatILS(totalAgreed)}`,
    `• שולם במקדמות: ${formatILS(totalDeposits)}`,
    `• יתרה לתשלום: ${formatILS(totalRemaining)}`,
    `• נדרש לתשלום ביום האירוע: ${formatILS(weddingDayCash)}`,
  ];

  if (state.gifts.length > 0) {
    const actualGiftsTotal = state.gifts.reduce(
      (sum, g) => sum + Math.max(0, g.amount),
      0
    );
    const actualNet = actualGiftsTotal - metrics.totalExpenses;
    lines.push(
      '',
      `🎁 *מתנות בפועל (${state.gifts.length} רשומות):*`,
      `• סה״כ התקבל בפועל: ${formatILS(actualGiftsTotal)}`,
      `• מאזן בפועל מול הוצאות: ${actualNet > 0 ? '+' : ''}${formatILS(actualNet)}`
    );
  }

  return lines.join('\n');
}
