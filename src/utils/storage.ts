import { createDefaultAlcoholState, createDefaultState } from '../data/defaults';
import { WeddingState } from '../types';

export const STORAGE_KEY = 'wedding-budget-planner-il-v1';

export function loadWeddingState(): WeddingState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<WeddingState>;
    const defaults = createDefaultState();
    const defaultAlcohol = createDefaultAlcoholState();

    return {
      coupleNames:
        typeof parsed.coupleNames === 'string'
          ? parsed.coupleNames
          : defaults.coupleNames,
      weddingDate:
        typeof parsed.weddingDate === 'string'
          ? parsed.weddingDate
          : defaults.weddingDate,
      simulation: {
        ...defaults.simulation,
        ...(parsed.simulation || {}),
      },
      venue: {
        ...defaults.venue,
        ...(parsed.venue || {}),
      },
      expenses:
        Array.isArray(parsed.expenses) && parsed.expenses.length > 0
          ? parsed.expenses
          : defaults.expenses,
      vendors: Array.isArray(parsed.vendors) ? parsed.vendors : defaults.vendors,
      gifts: Array.isArray(parsed.gifts) ? parsed.gifts : [],
      guests: Array.isArray(parsed.guests) ? parsed.guests : [],
      alcohol:
        parsed.alcohol && Array.isArray(parsed.alcohol.items) && parsed.alcohol.items.length > 0
          ? {
              ...defaultAlcohol,
              ...parsed.alcohol,
            }
          : defaultAlcohol,
      lastUpdated:
        typeof parsed.lastUpdated === 'string'
          ? parsed.lastUpdated
          : new Date().toISOString(),
    };
  } catch {
    return createDefaultState();
  }
}

export function saveWeddingState(state: WeddingState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}
