import { CustomerManagementSectionShell } from "~/layouts/CustomerManagementSectionShell";
import { FormManagementPage } from "~/features/forms/FormManagementPage";

export default function CustomerManagementFormRoute() {
  return (
    <CustomerManagementSectionShell>
      <FormManagementPage />
    </CustomerManagementSectionShell>
  );
}

