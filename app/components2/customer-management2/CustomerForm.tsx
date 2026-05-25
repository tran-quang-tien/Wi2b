import { useEffect, useId, useState } from "react";
import type { ComponentProps, ComponentType, FormEvent } from "react";
import { Form, Link } from "react-router";
import type {
  RegistrationFormErrors,
  RegistrationFormValues,
} from "./types";
import { CustomSelect } from "./CustomSelect";
import { EMPTY_REGISTRATION_FORM } from "./types";
import "./customer-management.css";

type FormFieldKey = keyof RegistrationFormValues & string;

const companyFields: {
  key: FormFieldKey;
  label: string;
  required?: boolean;
  fullWidth?: boolean;
  type?: "text" | "email" | "select";
}[] = [
  { key: "companyName", label: "Company name" },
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
  formAction?: string;
  formComponent?: ComponentType<ComponentProps<typeof Form>>;
  hiddenFields?: Array<{ name: string; value: string }>;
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
  formAction,
  formComponent,
  hiddenFields,
}: CustomerFormProps) {
  const FormComponent = formComponent ?? Form;
  const formId = useId();
  const sourceValues = initialValues ?? values ?? EMPTY_REGISTRATION_FORM;
  const [formValues, setFormValues] = useState<RegistrationFormValues>(sourceValues);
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
    field:
      | (typeof companyFields)[number]
      | (typeof contactFields)[number],
  ) => {
    const fieldId = `${formId}-${field.key}`;
    const error = activeErrors?.[field.key];
    const errorId = error ? `${fieldId}-error` : undefined;
    const commonProps = {
      id: fieldId,
      name: field.key,
      value: formValues[field.key],
      disabled: isSubmitting,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": errorId,
    };

    return (
      <div
        key={field.key}
        className={`form-field ${field.fullWidth ? "form-field-full" : ""}`}
      >
        <label className="form-label" htmlFor={fieldId}>
          {field.label}
          {field.required ? <span className="form-required"> *</span> : null}
        </label>
        <div className="form-control-wrap">
          {field.type === "textarea" ? (
            <textarea
              {...commonProps}
              className="form-textarea"
              placeholder="Write message here..."
              onChange={(event) => handleFieldChange(field.key, event.target.value)}
            />
          ) : field.type === "select" ? (
            <>
              <input
                type="hidden"
                name={field.key}
                value={formValues[field.key]}
              />
              <CustomSelect
                id={fieldId}
                value={formValues[field.key]}
                options={getFieldOptions(field.key)}
                placeholder="Select"
                disabled={isSubmitting}
                invalid={Boolean(error)}
                describedBy={errorId}
                onChange={(value) => handleFieldChange(field.key, value)}
              />
            </>
          ) : (
            <input
              {...commonProps}
              className="form-input"
              type={field.type === "email" ? "email" : field.type === "tel" ? "tel" : "text"}
              placeholder="Enter"
              onChange={(event) => handleFieldChange(field.key, event.target.value)}
            />
          )}
          {error ? (
            <span className="form-error-icon" aria-hidden="true">
              !
            </span>
          ) : null}
        </div>
        {error ? (
          <span className="form-error" id={errorId}>
            {error}
          </span>
        ) : null}
      </div>
    );
  };

  return (
    <FormComponent
      method="post"
      action={formAction}
      onSubmit={handleSubmit}
      className={variant === "modal" ? "customer-form-modal" : undefined}
    >
      {hiddenFields?.map((field) => (
        <input key={field.name} type="hidden" name={field.name} value={field.value} />
      ))}
      <div className={variant === "modal" ? "customer-form-modal-body" : "customer-form-card"}>
        {variant === "page" ? (
          <div className="customer-form-card-header">
            <h2 className="customer-form-title">Wholesale Registration Form</h2>
            <p className="customer-form-subtitle">
              Unlock special privilege for B2B customers only
            </p>
          </div>
        ) : null}
        <div className={`form-layout ${variant === "modal" ? "form-layout-compact" : ""}`}>
          {showCompanySection ? (
            <section className="customer-form-section">
              {variant === "page" || variant === "modal" ? (
                <h3 className="customer-form-section-title">Company information</h3>
              ) : null}
              <div className="form-grid">{filteredCompanyFields.map(renderField)}</div>
            </section>
          ) : null}
          {showContactSection ? (
            <section className="customer-form-section">
              {variant === "page" || variant === "modal" ? (
                <h3 className="customer-form-section-title">Contact information</h3>
              ) : null}
              <div className="form-grid">{filteredContactFields.map(renderField)}</div>
            </section>
          ) : null}
          <div className={`form-actions ${variant === "modal" ? "form-actions-modal" : ""}`}>
            {onCancel ? (
              <button
                type="button"
                className={variant === "modal" ? "form-cancel-button modal" : "form-cancel-button"}
                onClick={onCancel}
                disabled={isSubmitting}
              >
                Cancel
              </button>
            ) : (
              <Link className="back-link" to="/app/customer-management">
                Cancel
              </Link>
            )}
            <s-button type="submit" variant="primary" disabled={isSubmitting}>
              {submitLabel}
            </s-button>
          </div>
        </div>
      </div>
    </FormComponent>
  );
}
