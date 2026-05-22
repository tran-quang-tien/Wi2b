import { useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  ShouldRevalidateFunction,
} from "react-router";
import { useLoaderData } from "react-router";

import { CustomerManagementSectionShell } from "../components/CustomerManagementSectionShell";
import { RegistrationManagementPage } from "../features/registrations/components/RegistrationManagementPage";
import type { RegistrationStatus } from "../features/registrations/types";
import {
  bulkUpdateRegistrationStatus,
  createRegistration,
  deleteRegistrationFromApp,
  deleteRegistrationsFromApp,
  listRegistrations,
  updateRegistration,
  updateRegistrationStatus,
} from "../features/registrations/services/customer-registration.service.server";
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

const jsonResponse = (payload: ActionData) => Response.json(payload);

export const shouldRevalidate: ShouldRevalidateFunction = ({
  currentUrl,
  nextUrl,
  formAction,
  defaultShouldRevalidate,
}) => {
  // Navigating between tabs inside customer-management without an action:
  // data is already loaded — skip the DB round-trip.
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

  if (intent === "create") {
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const address = String(formData.get("address") ?? "").trim();
    const country = String(formData.get("country") ?? "").trim();
    const taxId = String(formData.get("taxId") ?? "").trim();
    const businessType = String(formData.get("businessType") ?? "").trim();
    const firstName = String(formData.get("firstName") ?? "").trim();
    const lastName = String(formData.get("lastName") ?? "").trim();
    const phoneNumber = String(formData.get("phoneNumber") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();

    const values = {
      name,
      email,
      address,
      country,
      taxId,
      businessType,
      firstName,
      lastName,
      phoneNumber,
      message,
    };
    await createRegistration(values);

    return jsonResponse({
      ok: true,
      requestId,
      toast: "Registration created.",
    });
  }

  if (intent === "edit") {
    const id = formData.get("id");
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const address = String(formData.get("address") ?? "").trim();
    const country = String(formData.get("country") ?? "").trim();
    const taxId = String(formData.get("taxId") ?? "").trim();
    const businessType = String(formData.get("businessType") ?? "").trim();
    const firstName = String(formData.get("firstName") ?? "").trim();
    const lastName = String(formData.get("lastName") ?? "").trim();
    const phoneNumber = String(formData.get("phoneNumber") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();

    if (typeof id !== "string") {
      return jsonResponse({
        ok: false,
        requestId,
        toast: "Customer ID is required for editing.",
      });
    }

    const values = {
      name,
      email,
      address,
      country,
      taxId,
      businessType,
      firstName,
      lastName,
      phoneNumber,
      message,
    };
    await updateRegistration(id, values);

    return jsonResponse({
      ok: true,
      requestId,
      toast: "Registration updated.",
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
    const ids = formData
      .getAll("ids")
      .filter((value): value is string => typeof value === "string");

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
    const ids = formData
      .getAll("ids")
      .filter((value): value is string => typeof value === "string");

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
