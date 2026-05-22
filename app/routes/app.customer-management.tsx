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
  canTransitionRegistrationStatus,
  EMPTY_REGISTRATION_FORM,
  type RegistrationFormErrors,
  type RegistrationFormValues,
  type RegistrationRecord,
  type RegistrationStatus,
} from "../components2/customer-management2/types";
import { useCustomerManagementState } from "../components2/customer-management2/useCustomerManagementState";
import {
  bulkUpdateRegistrationStatus,
  createRegistration,
  deleteRegistrationFromApp,
  deleteRegistrationsFromApp,
  InvalidCustomerFieldError,
  InvalidRegistrationStatusTransitionError,
  listRegistrations,
  DuplicateCustomerError,
  updateRegistration,
  updateRegistrationStatus,
} from "../models2/customer-registration.server";
import { authenticate } from "../shopify.server";

type ActionData = {
  ok: boolean;
  intent: string;
  message: string;
  requestId: string;
  toast: string;
  clearSelection?: boolean;
  closeDeleteModal?: boolean;
};

type FormActionData = {
  ok: boolean;
  intent: "create-registration" | "update-registration";
  message: string;
  requestId: string;
  toast: string;
  errors?: RegistrationFormErrors;
  values: RegistrationFormValues;
};

type CreateActionData = FormActionData & {
  customer?: RegistrationRecord;
};

