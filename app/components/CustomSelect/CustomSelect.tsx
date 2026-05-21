import { useEffect, useRef, useState } from "react";
import styles from "./CustomSelect.module.css";

function ChevronIcon() {
  return (
    <svg
      className={styles.chevron}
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
      className={`${styles.wrap}${invalid ? ` ${styles.triggerInvalid}` : ""}`}
      ref={rootRef}
    >
      <button
        id={id}
        type="button"
        className={`${styles.trigger}${invalid ? ` ${styles.triggerInvalid}` : ""}`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-describedby={describedBy}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span
          className={`${styles.value}${value ? "" : ` ${styles.placeholder}`}`}
        >
          {selectedLabel}
        </span>
        <ChevronIcon />
      </button>
      {isOpen ? (
        <div
          id={listboxId}
          className={styles.menu}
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
                className={`${styles.option}${isSelected ? ` ${styles.optionSelected}` : ""}`}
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
