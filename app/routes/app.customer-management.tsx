import { useEffect, useRef } from "react";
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
  type RegistrationFormValues,
  type RegistrationRecord,
  type RegistrationStatus,
} from "../components2/customer-management2/types";
import { useCustomerManagementState } from "../components2/customer-management2/useCustomerManagementState";
import {
  bulkUpdateRegistrationStatus,
  deleteRegistrationFromApp,
  deleteRegistrationsFromApp,
  listRegistrations,
  updateRegistrationStatus,
} from "../models2/customer-registration.server";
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
  const handledRequestId = useRef<string | null>(null);
  const handledToastParam = useRef<string | null>(null);
  const {
    customers,
    currentPage,
    deleteSelectedCount,
    deleteTarget,
    handleBulkStatusUpdate,
    handleDeleteFromApp,
    handleSortChange,
    handleStatusChange,
    handleSubmitAdd,
    handleSubmitEdit,
    handleToggleAllOnPage,
    handleToggleSelection,
    isSearchOpen,
    isSortOpen,
    modalMode,
    openAddModal,
    openBulkDeleteModal,
    openDeleteModal,
    openEditModal,
    pageCount,
    paginatedCustomers,
    searchQuery,
    selectedCount,
    selectedCustomer,
    selectedIds,
    setIsSearchOpen,
    setIsSortOpen,
    setPage,
    setSearchQuery,
    setStatusFilter,
    sortBy,
    sortDirection,
    statusFilter,
    closeDeleteModal,
    closeModal,
    closeSearch,
    clearSelection,
  } = useCustomerManagementState(registrations);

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
      clearSelection();
    }

    if (data.closeDeleteModal) {
      closeDeleteModal();
    }
  }, [
    clearSelection,
    closeDeleteModal,
    mutationFetcher.data,
    mutationFetcher.state,
    revalidator,
    shopify,
  ]);

  const isMutating = mutationFetcher.state !== "idle";

  return (
    <s-page>
      <div className="customer-management-page">
        <h1 className="customer-management-title">Customer management</h1>

        <div className="customer-management-topbar">
          <CustomerManagementTabs />
          <div className="customer-add-button">
            <s-button variant="primary" onClick={openAddModal}>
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
                  onCancel={closeSearch}
                />
                <CustomerSortPopover
                  isOpen={isSortOpen}
                  sortBy={sortBy}
                  sortDirection={sortDirection}
                  onToggle={() => setIsSortOpen((current) => !current)}
                  onChange={handleSortChange}
                />
              </div>
            ) : (
              <div className="customer-management-filterbar-row">
                <div className="customer-filter-tabs">
                  <CustomerStatusTabs
                    activeFilter={statusFilter}
                    customers={customers}
                    onChange={setStatusFilter}
                  />
                </div>
                <div className="customer-filter-actions">
                  <SearchToolbarButton onClick={() => setIsSearchOpen(true)} />
                  <CustomerSortPopover
                    isOpen={isSortOpen}
                    sortBy={sortBy}
                    sortDirection={sortDirection}
                    onToggle={() => setIsSortOpen((current) => !current)}
                    onChange={handleSortChange}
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
              onStatusChange={(id, status) => {
                handleStatusChange(id, status);
                shopify.toast.show("Registration status updated.");
              }}
              onEdit={openEditModal}
              onDelete={openDeleteModal}
              onBulkApprove={() => {
                handleBulkStatusUpdate("APPROVED");
                shopify.toast.show("Selected registrations approved.");
              }}
              onBulkReject={() => {
                handleBulkStatusUpdate("REJECTED");
                shopify.toast.show("Selected registrations rejected.");
              }}
              onBulkDelete={openBulkDeleteModal}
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
        onClose={closeDeleteModal}
        onDeleteFromApp={() => {
          const deleteMessage =
            deleteTarget?.id === "bulk-selection"
              ? "Selected registrations deleted from the app."
              : "Registration deleted from the app.";

          handleDeleteFromApp();
          shopify.toast.show(deleteMessage);
        }}
        onDeleteFromBoth={() => {
          if (!deleteTarget) {
            return;
          }

          closeDeleteModal();
          shopify.toast.show("Delete from both is not implemented yet.");
        }}
      />
      {modalMode ? (
        <CustomerModal
          mode={modalMode}
          initialValues={toFormValues(selectedCustomer)}
          isSubmitting={false}
          onClose={closeModal}
          onSave={(values) => {
            if (modalMode === "add") {
              handleSubmitAdd(values);
              shopify.toast.show("Registration created.");
              return;
            }

            handleSubmitEdit(values);
            shopify.toast.show("Registration updated.");
          }}
        />
      ) : null}
    </s-page>
  );
}
