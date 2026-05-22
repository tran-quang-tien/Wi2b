import styles from "./registration-management.module.css";
import { CustomerStatusSelect } from "./CustomerStatusSelect";
import type { RegistrationRecord, RegistrationStatus } from "~/types/registration.types";

export function CustomerTable({
  customers,
  selectedIds,
  selectedCount,
  isSubmitting,
  onToggleSelection,
  onToggleAll,
  onStatusChange,
  onEdit,
  onDelete,
  onBulkApprove,
  onBulkReject,
  onBulkDelete,
}: {
  customers: RegistrationRecord[];
  selectedIds: string[];
  selectedCount: number;
  isSubmitting: boolean;
  onToggleSelection: (id: string) => void;
  onToggleAll: () => void;
  onStatusChange: (id: string, status: RegistrationStatus) => void;
  onEdit: (customer: RegistrationRecord) => void;
  onDelete: (customer: RegistrationRecord) => void;
  onBulkApprove: () => void;
  onBulkReject: () => void;
  onBulkDelete: () => void;
}) {
  const allSelected =
    customers.length > 0 &&
    customers.every((customer) => selectedIds.includes(customer.id));

  return (
    <s-box>
      <table className={styles.table}>
        <colgroup>
          <col className={styles.checkboxColumn} />
          <col className={styles.nameColumn} />
          <col className={styles.emailColumn} />
          <col className={styles.statusColumn} />
          <col className={styles.actionColumn} />
        </colgroup>
        <thead className={styles.tableHeader}>
          {selectedCount > 0 ? (
            <tr>
              <th colSpan={5} style={{ padding: 0 }}>
                <div className={styles.bulkBar}>
                  <div className={styles.bulkInfo}>
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={onToggleAll}
                      style={{ margin: 0, cursor: "pointer" }}
                    />
                    <span>{selectedCount} selected</span>
                  </div>
                  <div className={styles.bulkActions}>
                    <s-button
                      variant="secondary"
                      disabled={isSubmitting}
                      onClick={onBulkApprove}
                    >
                      Approve
                    </s-button>
                    <s-button
                      variant="secondary"
                      disabled={isSubmitting}
                      onClick={onBulkReject}
                    >
                      Reject
                    </s-button>
                    <s-button
                      variant="secondary"
                      tone="critical"
                      disabled={isSubmitting}
                      onClick={onBulkDelete}
                    >
                      Delete
                    </s-button>
                  </div>
                </div>
              </th>
            </tr>
          ) : (
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleAll}
                  style={{ margin: 0, cursor: "pointer" }}
                />
              </th>
              <th>Customer name</th>
              <th>Email</th>
              <th className={styles.statusHeader}>
                <span className={styles.statusHeaderLabel}>Status</span>
              </th>
              <th className={styles.actionHeader}>
                <span className={styles.actionHeaderLabel}>Action</span>
              </th>
            </tr>
          )}
        </thead>
        <tbody>
          {customers.length ? (
            customers.map((customer) => {
              const checked = selectedIds.includes(customer.id);

              return (
                <tr key={customer.id} className={styles.tableRow}>
                  <td>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleSelection(customer.id)}
                      style={{ margin: 0, cursor: "pointer" }}
                    />
                  </td>
                  <td>
                    <span className={styles.nameText}>{customer.name}</span>
                  </td>
                  <td>
                    <span className={styles.emailText}>{customer.email}</span>
                  </td>
                  <td className={styles.statusCell}>
                    <div className={styles.statusCellInner}>
                      <CustomerStatusSelect
                         value={customer.status}
                         disabled={isSubmitting}
                         onChange={(status) => onStatusChange(customer.id, status)}
                      />
                    </div>
                  </td>
                  <td className={styles.actionCell}>
                    <div className={styles.actionCellInner}>
                      <span className={styles.actions}>
                        <s-button
                          accessibilityLabel={`Edit ${customer.name}`}
                          icon="edit"
                          variant="tertiary"
                          onClick={() => onEdit(customer)}
                        />
                        <s-button
                          accessibilityLabel={`Delete ${customer.name}`}
                          icon="delete"
                          variant="tertiary"
                          tone="critical"
                          onClick={() => onDelete(customer)}
                        />
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={5} className={styles.emptyState}>
                No registrations match the current filter.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </s-box>
  );
}
