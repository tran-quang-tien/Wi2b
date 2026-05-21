import { CustomerManagementPlaceholderPage } from "../components/CustomerManagementPlaceholderPage";
import { CustomerManagementSectionShell } from "../components/CustomerManagementSectionShell";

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
