import { useRef, useState } from "react";
import { useAppBridge } from "@shopify/app-bridge-react";

import styles from "./form-management-page.module.css";

const FORM_URL = "https://thuhangbui.myshopify.com/pages/test";

const STOREFRONT_STEPS = [
  {
    step: "Step 1",
    text: (
      <>
        In Shopify Admin, navigate to <strong>Content</strong> &gt; select{" "}
        <strong>Menus</strong>.
      </>
    ),
  },
  {
    step: "Step 2",
    text: "Choose the menu where you want to display the form",
  },
  {
    step: "Step 3",
    text: (
      <>
        Click <strong>Add menu item</strong>
      </>
    ),
  },
  {
    step: "Step 4",
    text: (
      <>Enter your preferred name in the Label field (e.g., B2B Registration)</>
    ),
  },
  {
    step: "Step 5",
    text: "Paste your Form URL into the Link field",
  },
  {
    step: "Step 6",
    text: (
      <>
        Click <strong>Save</strong> menu to complete the update on your
        storefront.
      </>
    ),
  },
] as const;

export function FormManagementPage() {
  const shopify = useAppBridge();
  const [isActive, setIsActive] = useState(false);
  const urlInputRef = useRef<HTMLInputElement>(null);

  // Publish just opens the modal — no state change needed here
  const handleToggleActive = () => {
    const next = !isActive;
    setIsActive(next);
    shopify.toast.show(next ? "Form activated." : "Form deactivated.");
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(FORM_URL);
      shopify.toast.show("URL copied to clipboard.");
    } catch {
      if (urlInputRef.current) {
        urlInputRef.current.select();
        document.execCommand("copy");
        shopify.toast.show("URL copied to clipboard.");
      }
    }
  };

  return (
    <>
      <div className={styles.formCard}>
        {/* Card header */}
        <div className={styles.cardHeader}>
          <span className={styles.formTitle}>Register to become B2B</span>
          <div className={styles.headerActions}>
            <s-button
              variant="secondary"
              command="--show"
              commandFor="publish-form-modal"
            >
              Publish
            </s-button>
            <s-button variant="secondary" onClick={handleToggleActive}>
              {isActive ? "Deactivate" : "Activate"}
            </s-button>
          </div>
        </div>

        {/* Scrollable form preview */}
        <div className={styles.previewWrapper}>
          <div className={styles.formPreview}>
            <h2 className={styles.formHeading}>Wholesale Registration Form</h2>
            <p className={styles.formSubtitle}>
              Unlock special privilege for B2B customers only
            </p>

            {/* ── Company information ─────────────────────────────── */}
            <span className={styles.sectionLabel}>Company information</span>

            <div className={styles.fieldRow}>
              <label htmlFor="preview-name" className={styles.fieldLabel}>
                Name
              </label>
              <input
                id="preview-name"
                className={styles.fieldInput}
                type="text"
                placeholder="Enter"
                readOnly
                tabIndex={-1}
              />
            </div>

            <div className={styles.fieldRow}>
              <label htmlFor="preview-email" className={styles.fieldLabel}>
                Email*
              </label>
              <input
                id="preview-email"
                className={styles.fieldInput}
                type="email"
                placeholder="Enter"
                readOnly
                tabIndex={-1}
              />
            </div>

            <div className={styles.fieldRow}>
              <label htmlFor="preview-address" className={styles.fieldLabel}>
                Address
              </label>
              <input
                id="preview-address"
                className={styles.fieldInput}
                type="text"
                placeholder="Enter"
                readOnly
                tabIndex={-1}
              />
            </div>

            <div className={styles.fieldRow}>
              <label htmlFor="preview-country" className={styles.fieldLabel}>
                Country
              </label>
              <select
                id="preview-country"
                className={styles.fieldSelect}
                disabled
                tabIndex={-1}
              >
                <option value="">Select</option>
              </select>
            </div>

            <div className={styles.fieldRow}>
              <label htmlFor="preview-taxid" className={styles.fieldLabel}>
                Tax ID
              </label>
              <input
                id="preview-taxid"
                className={styles.fieldInput}
                type="text"
                placeholder="Enter"
                readOnly
                tabIndex={-1}
              />
            </div>

            <div className={styles.fieldRow}>
              <label
                htmlFor="preview-businesstype"
                className={styles.fieldLabel}
              >
                Business type
              </label>
              <select
                id="preview-businesstype"
                className={styles.fieldSelect}
                disabled
                tabIndex={-1}
              >
                <option value="">Select</option>
              </select>
            </div>

            {/* ── Contact information ──────────────────────────────── */}
            <div className={styles.sectionDivider} />
            <span className={styles.sectionLabel}>Contact information</span>

            <div className={styles.fieldRow}>
              <label htmlFor="preview-firstname" className={styles.fieldLabel}>
                First name*
              </label>
              <input
                id="preview-firstname"
                className={styles.fieldInput}
                type="text"
                placeholder="Enter"
                readOnly
                tabIndex={-1}
              />
            </div>

            <div className={styles.fieldRow}>
              <label htmlFor="preview-lastname" className={styles.fieldLabel}>
                Last name*
              </label>
              <input
                id="preview-lastname"
                className={styles.fieldInput}
                type="text"
                placeholder="Enter"
                readOnly
                tabIndex={-1}
              />
            </div>

            <div className={styles.fieldRow}>
              <label htmlFor="preview-phone" className={styles.fieldLabel}>
                Phone number
              </label>
              <input
                id="preview-phone"
                className={styles.fieldInput}
                type="tel"
                placeholder="Enter"
                readOnly
                tabIndex={-1}
              />
            </div>

            <div className={styles.fieldRow}>
              <label htmlFor="preview-message" className={styles.fieldLabel}>
                Message
              </label>
              <textarea
                id="preview-message"
                className={styles.fieldTextarea}
                placeholder="Write message here..."
                readOnly
                tabIndex={-1}
              />
            </div>
          </div>

          {/* Fade overlay */}
          <div className={styles.fadeOverlay} />
        </div>

        {/* Footer — always visible, outside the scroll area */}
        <div className={styles.cardFooter}>
          <s-button
            icon="edit"
            variant="primary"
            accessibilityLabel="Edit form"
          />
        </div>
      </div>

      {/* Publish modal — always in DOM, shown via command/commandFor */}
      <s-modal
        id="publish-form-modal"
        accessibilityLabel="Publish form"
        heading="Publish"
        size="base"
        onHide={() => {}}
      >
        <div className={styles.publishModalBody} style={{ padding: "16px" }}>
          {/* Live box */}
          <div className={styles.publishSuccessBox}>
            <h3 className={styles.publishSuccessTitle}>Your form is live!</h3>
            <p className={styles.publishSuccessSubtitle}>
              Your registration form is now published and ready to use.
            </p>
            <label
              htmlFor="publish-url-input"
              className={styles.publishUrlLabel}
            >
              Access it here:
            </label>
            <div className={styles.publishUrlRow}>
              <input
                ref={urlInputRef}
                id="publish-url-input"
                className={styles.publishUrlInput}
                type="text"
                value={FORM_URL}
                readOnly
              />
              <button
                type="button"
                className={styles.copyButton}
                aria-label="Copy URL"
                onClick={handleCopyUrl}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect
                    x="5"
                    y="5"
                    width="9"
                    height="9"
                    rx="1.5"
                    stroke="#6d7175"
                    strokeWidth="1.3"
                  />
                  <path
                    d="M11 5V3.5A1.5 1.5 0 009.5 2h-6A1.5 1.5 0 002 3.5v6A1.5 1.5 0 003.5 11H5"
                    stroke="#6d7175"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Other ways to publish your form */}
          <div className={styles.publishSuccessBox} style={{ marginBottom: 0 }}>
            <h3 className={styles.otherWaysTitle}>
              Other ways to publish your form
            </h3>
            <p className={styles.otherWaysSubtitle}>
              Follow these steps to display registration forms:
            </p>
            <ol className={styles.stepsList}>
              {STOREFRONT_STEPS.map(({ step, text }) => (
                <li key={step}>
                  <strong>{step}</strong>: {text}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </s-modal>
    </>
  );
}
