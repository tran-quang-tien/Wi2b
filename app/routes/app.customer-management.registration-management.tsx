import { useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  ShouldRevalidateFunction,
} from "react-router";
import { useLoaderData } from "react-router";

import { authenticate } from "~/shopify.server";
import {
  bulkUpdateRegistrationStatus,
  createRegistration,
  deleteRegistrationFromApp,
  deleteRegistrationsFromApp,
  listRegistrations,
  updateRegistration,
  updateRegistrationStatus,
} from "~/services/registration.service.server";
import { CustomerManagementSectionShell } from "~/layouts/CustomerManagementSectionShell";
import { RegistrationManagementPage } from "~/features/registrations/RegistrationManagementPage";
import {
  CreateRegistrationSchema,
  UpdateRegistrationSchema,
  UpdateStatusSchema,
  BulkStatusSchema,
  BulkDeleteSchema,
} from "~/types/registration.schema";

type ActionData = {
  ok: boolean;
  requestId: string;
  toast: string;
  clearSelection?: boolean;
  closeDeleteModal?: boolean;
  errors?: Record<string, string[]>;
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  return {
    registrations: await listRegistrations(session.shop),
  };
};

const jsonResponse = (payload: ActionData, status = 200) =>
  Response.json(payload, { status });

export const shouldRevalidate: ShouldRevalidateFunction = ({
  currentUrl,
  nextUrl,
  formAction,
  defaultShouldRevalidate,
}) => {
  const inCustomerManagement = (url: URL) =>
    url.pathname.includes("/customer-management");

  if (
    !formAction &&
    inCustomerManagement(currentUrl) &&
    inCustomerManagement(nextUrl)
  ) {
    return false;
  }

  return defaultShouldRevalidate;
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shopId = session.shop;

  const formData = await request.formData();
  const intent = formData.get("intent");
  const requestId = `${String(intent)}-${Date.now()}`;

  if (typeof intent !== "string") {
    return jsonResponse({
      ok: false,
      requestId,
      toast: "Unknown action.",
    }, 400);
  }

  if (intent === "create") {
    const rawData = Object.fromEntries(formData);
    const parsed = CreateRegistrationSchema.safeParse(rawData);

    if (!parsed.success) {
      return jsonResponse({
        ok: false,
        requestId,
        toast: "Validation failed.",
        errors: parsed.error.flatten().fieldErrors,
      }, 422);
    }

    await createRegistration(shopId, parsed.data);

    return jsonResponse({
      ok: true,
      requestId,
      toast: "Registration created.",
    });
  }

  if (intent === "edit") {
    const id = formData.get("id");
    if (typeof id !== "string") {
      return jsonResponse({
        ok: false,
        requestId,
        toast: "Customer ID is required for editing.",
      }, 400);
    }

    const rawData = Object.fromEntries(formData);
    const parsed = UpdateRegistrationSchema.safeParse(rawData);

    if (!parsed.success) {
      return jsonResponse({
        ok: false,
        requestId,
        toast: "Validation failed.",
        errors: parsed.error.flatten().fieldErrors,
      }, 422);
    }

    await updateRegistration(shopId, id, parsed.data);

    return jsonResponse({
      ok: true,
      requestId,
      toast: "Registration updated.",
    });
  }

  if (intent === "update-status") {
    const rawData = Object.fromEntries(formData);
    const parsed = UpdateStatusSchema.safeParse(rawData);

    if (!parsed.success) {
      return jsonResponse({
        ok: false,
        requestId,
        toast: "Invalid status update data.",
        errors: parsed.error.flatten().fieldErrors,
      }, 422);
    }

    const updated = await updateRegistrationStatus(
      shopId,
      parsed.data.id,
      parsed.data.status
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
    const ids = formData.getAll("ids").filter((v): v is string => typeof v === "string");
    const status = intent === "bulk-approve" ? "APPROVED" : "REJECTED";

    const parsed = BulkStatusSchema.safeParse({ ids, status });
    if (!parsed.success) {
      return jsonResponse({
        ok: false,
        requestId,
        toast: "Select at least one registration first.",
        errors: parsed.error.flatten().fieldErrors,
      }, 422);
    }

    await bulkUpdateRegistrationStatus(shopId, parsed.data.ids, parsed.data.status);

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
    const ids = formData.getAll("ids").filter((v): v is string => typeof v === "string");

    const parsed = BulkDeleteSchema.safeParse({ ids });
    if (!parsed.success) {
      return jsonResponse({
        ok: false,
        requestId,
        toast: "Select at least one registration first.",
        errors: parsed.error.flatten().fieldErrors,
      }, 422);
    }

    await deleteRegistrationsFromApp(shopId, parsed.data.ids);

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
      }, 400);
    }

    const deleted = await deleteRegistrationFromApp(shopId, id);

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
  }, 400);
};

export default function CustomerManagementRegistrationRoute() {
  const { registrations } = useLoaderData<typeof loader>();
  const [addTrigger, setAddTrigger] = useState(0);

  return (
    <CustomerManagementSectionShell
      action={
        <s-button
          variant="primary"
          onClick={() => setAddTrigger((prev) => prev + 1)}
        >
          Add customer
        </s-button>
      }
    >
      <RegistrationManagementPage
        registrations={registrations}
        addTrigger={addTrigger}
      />
    </CustomerManagementSectionShell>
  );
}

