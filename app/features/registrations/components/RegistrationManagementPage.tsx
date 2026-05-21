import { useEffect, useRef } from "react";
import {
  useFetcher,
  useNavigate,
  useRevalidator,
  useSearchParams,
} from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";

import { CustomerDeleteModal } from "./CustomerDeleteModal";
import { CustomerModal } from "./CustomerModal";
import { Pagination } from "../../../components/Pagination/Pagination";
import { SearchBar } from "../../../components/SearchBar/SearchBar";
import {
  CustomerSortPopover,
  SearchToolbarButton,
} from "./CustomerSortPopover";
import { CustomerStatusTabs } from "./CustomerStatusTabs";
import { CustomerTable } from "./CustomerTable";
import {
  EMPTY_REGISTRATION_FORM,
  type RegistrationFormValues,
  type RegistrationRecord,
  type RegistrationStatus,
} from "../types";
import { useCustomerManagementState } from "../hooks/useCustomerManagementState";
import styles from "./registration-management.module.css";

type ActionData = {
  ok: boolean;
  requestId: string;
  toast: string;
  clearSelection?: boolean;
  closeDeleteModal?: boolean;
};

type RegistrationManagementPageProps = {
  registrations: RegistrationRecord[];
  addTrigger: number;
};

function toFormValues(
  customer: RegistrationRecord | null,
): RegistrationFormValues {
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

export function RegistrationManagementPage({
  registrations,
  addTrigger,
}: RegistrationManagementPageProps) {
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
  } = useCustomerManagementState(registrations, mutationFetcher.submit);

  useEffect(() => {
    if (addTrigger > 0) {
      openAddModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addTrigger]);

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

    navigate("/app/customer-management/registration-management", {
      replace: true,
    });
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

    // Only reload the list from the server when a record was added or edited.
    // Status changes, approvals, rejections, and deletes are already reflected
    // optimistically in local state via useCustomerManagementState.
    const needsListRefresh =
      data.ok &&
      (data.requestId.startsWith("create-") ||
        data.requestId.startsWith("edit-"));

    if (needsListRefresh) {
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
    <>
      <div className={styles.tableCard}>
        <div className={styles.filterBar}>
            {isSearchOpen ? (
              <div className={styles.searchBarContainer}>
                <SearchBar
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
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  width: "100%",
                }}
              >
                <div className={styles.tabsGroup}>
                  <CustomerStatusTabs
                    activeFilter={statusFilter}
                    customers={customers}
                    onChange={setStatusFilter}
                  />
                </div>
                <div className={styles.filterActions}>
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

          <CustomerTable
            customers={paginatedCustomers}
            selectedIds={selectedIds}
            selectedCount={selectedCount}
            isSubmitting={isMutating}
            onToggleSelection={handleToggleSelection}
            onToggleAll={handleToggleAllOnPage}
            onStatusChange={(id, status: RegistrationStatus) => {
              handleStatusChange(id, status);
            }}
            onEdit={openEditModal}
            onDelete={openDeleteModal}
            onBulkApprove={() => {
              handleBulkStatusUpdate("APPROVED");
            }}
            onBulkReject={() => {
              handleBulkStatusUpdate("REJECTED");
            }}
            onBulkDelete={openBulkDeleteModal}
          />

          <Pagination
            page={currentPage}
            pageCount={pageCount}
            onPrevious={() => setPage((current) => Math.max(1, current - 1))}
            onNext={() =>
              setPage((current) => Math.min(pageCount, current + 1))
            }
          />
      </div>

      <CustomerDeleteModal
        customer={deleteTarget}
        selectedCount={deleteSelectedCount}
        isSubmitting={isMutating}
        onClose={closeDeleteModal}
        onDeleteFromApp={handleDeleteFromApp}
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
          isSubmitting={isMutating}
          onClose={closeModal}
          onSave={(values) => {
            if (modalMode === "add") {
              handleSubmitAdd(values);
              return;
            }

            handleSubmitEdit(values);
          }}
        />
      ) : null}
    </>
  );
}
