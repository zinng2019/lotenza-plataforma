import React, { useState, useRef, useEffect } from 'react';
import { ChevronDownIcon } from './Icons';

interface FilterDropdownProps {
  label: string;
  options: string[];
  selectedValue: string;
  onSelect: (value: string) => void;
  disabled?: boolean;
}

const FilterDropdown: React.FC<FilterDropdownProps> = ({ label, options, selectedValue, onSelect, disabled = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [wrapperRef]);
  
  const handleSelect = (option: string) => {
    onSelect(option);
    setIsOpen(false);
  };

  const displayLabel = selectedValue ? selectedValue : label;

  return (
    <div className="relative inline-block text-left" ref={wrapperRef}>
      <div>
        <button
          type="button"
          className={`flex items-center justify-between w-full rounded-xl px-4 py-2 text-[12px] font-bold transition-all outline-none ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          style={{ minWidth: '180px', backgroundColor: '#151720', color: '#ffffff', border: '1px solid rgba(255,255,255,0.1)' }}
        >
          <span>{displayLabel}</span>
          <ChevronDownIcon />
        </button>
      </div>

      {isOpen && (
        <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-xl shadow-xl z-20 overflow-hidden" style={{ backgroundColor: '#1a1d27', border: '1px solid rgba(255,255,255,0.1)' }}>
          <div className="py-1 max-h-60 overflow-y-auto" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
            <a href="#" onClick={(e) => { e.preventDefault(); handleSelect(''); }} className="block px-4 py-2 text-sm transition-colors" style={{ color: '#ffffff', backgroundColor: 'transparent' }} onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)'} onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'} role="menuitem">{label}</a>
            {(options || []).map(option => (
              <a href="#" key={option} onClick={(e) => { e.preventDefault(); handleSelect(option); }} className="block px-4 py-2 text-sm transition-colors" style={{ color: '#ffffff', backgroundColor: 'transparent' }} onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)'} onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'} role="menuitem">{option}</a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
export default FilterDropdown;