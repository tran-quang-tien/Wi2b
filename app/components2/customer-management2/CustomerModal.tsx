import { useEffect } from "react";
import { CustomerForm } from "./CustomerForm";
import type { RegistrationFormValues } from "./types";

function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M6 6l8 8M14 6l-8 8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CustomerModal({
  mode,
  initialValues,
  isSubmitting,
  onClose,
  onSave,
}: {
  mode: "add" | "edit";
  initialValues: RegistrationFormValues;
  isSubmitting?: boolean;
  onClose: () => void;
  onSave: (values: RegistrationFormValues) => void;
}) {
  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  return (
    <div className="customer-modal-backdrop">
      <button
        type="button"
        className="customer-modal-overlay"
        aria-label="Close modal"
        onClick={onClose}
      />
      <div
        className="customer-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-modal-title"
      >
        <div className="customer-modal-header">
          <h2 className="customer-modal-title" id="customer-modal-title">
            {mode === "add" ? "Create new customer" : "Edit information"}
          </h2>
          <button
            type="button"
            className="customer-modal-close"
            aria-label="Close modal"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>

        <CustomerForm
          variant="modal"
          initialValues={initialValues}
          submitLabel="Save"
          isSubmitting={isSubmitting}
          visibleFieldKeys={[
            "name",
            "email",
            "address",
            "country",
            "taxId",
            "businessType",
          ]}
          onSubmit={onSave}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}
