import { useState } from "react";
import { useNavigate } from "react-router";

import type {
  EmailTemplateDetail,
  EmailVariableGroup,
} from "../email-template-definitions";
import { EmailEditor } from "./EmailEditor";
import { VariablePanel } from "./VariablePanel";
import styles from "./edit-email-page.module.css";

type EditEmailPageProps = {
  template: EmailTemplateDetail;
  variableGroups: EmailVariableGroup[];
};

type InsertTarget = "subject" | "body";
type FieldErrors = {
  to?: string;
  cc?: string;
  subject?: string;
  body?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function isValidEmail(value: string) {
  return EMAIL_PATTERN.test(value);
}

export function EditEmailPage({
  template,
  variableGroups,
}: EditEmailPageProps) {
  const navigate = useNavigate();
  const [toEmail, setToEmail] = useState(template.toRecipients[0] ?? "");
  const [ccEmail, setCcEmail] = useState(template.ccRecipients[0] ?? "");
  const [subject, setSubject] = useState(template.subject);
  const [body, setBody] = useState(template.body);
  const [focusedTarget, setFocusedTarget] = useState<InsertTarget>("body");
  const [errors, setErrors] = useState<FieldErrors>({});

  const toInputId = `${template.id}-to-email`;
  const ccInputId = `${template.id}-cc-email`;
  const subjectInputId = `${template.id}-subject`;
  const bodyInputId = `${template.id}-body`;

  const updateFieldError = (field: keyof FieldErrors, message?: string) => {
    setErrors((currentErrors) => ({
      ...currentErrors,
      [field]: message,
    }));
  };

  const validateForm = () => {
    const nextErrors: FieldErrors = {};
    const normalizedToEmail = normalizeEmail(toEmail);
    const normalizedCcEmail = normalizeEmail(ccEmail);

    if (normalizedToEmail.length === 0) {
      nextErrors.to = "At least one recipient is required";
    } else if (!isValidEmail(normalizedToEmail)) {
      nextErrors.to = "Invalid email address";
    }

    if (normalizedCcEmail.length > 0 && !isValidEmail(normalizedCcEmail)) {
      nextErrors.cc = "Invalid email address";
    }

    if (subject.trim().length === 0) {
      nextErrors.subject = "Cannot leave blank";
    }

    if (body.trim().length === 0) {
      nextErrors.body = "Cannot leave blank";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleSendTestEmail = () => {
    const isValid = validateForm();

    if (!isValid) {
      shopify.toast.show("Failed to send test email");
      return;
    }

    shopify.toast.show("Test email sent successfully");
  };

  const handleInsertVariable = (token: string) => {
    if (focusedTarget === "subject") {
      setSubject((currentSubject) => `${currentSubject}${token}`);
      updateFieldError("subject", undefined);
      return;
    }

    setBody(
      (currentBody) =>
        `${currentBody}${currentBody.length > 0 ? " " : ""}${token}`,
    );
    updateFieldError("body", undefined);
  };

  return (
    <s-page inlineSize="base">
      <div className={styles.page}>
        <div className={styles.layout}>
          <div className={styles.headerRow}>
            <s-stack direction="inline" gap="base" alignItems="center">
              <s-button
                accessibilityLabel="Back to customer management"
                icon="arrow-left"
                variant="tertiary"
                onClick={() =>
                  navigate("/app/customer-management/email-management")
                }
              />
              <h1 className={styles.pageTitle}>Edit email</h1>
            </s-stack>

            <s-button variant="primary" onClick={handleSendTestEmail}>
              Send test email
            </s-button>
          </div>

          <div className={styles.contentGrid}>
            <s-box
              background="base"
              border="base"
              borderRadius="large"
              padding="base"
            >
              <div className={styles.formCard}>
                <p className={styles.sectionLabel}>Merchant recipients</p>

                <div className={styles.fieldGroup}>
                  <s-email-field
                    id={toInputId}
                    label="To"
                    value={toEmail}
                    autocomplete="email"
                    minLength={5}
                    maxLength={100}
                    error={errors.to}
                    required
                    onChange={(event) => {
                      setToEmail(event.currentTarget.value);
                      updateFieldError("to", undefined);
                    }}
                  />
                  <p className={styles.fieldHint}>
                    Add one or more merchant email addresses, selecting each one
                    before entering the next.
                  </p>
                </div>

                <div className={styles.fieldGroup}>
                  <s-email-field
                    id={ccInputId}
                    label="CC"
                    value={ccEmail}
                    autocomplete="email"
                    minLength={5}
                    maxLength={100}
                    error={errors.cc}
                    onChange={(event) => {
                      setCcEmail(event.currentTarget.value);
                      updateFieldError("cc", undefined);
                    }}
                  />
                  <p className={styles.fieldHint}>
                    Add one or more merchant email addresses, selecting each one
                    before entering the next.
                  </p>
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>
                    <label
                      htmlFor={subjectInputId}
                      className={styles.fieldLabel}
                    >
                      Subject
                    </label>
                    <s-button
                      icon="refresh"
                      variant="tertiary"
                      onClick={() => {
                        setSubject(template.defaultSubject);
                        updateFieldError("subject", undefined);
                      }}
                    >
                      Restore default
                    </s-button>
                  </div>
                  <s-text-field
                    id={subjectInputId}
                    label="Subject"
                    value={subject}
                    labelAccessibilityVisibility="exclusive"
                    error={errors.subject}
                    onChange={(event) => {
                      setSubject(event.currentTarget.value);
                      updateFieldError("subject", undefined);
                    }}
                    onFocus={() => setFocusedTarget("subject")}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>
                    <label htmlFor={bodyInputId} className={styles.fieldLabel}>
                      Email body
                    </label>
                    <s-button
                      icon="refresh"
                      variant="tertiary"
                      onClick={() => {
                        setBody(template.defaultBody);
                        updateFieldError("body", undefined);
                      }}
                    >
                      Restore default
                    </s-button>
                  </div>

                  <EmailEditor
                    id={bodyInputId}
                    value={body}
                    error={errors.body}
                    onChange={(val) => {
                      setBody(val);
                      updateFieldError("body", undefined);
                    }}
                    onFocus={() => setFocusedTarget("body")}
                  />
                </div>
              </div>
            </s-box>

            <VariablePanel
              variableGroups={variableGroups}
              onInsertVariable={handleInsertVariable}
            />
          </div>
        </div>
      </div>
    </s-page>
  );
}
