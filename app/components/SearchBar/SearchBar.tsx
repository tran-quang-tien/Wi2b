import { useEffect, useRef } from "react";
import styles from "./SearchBar.module.css";

export function SearchBar({
  value,
  placeholder = "Search",
  ariaLabel = "Search",
  onChange,
  onCancel,
}: {
  value: string;
  placeholder?: string;
  ariaLabel?: string;
  onChange: (value: string) => void;
  onCancel: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSearchClick = () => {
    inputRef.current?.focus();
  };

  return (
    <div className={styles.container}>
      <div className={styles.inputWrap}>
        <s-button
          variant="tertiary"
          icon="search"
          onClick={handleSearchClick}
          accessibilityLabel={ariaLabel}
        />
        <input
          ref={inputRef}
          className={styles.input}
          type="search"
          aria-label={ariaLabel}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      </div>
      <s-button variant="tertiary" onClick={onCancel}>
        Cancel
      </s-button>
    </div>
  );
}
