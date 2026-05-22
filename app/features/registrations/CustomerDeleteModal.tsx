import { useEffect } from "react";
import { useAppBridge } from "@shopify/app-bridge-react";
import type { RegistrationRecord } from "~/types/registration.types";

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
  const shopify = useAppBridge();

  useEffect(() => {
    if (customer) {
      shopify.modal.show("delete-user-modal");
    } else {
      shopify.modal.hide("delete-user-modal");
    }
  }, [customer, shopify]);

  if (!customer) {
    return null;
  }

  const description =
    selectedCount > 1
      ? "You can delete the selected customer profiles only from the app or keep a separate future workflow to delete or disconnect them from Shopify admin."
      : "You can delete this customer profile only from the app or keep a separate future workflow to delete or disconnect it from Shopify admin.";

  return (
    <s-modal
      id="delete-user-modal"
      heading="Delete user"
      size="small"
      onHide={onClose}
    >
      <s-stack gap="base">
        <s-text>{description}</s-text>
      </s-stack>
      <s-button
        slot="secondary-actions"
        variant="secondary"
        disabled={isSubmitting}
        onClick={onDeleteFromApp}
      >
        Delete from app
      </s-button>
      <s-button
        slot="primary-action"
        variant="primary"
        tone="critical"
        disabled={isSubmitting}
        onClick={onDeleteFromBoth}
      >
        Delete from both
      </s-button>
    </s-modal>
  );
}
