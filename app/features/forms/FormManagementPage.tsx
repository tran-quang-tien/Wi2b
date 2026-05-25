import { useCallback, useEffect, useRef, useState } from "react";
import { useAppBridge } from "@shopify/app-bridge-react";
import { useFetcher } from "react-router";

import type { FormManagementForm } from "~/types/form.types";

import styles from "./form-management-page.module.css";

const FORM_URL = "https://thuhangbui.myshopify.com/pages/test";
const PREVIEW_AUTO_SCROLL_DURATION_MS = 9000;
const USER_SCROLL_PAUSE_MS = 1500;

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

type FormManagementActionData = {
  editorUrl?: string;
  ok: boolean;
  requestId: string;
  toast: string;
  form?: FormManagementForm;
};

type FormManagementPageProps = {
  form: FormManagementForm;
};

export function FormManagementPage({ form }: FormManagementPageProps) {
  const shopify = useAppBridge();
  const editorFetcher = useFetcher<FormManagementActionData>();
  const publicationFetcher = useFetcher<FormManagementActionData>();
  const [isActive, setIsActive] = useState(false);
  const [isPublished, setIsPublished] = useState(form.published);
  const autoScrollFrameRef = useRef<number | null>(null);
  const autoScrollStartRef = useRef<number | null>(null);
  const autoScrollFromRef = useRef(0);
  const autoScrollToRef = useRef(0);
  const userScrollPauseRef = useRef<number | null>(null);
  const previewWrapperRef = useRef<HTMLDivElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);

  const stopPreviewAutoScroll = useCallback(() => {
    if (autoScrollFrameRef.current !== null) {
      window.cancelAnimationFrame(autoScrollFrameRef.current);
      autoScrollFrameRef.current = null;
    }

    autoScrollStartRef.current = null;
  }, []);

  const startPreviewAutoScroll = useCallback(() => {
    const previewWrapper = previewWrapperRef.current;
    if (!previewWrapper) {
      return;
    }

    stopPreviewAutoScroll();

    const maxScrollTop =
      previewWrapper.scrollHeight - previewWrapper.clientHeight;
    if (maxScrollTop <= 0 || previewWrapper.scrollTop >= maxScrollTop) {
      return;
    }

    autoScrollFromRef.current = previewWrapper.scrollTop;
    autoScrollToRef.current = maxScrollTop;

    const step = (timestamp: number) => {
      if (!autoScrollStartRef.current) {
        autoScrollStartRef.current = timestamp;
      }

      const elapsed = timestamp - autoScrollStartRef.current;
      const progress = Math.min(elapsed / PREVIEW_AUTO_SCROLL_DURATION_MS, 1);
      const distance = autoScrollToRef.current - autoScrollFromRef.current;

      previewWrapper.scrollTop =
        autoScrollFromRef.current + distance * progress;

      if (progress < 1) {
        autoScrollFrameRef.current = window.requestAnimationFrame(step);
      } else {
        stopPreviewAutoScroll();
      }
    };

    autoScrollFrameRef.current = window.requestAnimationFrame(step);
  }, [stopPreviewAutoScroll]);

  const handlePreviewMouseEnter = () => {
    startPreviewAutoScroll();
  };

  const handlePreviewMouseLeave = () => {
    stopPreviewAutoScroll();
  };

  const handlePreviewWheel = () => {
    stopPreviewAutoScroll();

    if (userScrollPauseRef.current !== null) {
      window.clearTimeout(userScrollPauseRef.current);
    }

    userScrollPauseRef.current = window.setTimeout(() => {
      userScrollPauseRef.current = null;
      if (previewWrapperRef.current?.matches(":hover")) {
        startPreviewAutoScroll();
      }
    }, USER_SCROLL_PAUSE_MS);
  };

  const submitPublicationUpdate = (published: boolean) => {
    setIsPublished(published);
    publicationFetcher.submit(
      {
        intent: "update-publication",
        published: String(published),
      },
      { method: "post" }
    );
  };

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

  const handleOpenFullScreenEditor = () => {
    editorFetcher.submit(
      {
        intent: "create-fullscreen-editor-link",
        formId: form.id,
        helper: "1",
      },
      { method: "post" },
    );
  };

  useEffect(() => {
    return () => {
      stopPreviewAutoScroll();
      if (userScrollPauseRef.current !== null) {
        window.clearTimeout(userScrollPauseRef.current);
      }
    };
  }, [stopPreviewAutoScroll]);

  useEffect(() => {
    if (!publicationFetcher.data) {
      return;
    }

    if (publicationFetcher.data.form) {
      setIsPublished(publicationFetcher.data.form.published);
    } else if (!publicationFetcher.data.ok) {
      setIsPublished(form.published);
    }

    shopify.toast.show(publicationFetcher.data.toast);
  }, [form.published, publicationFetcher.data, shopify]);

  useEffect(() => {
    if (!editorFetcher.data) {
      return;
    }

    if (!editorFetcher.data.ok || !editorFetcher.data.editorUrl) {
      shopify.toast.show(editorFetcher.data.toast);
      return;
    }

    const link = document.createElement("a");
    link.href = editorFetcher.data.editorUrl;
    link.target = "_top";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, [editorFetcher.data, shopify]);

  const isOpeningEditor = editorFetcher.state !== "idle";
  const isUpdatingPublication = publicationFetcher.state !== "idle";

  return (
    <>
      <div className={styles.formCard}>
        {/* Card header */}
        <div className={styles.cardHeader}>
          <span className={styles.formTitle}>Register to become B2B</span>
          <div className={styles.headerActions}>
            <s-button
              variant="secondary"
              {...(!isPublished
                ? {
                    command: "--show",
                    commandFor: "publish-form-modal",
                  }
                : {})}
              loading={isUpdatingPublication ? true : undefined}
              disabled={isUpdatingPublication ? true : undefined}
              onClick={() => submitPublicationUpdate(!isPublished)}
            >
              {isPublished ? "Unpublish" : "Publish"}
            </s-button>
            <s-button variant="secondary" onClick={handleToggleActive}>
              {isActive ? "Deactivate" : "Activate"}
            </s-button>
          </div>
        </div>

        {/* Scrollable form preview */}
        <div
          ref={previewWrapperRef}
          className={styles.previewWrapper}
          onMouseEnter={handlePreviewMouseEnter}
          onMouseLeave={handlePreviewMouseLeave}
          onWheel={handlePreviewWheel}
        >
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
            loading={isOpeningEditor ? true : undefined}
            disabled={isOpeningEditor ? true : undefined}
            onClick={handleOpenFullScreenEditor}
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
