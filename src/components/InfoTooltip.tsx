import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface InfoTooltipProps {
  text: string;
  label?: string;
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  text,
  label = 'מידע נוסף',
}) => {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);

  const isOpen = hovered || pinned;

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const tooltipWidth = Math.min(260, window.innerWidth - 24);
    const tooltipHeight = tooltipRef.current?.offsetHeight || 76;

    // Center horizontally over button, clamped strictly inside viewport with 12px margin
    let left = rect.left + rect.width / 2 - tooltipWidth / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - tooltipWidth - 12));

    // Prefer above button; flip below if near top of viewport
    let top = rect.top - tooltipHeight - 10;
    if (top < 12) {
      top = rect.bottom + 10;
    }

    setCoords({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;
    const handleReposition = () => updatePosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!pinned) return;
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setPinned(false);
        setHovered(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinned(false);
        setHovered(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [pinned]);

  return (
    <span
      ref={wrapperRef}
      className="relative inline-flex items-center align-middle no-print"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setPinned((prev) => !prev);
        }}
        aria-label={label}
        aria-expanded={isOpen}
        className="inline-flex h-8 w-8 sm:h-6 sm:w-6 -my-1.5 sm:my-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-[#B8956A]/15 hover:text-[#8C6D46] focus:outline-none focus:ring-2 focus:ring-[#B8956A]/30 cursor-pointer"
      >
        <HelpCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
      </button>

      {isOpen && (
        <span
          ref={tooltipRef}
          role="tooltip"
          style={
            coords
              ? {
                  position: 'fixed',
                  top: `${coords.top}px`,
                  left: `${coords.left}px`,
                  width: `${Math.min(260, window.innerWidth - 24)}px`,
                }
              : { position: 'fixed', visibility: 'hidden' }
          }
          className="z-50 rounded-xl border border-[#E8E4DC] bg-slate-900 px-3.5 py-2.5 text-right text-xs font-normal leading-relaxed text-white shadow-xl pointer-events-auto"
        >
          {text}
        </span>
      )}
    </span>
  );
};
