import type { RegistrationRecord } from "./types";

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

export function CustomerDeleteModal({
  customer,
  selectedCount,
  isSubmitting,
  onClose,
  onDeleteFromApp,
  onDeleteFromBoth,
}: {
  customer: RegistrationRecord | null;
  selectedCount: number;
  isSubmitting: boolean;
  onClose: () => void;
  onDeleteFromApp: () => void;
  onDeleteFromBoth: () => void;
}) {
  if (!customer) {
    return null;
  }

  const description =
    selectedCount > 1
      ? "You can choose to delete these customer profiles in our app only or both in our app and from Shopify admin."
      : "You can choose to delete this customer profile in our app only or both in our app and from Shopify admin.";

  return (
    <div className="modal-backdrop">
      <button
        type="button"
        className="customer-modal-overlay"
        aria-label="Close modal"
        onClick={onClose}
      />
      <div
        className="delete-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-user-title"
      >
        <div className="delete-modal__header">
          <h2 className="delete-modal__title" id="delete-user-title">
            Delete user
          </h2>
          <button
            type="button"
            className="delete-modal__close"
            aria-label="Close modal"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        <div className="delete-modal__body">
          <p className="delete-modal__description">{description}</p>
        </div>
        <div className="delete-modal__footer">
          <s-button
            variant="secondary"
            disabled={isSubmitting}
            onClick={onDeleteFromApp}
          >
            Delete from app
          </s-button>
          <s-button
            variant="primary"
            tone="critical"
            disabled={isSubmitting}
            onClick={onDeleteFromBoth}
          >
            Delete from both
          </s-button>
        </div>
      </div>
    </div>
  );
}
