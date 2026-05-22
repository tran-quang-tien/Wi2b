import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./customer-management.css";
import { REGISTRATION_STATUSES, type RegistrationStatus } from "~/types/registration.types";

const labels: Record<RegistrationStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

const statusClassNames: Record<RegistrationStatus, string> = {
  PENDING: "status-select-pending",
  APPROVED: "status-select-approved",
  REJECTED: "status-select-rejected",
};

function ChevronIcon() {
  return (
    <svg
      className="status-select-chevron"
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

function CheckIcon() {
  return (
    <svg
      className="status-option-check"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m3.5 8 2.5 2.5 6-6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CustomerStatusSelect({
  value,
  disabled,
  onChange,
}: {
  value: RegistrationStatus;
  disabled: boolean;
  onChange: (value: RegistrationStatus) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuStyle, setMenuStyle] = useState<{
    top: number;
    left: number;
    minWidth: number;
  } | null>(null);

  useEffect(() => {
    if (!isOpen || !rootRef.current) {
      return;
    }

    if (typeof window === "undefined") {
      return;
    }

    const updateMenuPosition = () => {
      const rect = rootRef.current?.getBoundingClientRect();

      if (!rect) {
        return;
      }

      const menuWidth = Math.max(rect.width, 136);
      const viewportWidth = window.innerWidth;
      const left = Math.min(
        Math.max(8, rect.left),
        Math.max(8, viewportWidth - menuWidth - 8),
      );

      setMenuStyle({
        top: rect.bottom + 6,
        left,
        minWidth: menuWidth,
      });
    };

    updateMenuPosition();

    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);

    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (typeof document === "undefined") {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const clickedTrigger = rootRef.current?.contains(target);
      const clickedMenu = menuRef.current?.contains(target);

      if (!clickedTrigger && !clickedMenu) {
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
      className={`status-select-wrap ${isOpen ? "is-open" : ""}`}
      data-open={isOpen ? "true" : "false"}
      ref={rootRef}
    >
      <button
        type="button"
        className={`status-select-trigger ${statusClassNames[value]}`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span className="status-select-value">{labels[value]}</span>
        <ChevronIcon />
      </button>
      {isOpen && menuStyle && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              className="status-select-menu"
              role="listbox"
              aria-label="Registration status"
              style={{
                position: "fixed",
                top: menuStyle.top,
                left: menuStyle.left,
                minWidth: menuStyle.minWidth,
              }}
            >
              {REGISTRATION_STATUSES.map((status) => {
                const isSelected = status === value;

                return (
                  <button
                    key={status}
                    type="button"
                    role="option"
                    className={`status-option ${isSelected ? "status-option-selected" : ""}`}
                    aria-selected={isSelected}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      onChange(status);
                      setIsOpen(false);
                    }}
                  >
                    <span>{labels[status]}</span>
                    {isSelected ? <CheckIcon /> : null}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
