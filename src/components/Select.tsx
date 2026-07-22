import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
}

export default function Select({
  options,
  value,
  onChange,
  className = "",
  disabled = false,
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption =
    options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isFullWidth = className.includes("w-full");

  return (
    <div
      ref={containerRef}
      className={`relative text-left ${
        isFullWidth ? "w-full block" : "inline-block"
      } ${className}`}
    >
      <div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center justify-between w-full px-4.5 py-2 text-xs font-semibold bg-white border border-border-warm rounded-lg shadow-sm hover:bg-neutral-50 focus:outline-none focus:ring-2 focus:ring-brand-teal/20 text-charcoal cursor-pointer min-w-[180px] disabled:opacity-75 disabled:cursor-not-allowed transition-all duration-150"
        >
          <span className="truncate">{selectedOption?.label}</span>
          <ChevronDown
            className={`w-4 h-4 ml-2 text-muted-gray shrink-0 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-full bg-white border border-border-warm rounded-lg shadow-lg z-50 py-1 overflow-hidden animate-scale-up origin-top-right">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-brand-teal text-white"
                    : "text-charcoal hover:bg-brand-teal/10 hover:text-brand-teal"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-white shrink-0 ml-1.5" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
