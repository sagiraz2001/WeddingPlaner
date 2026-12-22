import React from 'react';
import {
  Gift,
  HeartHandshake,
  Sparkles,
  TrendingUp,
  User,
  Users,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { SCENARIO_PRESETS } from '../data/defaults';
import { ComputedMetrics, SimulationParams } from '../types';
import { formatILS } from '../utils/calculations';
import { DualInput } from './DualInput';

interface SimulatorTabProps {
  simulation: SimulationParams;
  metrics: ComputedMetrics;
  onChange: (updated: SimulationParams) => void;
}

export const SimulatorTab: React.FC<SimulatorTabProps> = ({
  simulation,
  metrics,
  onChange,
}) => {
  const updateField = <K extends keyof SimulationParams>(
    key: K,
    value: SimulationParams[K]
  ) => {
    onChange({ ...simulation, [key]: value });
  };

  const applyPreset = (presetKey: keyof typeof SCENARIO_PRESETS) => {
    const preset = SCENARIO_PRESETS[presetKey];
    onChange({
      ...simulation,
      ...preset.values,
    });
  };

  const isPresetActive = (presetKey: keyof typeof SCENARIO_PRESETS) => {
    const p = SCENARIO_PRESETS[presetKey].values;
    return (
      simulation.totalGuests === p.totalGuests &&
      simulation.couplesRatio === p.couplesRatio &&
      simulation.giftPerCouple === p.giftPerCouple &&
      simulation.giftPerSingle === p.giftPerSingle
    );
  };

  const maxBar = Math.max(metrics.totalIncome, metrics.totalExpenses, 1);
  const incomeBarWidth = Math.min(100, (metrics.totalIncome / maxBar) * 100);
  const expenseBarWidth = Math.min(100, (metrics.totalExpenses / maxBar) * 100);
  const breakEvenClamped = Math.min(100, Math.max(0, metrics.coveragePercent));
  const isCovered = metrics.netProfitLoss >= 0;

  return (
    <div className="space-y-6">
      {/* Quick Scenario Presets */}
      <div className="rounded-2xl border border-[#E8E4DC] bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#B8956A]" />
              תרחישים מהירים לסימולציה
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              בחרו תרחיש מוכן בלחיצה אחת או כווננו ידנית את הנתונים למטה
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              Object.keys(SCENARIO_PRESETS) as Array<keyof typeof SCENARIO_PRESETS>
            ).map((key) => {
              const preset = SCENARIO_PRESETS[key];
              const active = isPresetActive(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyPreset(key)}
                  className={`rounded-xl border px-3 py-2 text-center transition-all cursor-pointer ${
                    active
                      ? 'border-[#B8956A] bg-[#B8956A]/10 text-[#7A5C38] shadow-2xs ring-1 ring-[#B8956A]/30'
                      : 'border-slate-200 bg-[#FAF9F6] text-slate-700 hover:border-[#B8956A]/50 hover:bg-white'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-bold">{preset.label}</div>
                  <div className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 hidden sm:block">
                    {preset.values.giftPerCouple} ₪ זוג / {preset.values.giftPerSingle} ₪ בודד
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout: Sliders Left/Start, Live Visual Breakdown Right/End */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E8E4DC] bg-white p-5 sm:p-6 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              פרמטרים לסימולטור אורחים ומתנות
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              ניתן להזיז את הסרגל או להקליד מספר מדויק ישירות בתיבה
            </p>
          </div>

          <DualInput
            label="מספר מוזמנים צפוי"
            subtitle="כמות האורחים המוערכת שתגיע בפועל לאירוע"
            value={simulation.totalGuests}
            onChange={(val) => updateField('totalGuests', val)}
            min={50}
            max={800}
            step={5}
            unit="אורחים"
            badge={`${metrics.envelopesCount} מעטפות צפויות`}
          />

          <div className="border-t border-slate-100 pt-5">
            <DualInput
              label="אחוז זוגות מכלל המוזמנים"
              subtitle="מעוגל למספר זוגי של אורחים כך שכל זוג מקבל מעטפה אחת"
              tooltip="אחוז האורחים שמגיעים בזוגות (ולא כבודדים). המספר מעוגל אוטומטית לזוגי (למשל 164 אורחים = 82 זוגות) לחישוב מדויק של מספר המעטפות."
              value={simulation.couplesRatio}
              onChange={(val) => updateField('couplesRatio', Math.min(100, val))}
              min={0}
              max={100}
              step={1}
              unit="%"
              accentColor="sage"
              badge={`${metrics.coupleGuests} אורחים (${metrics.couplesCount} זוגות) • ${metrics.singleGuests} בודדים`}
            />
          </div>

          <div className="border-t border-slate-100 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <DualInput
              label="צפי מתנה לזוג"
              subtitle="סכום ממוצע למעטפה של זוג"
              value={simulation.giftPerCouple}
              onChange={(val) => updateField('giftPerCouple', val)}
              min={400}
              max={2000}
              step={50}
              unit="₪"
            />

            <DualInput
              label="צפי מתנה לבודד"
              subtitle="סכום ממוצע למעטפה של אורח בודד"
              value={simulation.giftPerSingle}
              onChange={(val) => updateField('giftPerSingle', val)}
              min={200}
              max={1000}
              step={50}
              unit="₪"
              accentColor="sage"
            />
          </div>

          {/* Optional Family Contribution */}
          <div className="border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <HeartHandshake className="h-4 w-4 text-[#B8956A]" />
                <span className="text-sm font-semibold text-slate-800">
                  עזרה מהורים / מתנות משפחה (אופציונלי)
                </span>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <span className="text-xs font-medium text-slate-500">
                  {simulation.includeFamilyContribution ? 'כלול בחישוב' : 'לא כלול'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={simulation.includeFamilyContribution}
                  onClick={() =>
                    updateField(
                      'includeFamilyContribution',
                      !simulation.includeFamilyContribution
                    )
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                    simulation.includeFamilyContribution
                      ? 'bg-[#6F8A72]'
                      : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                      simulation.includeFamilyContribution
                        ? '-translate-x-6'
                        : '-translate-x-1'
                    }`}
                  />
                </button>
              </label>
            </div>

            {simulation.includeFamilyContribution && (
              <div className="rounded-xl bg-[#FAF9F6] border border-[#E8E4DC] p-4">
                <DualInput
                  label="סכום עזרה מהמשפחה"
                  value={simulation.familyContribution}
                  onChange={(val) => updateField('familyContribution', val)}
                  min={0}
                  max={150000}
                  step={1000}
                  unit="₪"
                  accentColor="sage"
                />
              </div>
            )}
          </div>
        </div>

        {/* Visual Feedback Column */}
        <div className="lg:col-span-5 space-y-5">
          {/* Income Breakdown Card */}
          <div className="rounded-2xl border border-[#E8E4DC] bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Gift className="h-4 w-4 text-[#B8956A]" />
                פירוט הכנסות צפויות
              </h3>
              <span className="text-sm font-extrabold text-[#6F8A72]">
                {formatILS(metrics.totalIncome)}
              </span>
            </div>

            <div className="space-y-3">
              {/* Couples Income */}
              <div className="flex items-center justify-between rounded-xl bg-[#FAF9F6] p-3.5 border border-[#EFECE5]">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B8956A]/15 text-[#8C6D46]">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-800">
                      מתנות מזוגות
                    </div>
                    <div className="text-xs text-slate-500">
                      {metrics.coupleGuests} אורחים ({metrics.couplesCount} זוגות) ×{' '}
                      {formatILS(simulation.giftPerCouple)}
                    </div>
                  </div>
                </div>
                <div className="text-left">
                  <div className="text-sm font-extrabold text-slate-900">
                    {formatILS(metrics.couplesIncome)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {metrics.totalIncome > 0
                      ? `${Math.round((metrics.couplesIncome / metrics.totalIncome) * 100)}%`
                      : '0%'}
                  </div>
                </div>
              </div>

              {/* Singles Income */}
              <div className="flex items-center justify-between rounded-xl bg-[#FAF9F6] p-3.5 border border-[#EFECE5]">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6F8A72]/15 text-[#557058]">
                    <User className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-800">
                      מתנות מבודדים
                    </div>
                    <div className="text-xs text-slate-500">
                      {metrics.singleGuests} אורחים בודדים ×{' '}
                      {formatILS(simulation.giftPerSingle)}
                    </div>
                  </div>
                </div>
                <div className="text-left">
                  <div className="text-sm font-extrabold text-slate-900">
                    {formatILS(metrics.singlesIncome)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {metrics.totalIncome > 0
                      ? `${Math.round((metrics.singlesIncome / metrics.totalIncome) * 100)}%`
                      : '0%'}
                  </div>
                </div>
              </div>

              {/* Family Contribution */}
              {simulation.includeFamilyContribution && (
                <div className="flex items-center justify-between rounded-xl bg-emerald-50/60 p-3.5 border border-emerald-200/60">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <HeartHandshake className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-emerald-900">
                        עזרה מהורים / משפחה
                      </div>
                      <div className="text-xs text-emerald-700/80">
                        תוספת ישירה להכנסות האירוע
                      </div>
                    </div>
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-extrabold text-emerald-800">
                      {formatILS(metrics.effectiveFamilyContribution)}
                    </div>
                    <div className="text-[11px] text-emerald-700/70">
                      {metrics.totalIncome > 0
                        ? `${Math.round(
                            (metrics.effectiveFamilyContribution /
                              metrics.totalIncome) *
                              100
                          )}%`
                        : '0%'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Income vs Expenses Comparison Bar */}
          <div className="rounded-2xl border border-[#E8E4DC] bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#B8956A]" />
              השוואת הכנסות מול הוצאות
            </h3>

            <div className="space-y-3.5">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-600">סה״כ הכנסות צפויות</span>
                  <span className="text-emerald-700 font-bold">
                    {formatILS(metrics.totalIncome)}
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-[#6F8A72] transition-all duration-300"
                    style={{ width: `${incomeBarWidth}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-600">סה״כ הוצאות מתוכננות</span>
                  <span className="text-[#8C6D46] font-bold">
                    {formatILS(metrics.totalExpenses)}
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#B8956A] to-[#D4B48C] transition-all duration-300"
                    style={{ width: `${expenseBarWidth}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Break-Even Coverage Progress */}
            <div className="border-t border-slate-100 pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  מד כיסוי הוצאות (נקודת איזון 100%)
                </span>
                <span
                  className={`text-sm font-extrabold ${
                    isCovered ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {Math.round(metrics.coveragePercent)}%
                </span>
              </div>

              <div className="relative h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isCovered
                      ? 'bg-emerald-500'
                      : metrics.coveragePercent >= 80
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                  }`}
                  style={{ width: `${breakEvenClamped}%` }}
                />
              </div>

              <div
                className={`flex items-start gap-2 rounded-xl p-3 text-xs font-medium ${
                  isCovered
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                    : 'bg-rose-50 text-rose-800 border border-rose-200/70'
                }`}
              >
                {isCovered ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                    <span>
                      המתנות הצפויות מכסות 100% מההוצאות ומשאירות עודף משוער של{' '}
                      <strong>{formatILS(metrics.netProfitLoss)}</strong>.
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                    <span>
                      חסרים{' '}
                      <strong>{formatILS(Math.abs(metrics.netProfitLoss))}</strong>{' '}
                      לכיסוי מלא של ההוצאות. כדי להתאזן נדרשת מתנה ממוצעת של{' '}
                      <strong>{formatILS(metrics.breakEvenPerEnvelope)}</strong>{' '}
                      למעטפה.
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
