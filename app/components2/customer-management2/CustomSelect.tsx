import { useEffect, useRef, useState } from "react";

function ChevronIcon() {
  return (
    <svg
      className="custom-select-chevron"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m6 8 4 4 4-4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CustomSelect({
  id,
  value,
  options,
  placeholder = "Select",
  disabled,
  invalid,
  describedBy,
  onChange,
}: {
  id: string;
  value: string;
  options: string[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  onChange: (value: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listboxId = `${id}-listbox`;
  const selectedLabel = value || placeholder;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (typeof document === "undefined") {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  return (
    <div
      className={`custom-select-wrap${invalid ? " custom-select-wrap-invalid" : ""}`}
      ref={rootRef}
    >
      <button
        id={id}
        type="button"
        className={`custom-select-trigger${invalid ? " custom-select-trigger-invalid" : ""}`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-describedby={describedBy}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span className={`custom-select-value${value ? "" : " custom-select-placeholder"}`}>
          {selectedLabel}
        </span>
        <ChevronIcon />
      </button>
      {isOpen ? (
        <div
          id={listboxId}
          className="custom-select-menu"
          role="listbox"
          aria-labelledby={id}
        >
          {options.map((option) => {
            const isSelected = option === value;

            return (
              <button
                key={option}
                type="button"
                role="option"
                className={`custom-select-option${isSelected ? " custom-select-option-selected" : ""}`}
                aria-selected={isSelected}
                onClick={() => {
                  onChange(option);
                  setIsOpen(false);
                }}
              >
                <span>{option}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
