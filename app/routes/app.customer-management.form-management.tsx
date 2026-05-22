import { CustomerManagementSectionShell } from "../components/CustomerManagementSectionShell";
import { FormManagementPage } from "../features/forms/components/FormManagementPage";

export default function CustomerManagementFormRoute() {
  return (
    <CustomerManagementSectionShell>
      <FormManagementPage />
    </CustomerManagementSectionShell>
  );
}
