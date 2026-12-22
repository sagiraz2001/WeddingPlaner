import React, { useEffect, useState } from 'react';

interface DualInputProps {
  label: string;
  subtitle?: string;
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
    <div className={`space-y-2.5 ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <label className="text-sm font-semibold text-slate-800">{label}</label>
            {badge && (
              <span className="inline-flex items-center rounded-full bg-[#B8956A]/12 px-2.5 py-0.5 text-xs font-medium text-[#8C6D46]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>

        <div className="relative flex items-center">
          <input
            type="number"
            inputMode="numeric"
            value={textValue}
            onChange={handleManualChange}
            onFocus={() => setIsFocused(true)}
            onBlur={handleBlur}
            disabled={disabled}
            aria-label={label}
            className="w-28 sm:w-32 rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-1.5 text-center text-sm font-bold text-slate-800 shadow-xs transition-all focus:border-[#B8956A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B8956A]/20"
          />
          {unit && (
            <span className="pointer-events-none absolute left-3 text-xs font-semibold text-slate-400">
              {unit}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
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