type EditActionData = FormActionData & {
  customer?: RegistrationRecord;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseFormValues(formData: FormData): RegistrationFormValues {
  return {
    companyName: String(formData.get("companyName") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    address: String(formData.get("address") ?? "").trim(),
    country: String(formData.get("country") ?? "").trim(),
    taxId: String(formData.get("taxId") ?? "").trim(),
    businessType: String(formData.get("businessType") ?? "").trim(),
    firstName: String(formData.get("firstName") ?? "").trim(),
    lastName: String(formData.get("lastName") ?? "").trim(),
    phoneNumber: String(formData.get("phoneNumber") ?? "").trim(),
    message: String(formData.get("message") ?? "").trim(),
  };
}

function validate(values: RegistrationFormValues) {
  const errors: RegistrationFormErrors = {};

  if (!values.email) {
    errors.email = "Email is required.";
  } else if (!emailPattern.test(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.firstName) {
    errors.firstName = "First name is required.";
  }

  if (!values.lastName) {
    errors.lastName = "Last name is required.";
  }

  return errors;
}

function parseApprovalMode(formData: FormData) {
  const approvalMode = formData.get("approvalMode");

  if (approvalMode === "AUTO" || approvalMode === "MANUAL") {
    return approvalMode;
  }

  return undefined;
}

function parseFormId(formData: FormData) {
  const formId = formData.get("formId");
  return typeof formId === "string" && formId ? formId : undefined;
}

function buildBulkIntentFormData(
  intent: "bulk-approve" | "bulk-reject" | "bulk-delete-app",
  ids: string[],
) {
  const formData = new FormData();
  formData.set("intent", intent);

  for (const id of ids) {
    formData.append("ids", id);
  }

  return formData;
}

function buildDeleteIntentFormData(id: string) {
  const formData = new FormData();
  formData.set("intent", "delete-app");
  formData.set("id", id);
  return formData;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  return {
    registrations: await listRegistrations(session.shop),
  };
};

const jsonResponse = (payload: ActionData) =>
  Response.json(payload);

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  const formData = await request.formData();
  const intent = formData.get("intent");
  const requestId = `${String(intent)}-${Date.now()}`;

  if (typeof intent !== "string") {
    return jsonResponse({
      ok: false,
      intent: "unknown",
      message: "Unknown action.",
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
        intent,
        message: "Customer status update is missing required data.",
        requestId,
        toast: "Customer status update is missing required data.",
      });
    }

    try {
      const updated = await updateRegistrationStatus({
        id,
        shop: session.shop,
        status: status as RegistrationStatus,
      });

      return jsonResponse({
        ok: Boolean(updated),
        intent,
        message: updated
          ? "Registration status updated."
          : "Registration could not be found.",
        requestId,
        toast: updated
          ? "Registration status updated."
          : "Registration could not be found.",
      });
    } catch (error) {
      if (error instanceof InvalidRegistrationStatusTransitionError) {
        const transitionError = error as InvalidRegistrationStatusTransitionError;

        return jsonResponse({
          ok: false,
          intent,
          message: transitionError.message,
          requestId,
          toast: transitionError.message,
        });
      }

      throw error;
    }
  }

  if (intent === "create-registration") {
    const values = parseFormValues(formData);
    const errors = validate(values);

    if (Object.keys(errors).length > 0) {
      return Response.json(
        {
          ok: false,
          intent,
          message: "Please fix the highlighted fields.",
          requestId,
          toast: "Please fix the highlighted fields.",
          errors,
          values,
        } satisfies CreateActionData,
        { status: 400 },
      );
    }

    try {
      const created = await createRegistration({
        shop: session.shop,
        values,
        approvalMode: parseApprovalMode(formData),
        formId: parseFormId(formData),
      });

      return Response.json({
        ok: true,
        intent,
        message: "Registration created.",
        requestId,
        toast: "Registration created.",
        values,
        customer: created,
      } satisfies CreateActionData);
    } catch (error) {
      if (error instanceof DuplicateCustomerError) {
        const duplicateError = error as DuplicateCustomerError;

        return Response.json(
          {
            ok: false,
            intent,
            message: duplicateError.message,
            requestId,
            toast: duplicateError.message,
            errors: {
              [duplicateError.field]: duplicateError.message,
            },
            values,
          } satisfies CreateActionData,
          { status: 400 },
        );
      }

      if (error instanceof InvalidCustomerFieldError) {
        const fieldError = error as InvalidCustomerFieldError;

        return Response.json(
          {
            ok: false,
            intent,
            message: fieldError.message,
            requestId,
            toast: fieldError.message,
            errors: {
              [fieldError.field]: fieldError.message,
            },
            values,
          } satisfies CreateActionData,
          { status: 400 },
        );
      }

      if (error instanceof InvalidRegistrationStatusTransitionError) {
        const transitionError = error as InvalidRegistrationStatusTransitionError;

        return jsonResponse({
          ok: false,
          intent,
          message: transitionError.message,
          requestId,
          toast: transitionError.message,
        });
      }

      throw error;
    }
  }

  if (intent === "update-registration") {
    const id = formData.get("id");

    if (typeof id !== "string") {
      return jsonResponse({
        ok: false,
        intent,
        message: "A registration id is required.",
        requestId,
        toast: "A registration id is required.",
      });
    }

    const values = parseFormValues(formData);
    const errors = validate(values);

    if (Object.keys(errors).length > 0) {
      return Response.json(
        {
          ok: false,
          intent,
          message: "Please fix the highlighted fields.",
          requestId,
          toast: "Please fix the highlighted fields.",
          errors,
          values,
        } satisfies EditActionData,
        { status: 400 },
      );
    }

    try {
      const updated = await updateRegistration(id, {
        shop: session.shop,
        values,
      });

      return Response.json(
        {
          ok: Boolean(updated),
          intent,
          message: updated
            ? "Registration updated."
            : "Registration could not be found.",
          requestId,
          toast: updated
            ? "Registration updated."
            : "Registration could not be found.",
          customer: updated ?? undefined,
          values,
        } satisfies EditActionData,
      );
    } catch (error) {
      if (error instanceof DuplicateCustomerError) {
        const duplicateError = error as DuplicateCustomerError;

        return Response.json(
          {
            ok: false,
            intent,
            message: duplicateError.message,
            requestId,
            toast: duplicateError.message,
            errors: {
              [duplicateError.field]: duplicateError.message,
            },
            values,
          } satisfies EditActionData,
          { status: 400 },
        );
      }

      if (error instanceof InvalidCustomerFieldError) {
        const fieldError = error as InvalidCustomerFieldError;

        return Response.json(
          {
            ok: false,
            intent,
            message: fieldError.message,
            requestId,
            toast: fieldError.message,
            errors: {
              [fieldError.field]: fieldError.message,
            },
            values,
          } satisfies EditActionData,
          { status: 400 },
        );
      }

      throw error;
    }
  }

  if (intent === "bulk-approve" || intent === "bulk-reject") {
    const ids = formData.getAll("ids").filter(
      (value): value is string => typeof value === "string",
    );

    if (!ids.length) {
      return jsonResponse({
        ok: false,
        intent,
        message: "Select at least one registration first.",
        requestId,
        toast: "Select at least one registration first.",
      });
    }

    try {
      const count = await bulkUpdateRegistrationStatus({
        ids,
        shop: session.shop,
        status: intent === "bulk-approve" ? "APPROVED" : "REJECTED",
      });

      return jsonResponse({
        ok: count > 0,
        intent,
        message:
          count > 0
            ? intent === "bulk-approve"
              ? "Selected registrations approved."
              : "Selected registrations rejected."
            : "Selected registrations could not be found.",
        requestId,
        toast:
          count > 0
            ? intent === "bulk-approve"
              ? "Selected registrations approved."
              : "Selected registrations rejected."
            : "Selected registrations could not be found.",
        clearSelection: count > 0,
      });
    } catch (error) {
      if (error instanceof InvalidRegistrationStatusTransitionError) {
        const transitionError = error as InvalidRegistrationStatusTransitionError;

        return jsonResponse({
          ok: false,
          intent,
          message: transitionError.message,
          requestId,
          toast: transitionError.message,
        });
      }

      throw error;
    }
  }

  if (intent === "bulk-delete-app") {
    const ids = formData.getAll("ids").filter(
      (value): value is string => typeof value === "string",
    );

    if (!ids.length) {
      return jsonResponse({
        ok: false,
        intent,
        message: "Select at least one registration first.",
        requestId,
        toast: "Select at least one registration first.",
      });
    }

    const deletedCount = await deleteRegistrationsFromApp({
      ids,
      shop: session.shop,
    });

    return jsonResponse({
      ok: deletedCount > 0,
      intent,
      message:
        deletedCount > 0
          ? "Selected registrations deleted from the app."
          : "Selected registrations could not be found.",
      requestId,
      toast:
        deletedCount > 0
          ? "Selected registrations deleted from the app."
          : "Selected registrations could not be found.",
      clearSelection: deletedCount > 0,
      closeDeleteModal: deletedCount > 0,
    });
  }

  if (intent === "delete-app") {
    const id = formData.get("id");

    if (typeof id !== "string") {
      return jsonResponse({
        ok: false,
        intent,
        message: "A registration id is required.",
        requestId,
        toast: "A registration id is required.",
      });
    }

    const deleted = await deleteRegistrationFromApp(id, session.shop);

    return jsonResponse({
      ok: deleted,
      intent,
      message: deleted
        ? "Registration deleted from the app."
        : "Registration could not be found.",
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
      intent,
      message: "Delete from both is not implemented yet.",
      requestId,
      toast: "Delete from both is not implemented yet.",
      closeDeleteModal: true,
    });
  }

  return jsonResponse({
    ok: false,
    intent,
    message: "Unknown action.",
    requestId,
    toast: "Unknown action.",
  });
};

function toFormValues(customer: RegistrationRecord | null): RegistrationFormValues {
  if (!customer) {
    return EMPTY_REGISTRATION_FORM;
  }

  return {
    companyName: customer.companyName || customer.company || "",
    email: customer.email || "",
    address: customer.address || "",
    country: customer.country || "",
    taxId: customer.taxId || "",
    businessType: customer.businessType || "",
    firstName: customer.firstName || "",
    lastName: customer.lastName || "",
    phoneNumber: customer.phoneNumber || customer.phone || "",
    message: customer.message || "",
  };
}

export default function CustomerManagementPage() {
  const { registrations } = useLoaderData<typeof loader>();
  const mutationFetcher = useFetcher<ActionData>();
  const createFetcher = useFetcher<CreateActionData>();
  const editFetcher = useFetcher<EditActionData>();
  const revalidator = useRevalidator();
  const shopify = useAppBridge();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const handledRequestId = useRef<string | null>(null);
  const handledCreateRequestId = useRef<string | null>(null);
  const handledEditRequestId = useRef<string | null>(null);
  const handledToastParam = useRef<string | null>(null);
  const {
    canBulkApprove,
    canBulkReject,
    customers,
    currentPage,
    deleteSelectedCount,
    deleteTarget,
    handleSortChange,
    handleStatusChange,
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
    replaceCustomer,
  } = useCustomerManagementState(registrations);

  useEffect(() => {
    const data = createFetcher.data;

    if (!data?.requestId || handledCreateRequestId.current === data.requestId) {
      return;
    }

    if (createFetcher.state !== "idle") {
      return;
    }

    handledCreateRequestId.current = data.requestId;

    if (data.toast) {
      shopify.toast.show(data.toast);
    }

    if (!data.ok) {
      return;
    }

    closeModal();
    revalidator.revalidate();
  }, [closeModal, createFetcher.data, createFetcher.state, revalidator, shopify]);

  useEffect(() => {
    const data = editFetcher.data;

    if (!data?.requestId || handledEditRequestId.current === data.requestId) {
      return;
    }

    if (editFetcher.state !== "idle") {
      return;
    }

    handledEditRequestId.current = data.requestId;

    if (data.toast) {
      shopify.toast.show(data.toast);
    }

    if (!data.ok) {
      return;
    }

    if (data.customer) {
      replaceCustomer(data.customer);
    }

    closeModal();
    revalidator.revalidate();
  }, [
    closeModal,
    editFetcher.data,
    editFetcher.state,
    replaceCustomer,
    revalidator,
    shopify,
  ]);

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

    if (toastType === "created") {
      closeModal();
    }

    navigate("/app/customer-management", { replace: true });
  }, [closeModal, navigate, searchParams, shopify]);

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

    revalidator.revalidate();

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
                const currentCustomer = customers.find((customer) => customer.id === id);

                if (
                  !currentCustomer ||
                  !canTransitionRegistrationStatus(currentCustomer.status, status)
                ) {
                  return;
                }

                handleStatusChange(id, status);
                mutationFetcher.submit(
                  {
                    intent: "update-status",
                    id,
                    status,
                  },
                  { method: "post" },
                );
              }}
              onEdit={openEditModal}
              onDelete={openDeleteModal}
              onBulkApprove={() => {
                mutationFetcher.submit(
                  buildBulkIntentFormData("bulk-approve", selectedIds),
                  { method: "post" },
                );
              }}
              onBulkReject={() => {
                mutationFetcher.submit(
                  buildBulkIntentFormData("bulk-reject", selectedIds),
                  { method: "post" },
                );
              }}
              onBulkDelete={openBulkDeleteModal}
              canBulkApprove={canBulkApprove}
              canBulkReject={canBulkReject}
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
          if (!deleteTarget) {
            return;
          }

          if (deleteTarget.id === "bulk-selection") {
            mutationFetcher.submit(
              buildBulkIntentFormData("bulk-delete-app", selectedIds),
              { method: "post" },
            );
            return;
          }

          mutationFetcher.submit(
            buildDeleteIntentFormData(deleteTarget.id),
            { method: "post" },
          );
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
          values={
            modalMode === "add" && createFetcher.data?.ok === false
              ? createFetcher.data.values
              : modalMode === "edit" && editFetcher.data?.ok === false
                ? editFetcher.data.values
              : undefined
          }
          errors={
            modalMode === "add" && createFetcher.data?.ok === false
              ? createFetcher.data.errors
              : modalMode === "edit" && editFetcher.data?.ok === false
                ? editFetcher.data.errors
              : undefined
          }
          initialValues={toFormValues(selectedCustomer)}
          isSubmitting={
            modalMode === "add"
              ? createFetcher.state !== "idle"
              : editFetcher.state !== "idle"
          }
          onClose={closeModal}
          onSave={undefined}
          formAction={
            modalMode === "add"
              ? "/app/customer-management"
              : selectedCustomer
                ? "/app/customer-management"
                : undefined
          }
          formComponent={
            modalMode === "add"
              ? createFetcher.Form
              : modalMode === "edit"
                ? editFetcher.Form
                : undefined
          }
          hiddenFields={
            modalMode === "add"
              ? [{ name: "intent", value: "create-registration" }]
              : modalMode === "edit" && selectedCustomer
                ? [
                  { name: "intent", value: "update-registration" },
                  { name: "id", value: selectedCustomer.id },
                  ]
              : undefined
          }
        />
      ) : null}
    </s-page>
  );
}
