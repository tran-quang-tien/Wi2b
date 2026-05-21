import {
  STATUS_FILTERS,
  type RegistrationRecord,
  type StatusFilter,
} from "./types";

const labels: Record<StatusFilter, string> = {
  ALL: "All",
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export function CustomerStatusTabs({
  activeFilter,
  customers,
  onChange,
}: {
  activeFilter: StatusFilter;
  customers: RegistrationRecord[];
  onChange: (value: StatusFilter) => void;
}) {
  const counts = customers.reduce<Record<StatusFilter, number>>(
    (accumulator, customer) => {
      accumulator.ALL += 1;
      accumulator[customer.status] += 1;
      return accumulator;
    },
    { ALL: 0, PENDING: 0, APPROVED: 0, REJECTED: 0 },
  );

  return (
    <div
      className="status-tabs customer-filter-tabs"
      role="tablist"
      aria-label="Registration status"
    >
      {STATUS_FILTERS.map((filter) => {
        const active = activeFilter === filter;

        return (
          <button
            key={filter}
            type="button"
            role="tab"
            aria-selected={active}
            className={`status-tab-button ${active ? "status-tab-button-active" : ""}`}
            onClick={() => onChange(filter)}
          >
            <span>{labels[filter]}</span>
            <span className="status-tab-count">{counts[filter]}</span>
          </button>
        );
      })}
    </div>
  );
}
