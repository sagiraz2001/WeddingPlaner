import React, { useEffect, useState } from 'react';
import { InfoTooltip } from './InfoTooltip';

interface DualInputProps {
  label: string;
  subtitle?: string;
  tooltip?: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  accentColor?: 'gold' | 'sage';
  disabled?: boolean;
  badge?: string;
}

export const DualInput: React.FC<DualInputProps> = ({
  label,
  subtitle,
  tooltip,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = '',
  accentColor = 'gold',
  disabled = false,
  badge,
}) => {
  const [textValue, setTextValue] = useState<string>(String(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setTextValue(String(value));
    }
  }, [value, isFocused]);

  const clampedForSlider = Math.min(max, Math.max(min, value));
  const percent = max > min ? ((clampedForSlider - min) / (max - min)) * 100 : 0;
  const fillHex = accentColor === 'sage' ? '#6F8A72' : '#B8956A';

  const handleManualChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setTextValue(raw);
    if (raw.trim() === '') {
      onChange(0);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = Number(textValue);
    if (textValue.trim() === '' || Number.isNaN(parsed) || parsed < 0) {
      onChange(0);
      setTextValue('0');
    } else {
      setTextValue(String(parsed));
    }
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const num = Number(e.target.value);
    onChange(num);
    setTextValue(String(num));
  };

  return (
    <div className={`space-y-3 ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <label className="text-sm font-bold text-slate-800">{label}</label>
            {tooltip && <InfoTooltip text={tooltip} label={`הסבר על ${label}`} />}
          </div>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              {subtitle}
            </p>
          )}
          {badge && (
            <div className="mt-1.5">
              <span className="inline-flex items-center rounded-full bg-[#B8956A]/12 border border-[#B8956A]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#84643E]">
                {badge}
              </span>
            </div>
          )}
        </div>

        {/* Synced Manual Numeric Input with clear unit */}
        <div className="shrink-0 flex min-h-[44px] sm:min-h-0 items-center rounded-xl border border-slate-200 bg-[#FAF9F6] focus-within:border-[#B8956A] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#B8956A]/20 transition-all overflow-hidden">
          <input
            type="number"
            inputMode="numeric"
            value={textValue}
            onChange={handleManualChange}
            onFocus={() => setIsFocused(true)}
            onBlur={handleBlur}
            disabled={disabled}
            aria-label={label}
            dir="ltr"
            className="w-20 sm:w-24 bg-transparent px-2.5 py-2 text-center text-base sm:text-sm font-extrabold text-slate-900 focus:outline-none"
          />
          {unit && (
            <span className="border-r border-slate-200/80 bg-white/70 px-2.5 py-2 text-xs font-semibold text-slate-500 select-none">
              {unit}
            </span>
          )}
        </div>
      </div>

      {/* Smooth Touch-Friendly Range Slider */}
      <div className="flex min-h-[40px] sm:min-h-[28px] items-center">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={clampedForSlider}
          onChange={handleSliderChange}
          disabled={disabled}
          aria-label={`${label} סרגל הזזה`}
          className="wedding-slider"
          style={{
            background: `linear-gradient(to left, ${fillHex} ${percent}%, #E7E5DF ${percent}%)`,
          }}
        />
      </div>

      <div className="flex justify-between text-[11px] text-slate-400 font-medium px-0.5">
        <span>
          {min.toLocaleString('he-IL')}
          {unit ? ` ${unit}` : ''}
        </span>
        <span>
          {max.toLocaleString('he-IL')}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
    </div>
  );
};
