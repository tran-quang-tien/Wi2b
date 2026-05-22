import { CustomerStatusSelect } from "./CustomerStatusSelect";
import type {
  RegistrationRecord,
  RegistrationStatus,
} from "./types";

function PencilIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M13.75 3.75a1.768 1.768 0 1 1 2.5 2.5L8.25 14.25l-3.5.75.75-3.5 8-7.75Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m12.5 5 2.5 2.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M4.5 6h11"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M7.5 6V4.75c0-.414.336-.75.75-.75h3.5c.414 0 .75.336.75.75V6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.75 8.5v5.75c0 .414.336.75.75.75h5c.414 0 .75-.336.75-.75V8.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.75 9.5v4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M11.25 9.5v4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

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
  canBulkApprove,
  canBulkReject,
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
  canBulkApprove: boolean;
  canBulkReject: boolean;
}) {
  const allSelected =
    customers.length > 0 &&
    customers.every((customer) => selectedIds.includes(customer.id));

  return (
    <div className="customer-table-wrapper">
      <div className="customer-table-scroll">
        <div
          className="customer-table customer-table-inner"
          role="table"
          aria-label="Customer registrations"
        >
          {selectedCount > 0 ? (
            <div className="customer-bulk-bar" role="group" aria-label="Bulk actions">
              <div className="customer-bulk-summary">
                <input
                  type="checkbox"
                  aria-label="Deselect all customers"
                  checked={allSelected}
                  onChange={onToggleAll}
                />
                <span>
                  <span className="customer-table-selected-number">{selectedCount}</span>{" "}
                  <span className="customer-table-selected-word">selected</span>
                </span>
              </div>

              <div className="customer-bulk-actions">
                <button
                  type="button"
                  className="customer-table-bulk-action"
                  disabled={isSubmitting || !canBulkApprove}
                  onClick={onBulkApprove}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="customer-table-bulk-action"
                  disabled={isSubmitting || !canBulkReject}
                  onClick={onBulkReject}
                >
                  Reject
                </button>
                <button
                  type="button"
                  className="customer-table-bulk-action destructive"
                  disabled={isSubmitting}
                  onClick={onBulkDelete}
                >
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <div role="rowgroup" className="customer-table-head">
              <div role="row" className="customer-table-row customer-table-header-row">
                <div role="columnheader" className="customer-table-cell checkbox-column">
                  <input
                    type="checkbox"
                    aria-label="Select all registrations on this page"
                    checked={allSelected}
                    onChange={onToggleAll}
                  />
                </div>
                <div role="columnheader" className="customer-table-cell customer-name-column">
                  Customer name
                </div>
                <div role="columnheader" className="customer-table-cell email-column">
                  Email
                </div>
                <div role="columnheader" className="customer-table-cell status-column">
                  Status
                </div>
                <div role="columnheader" className="customer-table-cell action-column">
                  Action
                </div>
              </div>
            </div>
          )}

          <div role="rowgroup" className="customer-table-body">
            {customers.length ? (
              customers.map((customer) => {
                const checked = selectedIds.includes(customer.id);

                return (
                  <div
                    key={customer.id}
                    role="row"
                    className={`customer-table-row customer-table-data-row ${checked ? "customer-table-row-selected" : ""}`}
                  >
                    <div role="cell" className="customer-table-cell checkbox-column">
                      <input
                        type="checkbox"
                        aria-label={`Select ${customer.name}`}
                        checked={checked}
                        onChange={() => onToggleSelection(customer.id)}
                      />
                    </div>
                    <div role="cell" className="customer-table-cell customer-name-column">
                      <div className="customer-name">
                        <strong>{customer.name}</strong>
                      </div>
                    </div>
                    <div role="cell" className="customer-table-cell email-column">
                      <span className="customer-table-cell-text">{customer.email}</span>
                    </div>
                    <div role="cell" className="customer-table-cell status-column">
                      <CustomerStatusSelect
                        value={customer.status}
                        disabled={isSubmitting}
                        onChange={(status) => onStatusChange(customer.id, status)}
                      />
                    </div>
                    <div role="cell" className="customer-table-cell action-column">
                      <div className="customer-row-actions customer-action-cell">
                        <button
                          type="button"
                          className="customer-action-button customer-action-button--edit"
                          onClick={() => onEdit(customer)}
                          aria-label="Edit customer"
                          title="Edit"
                        >
                          <PencilIcon />
                        </button>
                        <button
                          type="button"
                          className="customer-action-button customer-action-button--delete"
                          onClick={() => onDelete(customer)}
                          aria-label="Delete customer"
                          title="Delete"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="customer-table-empty-row" role="row">
                <div className="empty-state" role="cell">
                  No registrations match the current filter.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
