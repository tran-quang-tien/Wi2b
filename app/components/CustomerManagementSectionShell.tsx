import { NavLink } from "react-router";

import styles from "./customer-management-section-shell.module.css";

type CustomerManagementSectionShellProps = {
  children: React.ReactNode;
  action?: React.ReactNode;
};

const navigationItems = [
  {
    label: "Registration management",
    to: "/app/customer-management/registration-management",
  },
  {
    label: "Form management",
    to: "/app/customer-management/form-management",
  },
  {
    label: "Email management",
    to: "/app/customer-management/email-management",
  },
] as const;

export function CustomerManagementSectionShell({
  children,
  action,
}: CustomerManagementSectionShellProps) {
  return (
    <s-page inlineSize="base">
      <div className={styles.page}>
        <div className={styles.layout}>
          <s-stack direction="block" gap="large-300">
            <h1 className={styles.title}>Customer management</h1>

            <div className={styles.headerRow}>
              <div
                className={styles.tabs}
                role="tablist"
                aria-label="Customer management sections"
              >
                {navigationItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `${styles.tabLink} ${isActive ? styles.tabLinkActive : ""}`
                    }
                    role="tab"
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
              {action && <div className={styles.headerAction}>{action}</div>}
            </div>
          </s-stack>

          <div className={styles.content}>{children}</div>
        </div>
      </div>
    </s-page>
  );
}
