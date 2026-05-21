import { useMemo, useState } from "react";
import { useFetcher, useNavigate } from "react-router";

import styles from "./email-management-page.module.css";
import type { EmailTemplateItem } from "../../features/emails/email-template-definitions";

type EmailManagementPageProps = {
  templates: EmailTemplateItem[];
};

type ToggleKeyboardEvent = {
  key: string;
  preventDefault: () => void;
};

export function EmailManagementPage({ templates }: EmailManagementPageProps) {
  const fetcher = useFetcher();
  const navigate = useNavigate();
  const [templateItems, setTemplateItems] = useState(templates);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    null,
  );
  const [testEmail, setTestEmail] = useState("");

  const selectedTemplate = useMemo(() => {
    return templateItems.find((template) => template.id === selectedTemplateId);
  }, [selectedTemplateId, templateItems]);

  const isSendDisabled = testEmail.trim().length === 0;

  const handleToggleTemplate = (templateId: string) => {
    let nextActiveState = false;

    setTemplateItems((currentTemplates) =>
      currentTemplates.map((template) => {
        if (template.id !== templateId) {
          return template;
        }

        nextActiveState = !template.isActive;

        return { ...template, isActive: nextActiveState };
      }),
    );

    fetcher.submit(
      {
        intent: "toggle-template-status",
        templateId,
        active: String(nextActiveState),
      },
      { method: "post" },
    );
  };

  const handleToggleKeyDown = (
    event: ToggleKeyboardEvent,
    templateId: string,
  ) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    handleToggleTemplate(templateId);
  };

  const handleOpenSendModal = (template: EmailTemplateItem) => {
    setSelectedTemplateId(template.id);
    setTestEmail(template.testEmail ?? "");
  };

  const handleCloseSendModal = () => {
    setSelectedTemplateId(null);
    setTestEmail("");
  };

  const handleSendTestEmail = () => {
    if (isSendDisabled || !selectedTemplate) {
      return;
    }

    shopify.toast.show(`Sent test email for "${selectedTemplate.subject}"`);
    handleCloseSendModal();
  };

  const handleEditTemplate = (templateId: string) => {
    navigate(`/app/customer-management/email-management/${templateId}/edit`);
  };

  return (
    <>
      <div className={styles.tableCard}>
        <s-box background="base">
          <table className={styles.table}>
            <colgroup>
              <col className={styles.subjectColumn} />
              <col className={styles.sendToColumn} />
              <col className={styles.statusColumn} />
              <col className={styles.actionColumn} />
            </colgroup>
            <thead className={styles.tableHeader}>
              <tr>
                <th>Subject</th>
                <th>Send to</th>
                <th className={styles.statusHeader}>
                  <span className={styles.statusHeaderLabel}>Status</span>
                </th>
                <th className={styles.actionHeader}>
                  <span className={styles.actionHeaderLabel}>Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {templateItems.map((template) => (
                <tr key={template.id} className={styles.tableRow}>
                  <td>
                    <span className={styles.subjectText}>
                      {template.subject}
                    </span>
                  </td>
                  <td>{template.recipientLabel}</td>
                  <td className={styles.statusCell}>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={template.isActive}
                      aria-label={`Toggle ${template.subject}`}
                      className={`${styles.switchButton} ${template.isActive ? styles.switchButtonActive : ""}`}
                      onClick={() => handleToggleTemplate(template.id)}
                      onKeyDown={(event) =>
                        handleToggleKeyDown(event, template.id)
                      }
                    >
                      <span className={styles.switchThumb} />
                    </button>
                  </td>
                  <td className={styles.actionsCell}>
                    <span
                      className={styles.actions}
                      aria-label={`Actions for ${template.subject}`}
                    >
                      <s-button
                        accessibilityLabel={`Edit ${template.subject}`}
                        icon="edit"
                        variant="secondary"
                        onClick={() => handleEditTemplate(template.id)}
                      />
                      <s-button
                        accessibilityLabel={`Send test email for ${template.subject}`}
                        icon="send"
                        variant="secondary"
                        command="--show"
                        commandFor="send-test-email-modal"
                        onClick={() => handleOpenSendModal(template)}
                      />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </s-box>
      </div>

      <s-modal
        id="send-test-email-modal"
        accessibilityLabel="Send test email"
        heading="Send test email to"
        size="small"
        onHide={handleCloseSendModal}
      >
        <div className={styles.modalBody}>
          <s-box padding="base">
            <s-stack direction="block" gap="base">
              <s-email-field
                label="Email"
                value={testEmail}
                autocomplete="email"
                onChange={(event) => setTestEmail(event.currentTarget.value)}
              />
            </s-stack>
          </s-box>
        </div>

        <s-button
          slot="secondary-actions"
          variant="secondary"
          command="--hide"
          commandFor="send-test-email-modal"
        >
          Cancel
        </s-button>
        <s-button
          slot="primary-action"
          variant="primary"
          disabled={isSendDisabled}
          command="--hide"
          commandFor="send-test-email-modal"
          onClick={handleSendTestEmail}
        >
          Send
        </s-button>
      </s-modal>
    </>
  );
}
