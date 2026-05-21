function SearchIcon() {
  return (
    <svg
      className="search-input-icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <circle cx="9" cy="9" r="5.75" />
      <path d="M13.25 13.25 17 17" />
    </svg>
  );
}

export function CustomerSearchBar({
  value,
  onChange,
  onCancel,
}: {
  value: string;
  onChange: (value: string) => void;
  onCancel: () => void;
}) {
  return (
    <div className="search-bar">
      <div className="search-input-wrap">
        <SearchIcon />
        <input
          autoFocus
          className="search-input"
          type="search"
          aria-label="Search customers"
          placeholder="Search in all"
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      </div>
      <button type="button" className="text-button" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
