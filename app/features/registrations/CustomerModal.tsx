import { useEffect } from "react";
import { useAppBridge } from "@shopify/app-bridge-react";
import { CustomerForm } from "./CustomerForm";
import type { RegistrationFormValues } from "~/types/registration.types";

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
  const shopify = useAppBridge();

  useEffect(() => {
    shopify.modal.show("customer-modal");
    return () => {
      shopify.modal.hide("customer-modal");
    };
  }, [shopify]);

  return (
    <s-modal
      id="customer-modal"
      heading={mode === "add" ? "Create new customer" : "Edit information"}
      size="small"
      onHide={onClose}
    >
      <div style={{ padding: "16px" }}>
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
    </s-modal>
  );
}
