import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Form, Link } from "react-router";
import type { RegistrationFormErrors, RegistrationFormValues } from "~/types/registration.types";
import { EMPTY_REGISTRATION_FORM } from "~/types/registration.types";
import "./customer-management.css";

type FormFieldKey = keyof RegistrationFormValues & string;

const companyFields: {
  key: FormFieldKey;
  label: string;
  required?: boolean;
  fullWidth?: boolean;
  type?: "text" | "email" | "select";
}[] = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email", required: true, type: "email" },
  { key: "address", label: "Address", fullWidth: true },
  { key: "country", label: "Country", type: "select" },
  { key: "taxId", label: "Tax ID" },
  { key: "businessType", label: "Business type", type: "select" },
];

const contactFields: {
  key: FormFieldKey;
  label: string;
  required?: boolean;
  fullWidth?: boolean;
  type?: "text" | "tel" | "textarea";
}[] = [
  { key: "firstName", label: "First name", required: true },
  { key: "lastName", label: "Last name", required: true },
  { key: "phoneNumber", label: "Phone number", type: "tel" },
  { key: "message", label: "Message", fullWidth: true, type: "textarea" },
];

type CustomerFormProps = {
  values?: RegistrationFormValues;
  initialValues?: RegistrationFormValues;
  errors?: RegistrationFormErrors;
  submitLabel?: string;
  isSubmitting?: boolean;
  mode?: "add" | "edit";
  variant?: "page" | "modal";
  visibleFieldKeys?: FormFieldKey[];
  onSubmit?: (values: RegistrationFormValues) => void;
  onCancel?: () => void;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const countryOptions = [
  "Viet Nam",
  "United States",
  "United Kingdom",
  "Australia",
  "Canada",
  "Other",
];

const businessTypeOptions = [
  "Retailer",
  "Distributor",
  "Manufacturer",
  "Wholesaler",
  "Other",
];

function validate(values: RegistrationFormValues) {
  const nextErrors: RegistrationFormErrors = {};

  if (!values.email) {
    nextErrors.email = "This field is required";
  } else if (!emailPattern.test(values.email)) {
    nextErrors.email = "Please enter a valid email";
  }

  if (!values.firstName) {
    nextErrors.firstName = "This field is required";
  }

  if (!values.lastName) {
    nextErrors.lastName = "This field is required";
  }

  return nextErrors;
}

function getFieldOptions(fieldKey: FormFieldKey) {
  if (fieldKey === "country") {
    return countryOptions;
  }

  if (fieldKey === "businessType") {
    return businessTypeOptions;
  }

  return [];
}

export function CustomerForm({
  values,
  initialValues,
  errors,
  submitLabel = "Submit",
  isSubmitting = false,
  variant = "page",
  visibleFieldKeys,
  onSubmit,
  onCancel,
}: CustomerFormProps) {
  const sourceValues = initialValues ?? values ?? EMPTY_REGISTRATION_FORM;
  const [formValues, setFormValues] =
    useState<RegistrationFormValues>(sourceValues);
  const [clientErrors, setClientErrors] = useState<RegistrationFormErrors>({});
  const activeErrors = onSubmit ? clientErrors : errors;

  useEffect(() => {
    setFormValues(sourceValues);
    setClientErrors({});
  }, [sourceValues]);

  const handleFieldChange = (field: FormFieldKey, value: string) => {
    setFormValues((current) => ({
      ...current,
      [field]: value,
    }));

    setClientErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const nextErrors = { ...current };
      delete nextErrors[field];
      return nextErrors;
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!onSubmit) {
      return;
    }

    event.preventDefault();
    const nextErrors = validate(formValues);

    if (Object.keys(nextErrors).length > 0) {
      setClientErrors(nextErrors);
      return;
    }

    setClientErrors({});
    onSubmit(formValues);
  };

  const filteredCompanyFields = visibleFieldKeys
    ? companyFields.filter((field) => visibleFieldKeys.includes(field.key))
    : companyFields;
  const filteredContactFields = visibleFieldKeys
    ? contactFields.filter((field) => visibleFieldKeys.includes(field.key))
    : contactFields;
  const showCompanySection = filteredCompanyFields.length > 0;
  const showContactSection = filteredContactFields.length > 0;

  const renderField = (
    field: (typeof companyFields)[number] | (typeof contactFields)[number],
  ) => {
    const error = activeErrors?.[field.key];
    const value = formValues[field.key] || "";

    const fieldElement = (() => {
      if (field.type === "textarea") {
        return (
          <s-text-area
            label={field.label}
            value={value}
            disabled={isSubmitting}
            required={field.required}
            error={error}
            onChange={(event) =>
              handleFieldChange(field.key, event.currentTarget.value)
            }
          />
        );
      }

      if (field.type === "select") {
        return (
          <s-select
            label={field.label}
            value={value}
            disabled={isSubmitting}
            required={field.required}
            error={error}
            onChange={(event) =>
              handleFieldChange(field.key, event.currentTarget.value)
            }
          >
            <s-option value="">Select...</s-option>
            {getFieldOptions(field.key).map((option) => (
              <s-option key={option} value={option}>
                {option}
              </s-option>
            ))}
          </s-select>
        );
      }

      if (field.type === "email") {
        return (
          <s-email-field
            label={field.label}
            value={value}
            disabled={isSubmitting}
            required={field.required}
            error={error}
            onChange={(event) =>
              handleFieldChange(field.key, event.currentTarget.value)
            }
          />
        );
      }

      return (
        <s-text-field
          label={field.label}
          value={value}
          disabled={isSubmitting}
          required={field.required}
          error={error}
          onChange={(event) =>
            handleFieldChange(field.key, event.currentTarget.value)
          }
        />
      );
    })();

    return (
      <div
        key={field.key}
        className={`form-field ${field.fullWidth ? "form-field-full" : ""}`}
      >
        {fieldElement}
      </div>
    );
  };

  return (
    <Form
      method="post"
      onSubmit={handleSubmit}
      className={variant === "modal" ? "customer-form-modal" : undefined}
    >
      <div
        className={
          variant === "modal"
            ? "customer-form-modal-body"
            : "customer-form-card"
        }
      >
        {variant === "page" ? (
          <div className="customer-form-card-header">
            <h2 className="customer-form-title">Wholesale Registration Form</h2>
            <p className="customer-form-subtitle">
              Unlock special privilege for B2B customers only
            </p>
          </div>
        ) : null}
        <div
          className={`form-layout ${variant === "modal" ? "form-layout-compact" : ""}`}
        >
          {showCompanySection ? (
            <section className="customer-form-section">
              {variant === "page" ? (
                <h3 className="customer-form-section-title">
                  Company information
                </h3>
              ) : null}
              <div className="form-grid">
                {filteredCompanyFields.map(renderField)}
              </div>
            </section>
          ) : null}
          {showContactSection ? (
            <section className="customer-form-section">
              {variant === "page" ? (
                <h3 className="customer-form-section-title">
                  Contact information
                </h3>
              ) : null}
              <div className="form-grid">
                {filteredContactFields.map(renderField)}
              </div>
            </section>
          ) : null}
          <div
            className={`form-actions ${variant === "modal" ? "form-actions-modal" : ""}`}
          >
            {onCancel ? (
              <s-button
                variant="secondary"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                Cancel
              </s-button>
            ) : (
              <Link
                className="back-link"
                to="/app/customer-management/registration-management"
              >
                Cancel
              </Link>
            )}
            <s-button type="submit" variant="primary" disabled={isSubmitting}>
              {submitLabel}
            </s-button>
          </div>
        </div>
      </div>
    </Form>
  );
}
