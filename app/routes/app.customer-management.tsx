import { useEffect, useMemo, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "react-router";
import {
  useFetcher,
  useLoaderData,
  useNavigate,
  useRevalidator,
  useSearchParams,
} from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";

import { CustomerDeleteModal } from "../components2/customer-management2/CustomerDeleteModal";
import { CustomerManagementTabs } from "../components2/customer-management2/CustomerManagementTabs";
import { CustomerModal } from "../components2/customer-management2/CustomerModal";
import { CustomerPagination } from "../components2/customer-management2/CustomerPagination";
import { CustomerSearchBar } from "../components2/customer-management2/CustomerSearchBar";
import {
  CustomerSortPopover,
  SearchToolbarButton,
} from "../components2/customer-management2/CustomerSortPopover";
import { CustomerStatusTabs } from "../components2/customer-management2/CustomerStatusTabs";
import { CustomerTable } from "../components2/customer-management2/CustomerTable";
import {
  EMPTY_REGISTRATION_FORM,
  PAGE_SIZE,
  type RegistrationFormValues,
  type RegistrationRecord,
  type RegistrationStatus,
  type SortBy,
  type SortDirection,
  type StatusFilter,
} from "../components2/customer-management2/types";
import {
  bulkUpdateRegistrationStatus,
  deleteRegistrationFromApp,
  deleteRegistrationsFromApp,
  listRegistrations,
  updateRegistrationStatus,
} from "../models/customer-registration.server";
import { authenticate } from "../shopify.server";

type ActionData = {
  ok: boolean;
  requestId: string;
  toast: string;
  clearSelection?: boolean;
  closeDeleteModal?: boolean;
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  return {
    registrations: await listRegistrations(),
  };
};

const jsonResponse = (payload: ActionData) =>
  Response.json(payload);

export const action = async ({ request }: ActionFunctionArgs) => {
  await authenticate.admin(request);

  const formData = await request.formData();
  const intent = formData.get("intent");
  const requestId = `${String(intent)}-${Date.now()}`;

  if (typeof intent !== "string") {
    return jsonResponse({
      ok: false,
      requestId,
      toast: "Unknown action.",
    });
  }

  if (intent === "update-status") {
    const id = formData.get("id");
    const status = formData.get("status");

    if (typeof id !== "string" || typeof status !== "string") {
      return jsonResponse({
        ok: false,
        requestId,
        toast: "Customer status update is missing required data.",
      });
    }

    const updated = await updateRegistrationStatus(
      id,
      status as RegistrationStatus,
    );

    return jsonResponse({
      ok: Boolean(updated),
      requestId,
      toast: updated
        ? "Registration status updated."
        : "Registration could not be found.",
    });
  }

  if (intent === "bulk-approve" || intent === "bulk-reject") {
    const ids = formData.getAll("ids").filter(
      (value): value is string => typeof value === "string",
    );

    if (!ids.length) {
      return jsonResponse({
        ok: false,
        requestId,
        toast: "Select at least one registration first.",
      });
    }

    await bulkUpdateRegistrationStatus(
      ids,
      intent === "bulk-approve" ? "APPROVED" : "REJECTED",
    );

    return jsonResponse({
      ok: true,
      requestId,
      toast:
        intent === "bulk-approve"
          ? "Selected registrations approved."
          : "Selected registrations rejected.",
      clearSelection: true,
    });
  }

  if (intent === "bulk-delete-app") {
    const ids = formData.getAll("ids").filter(
      (value): value is string => typeof value === "string",
    );

    if (!ids.length) {
      return jsonResponse({
        ok: false,
        requestId,
        toast: "Select at least one registration first.",
      });
    }

    await deleteRegistrationsFromApp(ids);

    return jsonResponse({
      ok: true,
      requestId,
      toast: "Selected registrations deleted from the app.",
      clearSelection: true,
      closeDeleteModal: true,
    });
  }

  if (intent === "delete-app") {
    const id = formData.get("id");

    if (typeof id !== "string") {
      return jsonResponse({
        ok: false,
        requestId,
        toast: "A registration id is required.",
      });
    }

    const deleted = await deleteRegistrationFromApp(id);

    return jsonResponse({
      ok: deleted,
      requestId,
      toast: deleted
        ? "Registration deleted from the app."
        : "Registration could not be found.",
      closeDeleteModal: true,
    });
  }

  if (intent === "delete-both-stub") {
    // TODO: When DB and Shopify sync are added, decide whether this action deletes
    // the Shopify Customer/Company records or only disconnects the app mapping.
    return jsonResponse({
      ok: false,
      requestId,
      toast: "Delete from both is not implemented yet.",
      closeDeleteModal: true,
    });
  }

  return jsonResponse({
    ok: false,
    requestId,
    toast: "Unknown action.",
  });
};

function sortCustomers(
  customers: RegistrationRecord[],
  sortBy: SortBy,
  sortDirection: SortDirection,
) {
  const sorted = [...customers].sort((left, right) => {
    if (sortBy === "NAME") {
      return left.name.localeCompare(right.name);
    }

    return (
      new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
    );
  });

  return sortDirection === "ASC" ? sorted : sorted.reverse();
}

function toFormValues(customer: RegistrationRecord | null): RegistrationFormValues {
  if (!customer) {
    return EMPTY_REGISTRATION_FORM;
  }

  return {
    name: customer.name || "",
    email: customer.email || "",
    address: customer.address || "",
    country: customer.country || "",
    taxId: customer.taxId || "",
    businessType: customer.businessType || "",
    firstName: customer.firstName || "",
    lastName: customer.lastName || "",
    phoneNumber: customer.phoneNumber || "",
    message: customer.message || "",
  };
}

export default function CustomerManagementPage() {
  const { registrations } = useLoaderData<typeof loader>();
  const mutationFetcher = useFetcher<ActionData>();
  const revalidator = useRevalidator();
  const shopify = useAppBridge();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [customers, setCustomers] = useState<RegistrationRecord[]>(registrations);
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<RegistrationRecord | null>(
    null,
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>("CREATED");
  const [sortDirection, setSortDirection] = useState<SortDirection>("DESC");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<RegistrationRecord | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const handledRequestId = useRef<string | null>(null);
  const handledToastParam = useRef<string | null>(null);

  useEffect(() => {
    setSelectedIds((current) =>
      current.filter((id) =>
        customers.some((registration) => registration.id === id),
      ),
    );
  }, [customers]);

  useEffect(() => {
    if (!selectedCustomer) {
      return;
    }

    const nextSelectedCustomer =
      customers.find((customer) => customer.id === selectedCustomer.id) ?? null;
    setSelectedCustomer(nextSelectedCustomer);
  }, [customers, selectedCustomer]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, searchQuery, sortBy, sortDirection]);

  useEffect(() => {
    const toastType = searchParams.get("toast");

    if (!toastType || handledToastParam.current === toastType) {
      return;
    }

    handledToastParam.current = toastType;
    const message =
      toastType === "created"
        ? "Registration created."
        : toastType === "updated"
          ? "Registration updated."
          : "";

    if (message) {
      shopify.toast.show(message);
    }

    navigate("/app/customer-management", { replace: true });
  }, [navigate, searchParams, shopify]);

  useEffect(() => {
    const data = mutationFetcher.data;

    if (!data || handledRequestId.current === data.requestId) {
      return;
    }

    if (mutationFetcher.state !== "idle") {
      return;
    }

    handledRequestId.current = data.requestId;

    if (data.toast) {
      shopify.toast.show(data.toast);
    }

    if (data.ok) {
      revalidator.revalidate();
    }

    if (data.clearSelection) {
      setSelectedIds([]);
    }

    if (data.closeDeleteModal) {
      setDeleteTarget(null);
    }
  }, [mutationFetcher.data, mutationFetcher.state, revalidator, shopify]);

  const filteredCustomers = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesStatus =
        statusFilter === "ALL" || customer.status === statusFilter;

      const matchesSearch =
        !normalizedQuery ||
        customer.name.toLowerCase().includes(normalizedQuery) ||
        customer.email.toLowerCase().includes(normalizedQuery);

      return matchesStatus && matchesSearch;
    });
  }, [customers, searchQuery, statusFilter]);

  const sortedCustomers = useMemo(
    () => sortCustomers(filteredCustomers, sortBy, sortDirection),
    [filteredCustomers, sortBy, sortDirection],
  );

  const pageCount = Math.max(1, Math.ceil(sortedCustomers.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);

  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return sortedCustomers.slice(start, start + PAGE_SIZE);
  }, [currentPage, sortedCustomers]);

  const isMutating = mutationFetcher.state !== "idle";

  const handleToggleSelection = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((currentId) => currentId !== id)
        : [...current, id],
    );
  };

  const handleToggleAllOnPage = () => {
    const visibleIds = paginatedCustomers.map((customer) => customer.id);
    const everyVisibleSelected = visibleIds.every((id) => selectedIds.includes(id));

    setSelectedIds((current) => {
      if (everyVisibleSelected) {
        return current.filter((id) => !visibleIds.includes(id));
      }

      return [...new Set([...current, ...visibleIds])];
    });
  };

  const selectedCount = selectedIds.length;
  const deleteSelectedCount =
    deleteTarget?.id === "bulk-selection" ? selectedCount : 0;

  const handleAdd = () => {
    setSelectedCustomer(null);
    setModalMode("add");
  };

  const handleEdit = (customer: RegistrationRecord) => {
    setSelectedCustomer(customer);
    setModalMode("edit");
  };

  const handleCloseModal = () => {
    setModalMode(null);
    setSelectedCustomer(null);
  };

  const handleSubmitAdd = (values: RegistrationFormValues) => {
    const nextCustomer: RegistrationRecord = {
      id: `reg-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: "PENDING",
      ...values,
    };

    setCustomers((current) => [nextCustomer, ...current]);
    handleCloseModal();
    shopify.toast.show("Registration created.");
  };

  const handleSubmitEdit = (values: RegistrationFormValues) => {
    if (!selectedCustomer) {
      return;
    }

    setCustomers((current) =>
      current.map((customer) =>
        customer.id === selectedCustomer.id
          ? { ...customer, ...values }
          : customer,
      ),
    );
    handleCloseModal();
    shopify.toast.show("Registration updated.");
  };

  const handleStatusChange = (id: string, status: RegistrationStatus) => {
    setCustomers((current) =>
      current.map((customer) =>
        customer.id === id ? { ...customer, status } : customer,
      ),
    );
    shopify.toast.show("Registration status updated.");
  };

  const handleBulkStatusUpdate = (status: RegistrationStatus, message: string) => {
    if (!selectedIds.length) {
      return;
    }

    const selected = new Set(selectedIds);

    setCustomers((current) =>
      current.map((customer) =>
        selected.has(customer.id) ? { ...customer, status } : customer,
      ),
    );
    setSelectedIds([]);
    shopify.toast.show(message);
  };

  const handleDeleteFromApp = () => {
    if (!deleteTarget) {
      return;
    }

    if (deleteTarget.id === "bulk-selection") {
      const selected = new Set(selectedIds);
      setCustomers((current) =>
        current.filter((customer) => !selected.has(customer.id)),
      );
      setSelectedIds([]);
      setDeleteTarget(null);
      shopify.toast.show("Selected registrations deleted from the app.");
      return;
    }

    setCustomers((current) =>
      current.filter((customer) => customer.id !== deleteTarget.id),
    );
    setDeleteTarget(null);
    shopify.toast.show("Registration deleted from the app.");
  };

  return (
    <s-page>
      <div className="customer-management-page">
        <h1 className="customer-management-title">Customer management</h1>

        <div className="customer-management-topbar">
          <CustomerManagementTabs />
          <div className="customer-add-button">
            <s-button variant="primary" onClick={handleAdd}>
              Add customer
            </s-button>
          </div>
        </div>

        <div className="customer-management-card">
          <div
            className={`customer-management-filterbar ${isSearchOpen ? "customer-management-filterbar--searching" : ""}`}
          >
            {isSearchOpen ? (
              <div className="customer-search-row">
                <CustomerSearchBar
                  value={searchQuery}
                  onChange={setSearchQuery}
                  onCancel={() => {
                    setIsSearchOpen(false);
                    setSearchQuery("");
                  }}
                />
                <CustomerSortPopover
                  isOpen={isSortOpen}
                  sortBy={sortBy}
                  sortDirection={sortDirection}
                  onToggle={() => setIsSortOpen((current) => !current)}
                  onChange={({ sortBy: nextSortBy, sortDirection: nextSortDirection }) => {
                    setSortBy(nextSortBy);
                    setSortDirection(nextSortDirection);
                    setIsSortOpen(false);
                  }}
                />
              </div>
            ) : (
              <div className="customer-management-filterbar-row">
                <div className="customer-filter-tabs">
                  <CustomerStatusTabs
                    activeFilter={statusFilter}
                    customers={customers}
                    onChange={(filter) => setStatusFilter(filter)}
                  />
                </div>
                <div className="customer-filter-actions">
                  <SearchToolbarButton onClick={() => setIsSearchOpen(true)} />
                  <CustomerSortPopover
                    isOpen={isSortOpen}
                    sortBy={sortBy}
                    sortDirection={sortDirection}
                    onToggle={() => setIsSortOpen((current) => !current)}
                    onChange={({ sortBy: nextSortBy, sortDirection: nextSortDirection }) => {
                      setSortBy(nextSortBy);
                      setSortDirection(nextSortDirection);
                      setIsSortOpen(false);
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="customer-management-table-section">
            <CustomerTable
              customers={paginatedCustomers}
              selectedIds={selectedIds}
              selectedCount={selectedCount}
              isSubmitting={isMutating}
              onToggleSelection={handleToggleSelection}
              onToggleAll={handleToggleAllOnPage}
              onStatusChange={handleStatusChange}
              onEdit={handleEdit}
              onDelete={(customer) => setDeleteTarget(customer)}
              onBulkApprove={() =>
                handleBulkStatusUpdate(
                  "APPROVED",
                  "Selected registrations approved.",
                )
              }
              onBulkReject={() =>
                handleBulkStatusUpdate(
                  "REJECTED",
                  "Selected registrations rejected.",
                )
              }
              onBulkDelete={() =>
                setDeleteTarget({
                  id: "bulk-selection",
                  name: "Selected registrations",
                  email: "",
                  address: "",
                  country: "",
                  taxId: "",
                  businessType: "",
                  firstName: "",
                  lastName: "",
                  phoneNumber: "",
                  message: "",
                  createdAt: new Date().toISOString(),
                  status: "PENDING",
                })
              }
            />
          </div>

          <div className="customer-management-pagination">
            <CustomerPagination
              page={currentPage}
              pageCount={pageCount}
              onPrevious={() => setPage((current) => Math.max(1, current - 1))}
              onNext={() =>
                setPage((current) => Math.min(pageCount, current + 1))
              }
            />
          </div>
        </div>
      </div>

      <CustomerDeleteModal
        customer={deleteTarget}
        selectedCount={deleteSelectedCount}
        isSubmitting={isMutating}
        onClose={() => setDeleteTarget(null)}
        onDeleteFromApp={() => {
          handleDeleteFromApp();
        }}
        onDeleteFromBoth={() => {
          if (!deleteTarget) {
            return;
          }

          setDeleteTarget(null);
          shopify.toast.show("Delete from both is not implemented yet.");
        }}
      />
      {modalMode ? (
        <CustomerModal
          mode={modalMode}
          initialValues={toFormValues(selectedCustomer)}
          isSubmitting={false}
          onClose={handleCloseModal}
          onSave={modalMode === "add" ? handleSubmitAdd : handleSubmitEdit}
        />
      ) : null}
    </s-page>
  );
}
