import "./customer-management.css";

export function CustomerManagementTabs() {
  return (
    <div className="customer-management-tabs" aria-label="Customer management tabs">
      <span
        className="customer-management-tab customer-management-tab-active"
        aria-current="page"
      >
        Registration management
      </span>
      <span className="customer-management-tab customer-management-tab-inactive">
        Form management
      </span>
      <span className="customer-management-tab customer-management-tab-inactive">
        Email management
      </span>
    </div>
  );
}
