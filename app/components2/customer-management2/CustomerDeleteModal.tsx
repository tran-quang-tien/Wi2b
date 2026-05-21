import type { RegistrationRecord } from "./types";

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
      ? "Admin can delete the selected customer profiles only from the app or keep a separate future workflow to delete or disconnect them from Shopify admin."
      : "Admin can delete this customer profile only from the app or keep a separate future workflow to delete or disconnect it from Shopify admin.";

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-user-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="modal-title" id="delete-user-title">
          Delete user
        </h2>
        <p className="modal-body">{description}</p>
        <div className="modal-actions">
          {/* <s-button variant="tertiary" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </s-button> */}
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
