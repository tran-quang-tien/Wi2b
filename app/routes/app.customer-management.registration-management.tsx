import { CustomerManagementPlaceholderPage } from "../components/customer-management/CustomerManagementPlaceholderPage";
import { CustomerManagementSectionShell } from "../components/customer-management/CustomerManagementSectionShell";

export default function CustomerManagementRegistrationRoute() {
  return (
    <CustomerManagementSectionShell>
      <CustomerManagementPlaceholderPage
        title="Registration management"
        description="Route scaffold ready. Registration management UI can be implemented here."
      />
    </CustomerManagementSectionShell>
  );
}
