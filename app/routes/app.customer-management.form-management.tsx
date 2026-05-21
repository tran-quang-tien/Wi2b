import { CustomerManagementPlaceholderPage } from "../components/customer-management/CustomerManagementPlaceholderPage";
import { CustomerManagementSectionShell } from "../components/customer-management/CustomerManagementSectionShell";

export default function CustomerManagementFormRoute() {
  return (
    <CustomerManagementSectionShell>
      <CustomerManagementPlaceholderPage
        title="Form management"
        description="Route scaffold ready. Form management UI can be implemented here."
      />
    </CustomerManagementSectionShell>
  );
}
