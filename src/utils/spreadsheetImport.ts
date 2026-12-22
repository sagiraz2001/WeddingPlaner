import * as XLSX from 'xlsx';
import { GiftItem, GuestItem } from '../types';

export interface ParsedSpreadsheet {
  headers: string[];
  rows: Record<string, string>[];
}

export async function parseSpreadsheetFile(
  file: File
): Promise<ParsedSpreadsheet> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', codepage: 65001 });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { headers: [], rows: [] };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(
    sheet,
    { header: 1, defval: '' }
  );

  if (matrix.length === 0) {
    return { headers: [], rows: [] };
  }

  const rawHeaders = matrix[0].map((cell, idx) => {
    const cleaned = String(cell ?? '').trim();
    return cleaned || `עמודה ${idx + 1}`;
  });

  const rows: Record<string, string>[] = [];
  for (let i = 1; i < matrix.length; i++) {
    const rowArr = matrix[i];
    if (!rowArr) continue;
    const hasContent = rowArr.some((cell) => String(cell ?? '').trim() !== '');
    if (!hasContent) continue;

    const obj: Record<string, string> = {};
    rawHeaders.forEach((h, idx) => {
      obj[h] = String(rowArr[idx] ?? '').trim();
    });
    rows.push(obj);
  }

  return { headers: rawHeaders, rows };
}

export function downloadExcelTemplate(
  filename: string,
  headers: string[],
  sampleRows: (string | number)[][]
): void {
  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
  worksheet['!views'] = [{ RTL: true }];
  worksheet['!cols'] = headers.map(() => ({ wch: 20 }));

  const workbook = XLSX.utils.book_new();
  workbook.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(workbook, worksheet, 'נתונים');
  XLSX.writeFile(workbook, filename);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(filename: string, rows: (string | number)[][]): void {
  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportGiftsToCSV(gifts: GiftItem[], coupleNames: string): void {
  const rows: (string | number)[][] = [
    ['שם האורח / משפחה', 'צד / קבוצה', 'סכום (₪)', 'אמצעי תשלום', 'מספר צ׳ק / הערות', 'סטטוס הפקדה'],
    ...gifts.map((g) => [
      g.guestName,
      g.sideGroup,
      g.amount,
      g.paymentMethod,
      g.checkNumberOrNotes,
      g.depositStatus,
    ]),
  ];
  const safeName = (coupleNames || 'wedding').replace(/[^\u0590-\u05FFa-zA-Z0-9_-]+/g, '_');
  triggerCsvDownload(`מתנות_חתונה_${safeName}.csv`, rows);
}

export function exportGuestsToCSV(guests: GuestItem[], coupleNames: string): void {
  const rows: (string | number)[][] = [
    ['שם מלא', 'צד', 'קבוצה', 'כמות מוזמנים', 'סטטוס אישור הגעה', 'טלפון', 'הערות'],
    ...guests.map((g) => [
      g.fullName,
      g.side,
      g.group,
      g.count,
      g.rsvpStatus,
      g.phone,
      g.notes,
    ]),
  ];
  const safeName = (coupleNames || 'wedding').replace(/[^\u0590-\u05FFa-zA-Z0-9_-]+/g, '_');
  triggerCsvDownload(`רשימת_מוזמנים_${safeName}.csv`, rows);
}

export function findBestHeader(headers: string[], keywords: string[]): string {
  for (const kw of keywords) {
    const match = headers.find((h) => h.toLowerCase().includes(kw.toLowerCase()));
    if (match) return match;
  }
  return '';
}
