import { useEffect, useRef } from "react";
import {
  type SortBy,
  type SortDirection,
  SORT_FIELDS,
} from "./types";

function SearchButtonIcon() {
  return (
    <svg
      className="toolbar-icon"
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

function SortButtonIcon() {
  return (
    <svg
      className="toolbar-icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M7 4v12" />
      <path d="m4.5 6.5 2.5-2.5 2.5 2.5" />
      <path d="M13 16V4" />
      <path d="m10.5 13.5 2.5 2.5 2.5-2.5" />
    </svg>
  );
}

function DirectionArrow({
  direction,
}: {
  direction: SortDirection;
}) {
  return (
    <span className="sort-direction-icon" aria-hidden="true">
      {direction === "ASC" ? "↑" : "↓"}
    </span>
  );
}

export function SearchToolbarButton({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="toolbar-icon-button"
      onClick={onClick}
      aria-label="Search customers"
    >
      <SearchButtonIcon />
    </button>
  );
}

export function CustomerSortPopover({
  isOpen,
  sortBy,
  sortDirection,
  onToggle,
  onChange,
}: {
  isOpen: boolean;
  sortBy: SortBy;
  sortDirection: SortDirection;
  onToggle: () => void;
  onChange: (value: { sortBy: SortBy; sortDirection: SortDirection }) => void;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (typeof document === "undefined") {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        onToggle();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onToggle();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onToggle]);

  const directionOptions: Record<SortBy, { value: SortDirection; label: string }[]> = {
    NAME: [
      { value: "ASC", label: "A-Z" },
      { value: "DESC", label: "Z-A" },
    ],
    CREATED: [
      { value: "ASC", label: "Oldest first" },
      { value: "DESC", label: "Newest first" },
    ],
  };

  return (
    <div className="sort-popover-wrap" ref={rootRef}>
      <button
        type="button"
        className="toolbar-icon-button"
        onClick={onToggle}
        aria-label="Sort customers"
        aria-expanded={isOpen}
      >
        <SortButtonIcon />
      </button>
      {isOpen ? (
        <div className="sort-popover">
          <div className="sort-popover-group">
            <p className="sort-popover-title">Sort by</p>
            <div className="sort-options">
              {SORT_FIELDS.map((field) => {
                const active = sortBy === field;

                return (
                  <label
                    key={field}
                    className="sort-radio-row"
                  >
                    <input
                      type="radio"
                      name="sortBy"
                      checked={active}
                      onChange={() =>
                        onChange({
                          sortBy: field,
                          sortDirection: sortDirection,
                        })
                      }
                    />
                    <span>{field === "NAME" ? "Name" : "Created"}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="sort-direction-list">
              {directionOptions[sortBy].map((option) => {
                const active = sortDirection === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    className={`sort-direction-button ${active ? "active" : ""}`}
                    onClick={() =>
                      onChange({
                        sortBy,
                        sortDirection: option.value,
                      })
                    }
                  >
                    <DirectionArrow direction={option.value} />
                    <span>{option.label}</span>
                  </button>
                );
              })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
