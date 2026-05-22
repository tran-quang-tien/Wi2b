import { type SortBy, type SortDirection } from "~/types/registration.types";

export function SearchToolbarButton({ onClick }: { onClick: () => void }) {
  return (
    <s-button
      accessibilityLabel="Search customers"
      icon="search"
      variant="secondary"
      onClick={onClick}
    />
  );
}

export function CustomerSortPopover({
  sortBy,
  sortDirection,
  onChange,
}: {
  isOpen?: boolean;
  sortBy: SortBy;
  sortDirection: SortDirection;
  onToggle?: () => void;
  onChange: (value: { sortBy: SortBy; sortDirection: SortDirection }) => void;
}) {
  return (
    <div>
      <s-button
        accessibilityLabel="Sort customers"
        icon="sort"
        variant="secondary"
        commandFor="sort-popover"
      />
      <s-popover id="sort-popover" inlineSize="180px">
        <s-box padding="base">
          <s-stack direction="block" gap="base">
            <s-choice-list
              label="Sort by"
              name="sortBy"
              onChange={(
                event: Event & { currentTarget: { values: string[] } },
              ) => {
                const val = event.currentTarget.values[0] as SortBy;
                onChange({
                  sortBy: val,
                  sortDirection,
                });
              }}
            >
              <s-choice value="NAME" selected={sortBy === "NAME"}>
                Name
              </s-choice>
              <s-choice value="CREATED" selected={sortBy === "CREATED"}>
                Created At
              </s-choice>
            </s-choice-list>

            <s-divider />

            {sortBy === "NAME" ? (
              <s-stack direction="block" gap="small">
                <s-button
                  variant={sortDirection === "ASC" ? "secondary" : "tertiary"}
                  icon="arrow-up"
                  commandFor="sort-popover"
                  command="--hide"
                  onClick={() => onChange({ sortBy, sortDirection: "ASC" })}
                >
                  A-Z
                </s-button>
                <s-button
                  variant={sortDirection === "DESC" ? "secondary" : "tertiary"}
                  icon="arrow-down"
                  commandFor="sort-popover"
                  command="--hide"
                  onClick={() => onChange({ sortBy, sortDirection: "DESC" })}
                >
                  Z-A
                </s-button>
              </s-stack>
            ) : (
              <s-stack direction="block" gap="small">
                <s-button
                  variant={sortDirection === "ASC" ? "secondary" : "tertiary"}
                  icon="arrow-up"
                  commandFor="sort-popover"
                  command="--hide"
                  onClick={() => onChange({ sortBy, sortDirection: "ASC" })}
                >
                  Oldest
                </s-button>
                <s-button
                  variant={sortDirection === "DESC" ? "secondary" : "tertiary"}
                  icon="arrow-down"
                  commandFor="sort-popover"
                  command="--hide"
                  onClick={() => onChange({ sortBy, sortDirection: "DESC" })}
                >
                  Newest
                </s-button>
              </s-stack>
            )}
          </s-stack>
        </s-box>
      </s-popover>
    </div>
  );
}
