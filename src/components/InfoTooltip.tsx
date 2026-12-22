import React, { useEffect, useRef, useState } from 'react';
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
  const wrapperRef = useRef<HTMLSpanElement>(null);

  const isOpen = hovered || pinned;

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
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setPinned((prev) => !prev);
        }}
        aria-label={label}
        aria-expanded={isOpen}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-[#B8956A]/15 hover:text-[#8C6D46] focus:outline-none focus:ring-2 focus:ring-[#B8956A]/30 cursor-pointer"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {isOpen && (
        <span
          role="tooltip"
          className="absolute bottom-full right-1/2 translate-x-1/2 mb-2 z-50 w-60 sm:w-64 rounded-xl border border-[#E8E4DC] bg-slate-900 px-3.5 py-2.5 text-right text-xs font-normal leading-relaxed text-white shadow-xl pointer-events-auto"
        >
          {text}
          <span className="absolute top-full right-1/2 translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900" />
        </span>
      )}
    </span>
  );
};
