// File này render panel chỉnh sửa element đang được chọn trong form editor,
// bao gồm Header, Footer và JSON của từng field động.
import type {
  FormAppearanceAlignment,
  RegistrationFormEditorData,
  RegistrationFormEditorErrors,
} from "~/types/form.types";

import type { SelectedElement } from "./registration-form-editor.types";
import styles from "./registration-form-editor.module.css";

type RegistrationFormSelectedElementPanelProps = {
  appearanceSettings: RegistrationFormEditorData["appearanceSettings"];
  ctaButton: string;
  errors?: RegistrationFormEditorErrors;
  fieldDraftText: string;
  onClose: () => void;
  onFieldDraftChange: (value: string) => void;
  onSetCtaButton: (value: string) => void;
  onSetFooterAlignment: (value: FormAppearanceAlignment) => void;
  onSetFooterVisible: (value: boolean) => void;
  onSetHeaderAlignment: (value: FormAppearanceAlignment) => void;
  onSetHeaderVisible: (value: boolean) => void;
  onSetNextButton: (value: string) => void;
  onSetPreviousButton: (value: string) => void;
  onSetSubTitle: (value: string) => void;
  onSetSubmitMessage: (value: string) => void;
  onSetTitle: (value: string) => void;
  previousButton: string;
  nextButton: string;
  selectedElement: Exclude<SelectedElement, null>;
  selectedQuestionLabel: string;
  subTitle: string;
  submitMessage: string;
  title: string;
};

const ALIGNMENT_OPTIONS: ReadonlyArray<{
  label: string;
  value: FormAppearanceAlignment;
}> = [
  { label: "Left", value: "start" },
  { label: "Center", value: "center" },
  { label: "Right", value: "end" },
];

function FieldError({ error }: { error?: string }) {
  return error ? <p className={styles.errorText}>{error}</p> : null;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className={styles.sectionTitle}>{children}</h2>;
}

function PanelTextField({
  error,
  label,
  name,
  onChange,
  rows,
  value,
}: {
  error?: string;
  label: string;
  name: string;
  onChange: (value: string) => void;
  rows?: number;
  value: string;
}) {
  return (
    <label className={styles.editPanelField}>
      <span>{label}</span>
      {rows ? (
        <textarea
          name={name}
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      ) : (
        <input
          name={name}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      )}
      <FieldError error={error} />
    </label>
  );
}

function AlignmentIcon({ value }: { value: FormAppearanceAlignment }) {
  return (
    <span className={`${styles.alignmentIcon} ${styles[`alignmentIcon-${value}`]}`}>
      <span />
      <span />
      <span />
    </span>
  );
}

function AlignmentControl({
  name,
  onChange,
  value,
}: {
  name: string;
  onChange: (value: FormAppearanceAlignment) => void;
  value: FormAppearanceAlignment;
}) {
  return (
    <div className={styles.editPanelRow}>
      <span className={styles.editPanelLabel}>Alignment</span>
      <input name={name} type="hidden" value={value} />
      <div className={styles.alignmentGroup}>
        {ALIGNMENT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-label={`${option.label} align`}
            aria-pressed={value === option.value}
            className={styles.alignmentButton}
            onClick={() => onChange(option.value)}
          >
            <AlignmentIcon value={option.value} />
          </button>
        ))}
      </div>
    </div>
  );
}

function HeaderEditPanel({
  appearanceSettings,
  errors,
  onSetHeaderAlignment,
  onSetHeaderVisible,
  onSetSubTitle,
  onSetTitle,
  subTitle,
  title,
}: Pick<
  RegistrationFormSelectedElementPanelProps,
  | "appearanceSettings"
  | "errors"
  | "onSetHeaderAlignment"
  | "onSetHeaderVisible"
  | "onSetSubTitle"
  | "onSetTitle"
  | "subTitle"
  | "title"
>) {
  return (
    <section className={styles.editPanelCard}>
      <div className={styles.editPanelFields}>
        <PanelTextField
          error={errors?.title}
          label="Title"
          name="title"
          value={title}
          onChange={onSetTitle}
        />
        <PanelTextField
          error={errors?.subTitle}
          label="Subtitle"
          name="subTitle"
          rows={4}
          value={subTitle}
          onChange={onSetSubTitle}
        />
        <AlignmentControl
          name="headerAlignment"
          value={appearanceSettings.header.alignment}
          onChange={onSetHeaderAlignment}
        />
      </div>
      <div className={styles.editPanelToggleRow}>
        <span className={styles.editPanelLabel}>Show header</span>
        <input
          name="headerVisible"
          type="hidden"
          value={String(appearanceSettings.header.visible)}
        />
        <label className={styles.switchRow}>
          <input
            checked={appearanceSettings.header.visible}
            className={styles.switchInput}
            type="checkbox"
            role="switch"
            aria-label="Show header"
            aria-checked={appearanceSettings.header.visible}
            onChange={(event) => onSetHeaderVisible(event.currentTarget.checked)}
          />
          <span className={styles.switchTrack} aria-hidden="true">
            <span className={styles.switchThumb} />
          </span>
        </label>
      </div>
    </section>
  );
}

function FooterEditPanel({
  appearanceSettings,
  ctaButton,
  errors,
  onSetCtaButton,
  onSetFooterAlignment,
  onSetSubmitMessage,
  submitMessage,
}: Pick<
  RegistrationFormSelectedElementPanelProps,
  | "appearanceSettings"
  | "ctaButton"
  | "errors"
  | "onSetCtaButton"
  | "onSetFooterAlignment"
  | "onSetSubmitMessage"
  | "submitMessage"
>) {
  return (
    <section className={styles.editPanelCard}>
      <div className={styles.editPanelFields}>
        <PanelTextField
          error={errors?.submitMessage}
          label="Description"
          name="submitMessage"
          value={submitMessage}
          onChange={onSetSubmitMessage}
        />
        <PanelTextField
          error={errors?.ctaButton}
          label="CTA button text"
          name="ctaButton"
          value={ctaButton}
          onChange={onSetCtaButton}
        />
        <AlignmentControl
          name="footerAlignment"
          value={appearanceSettings.footer.alignment}
          onChange={onSetFooterAlignment}
        />
        <input
          name="footerVisible"
          type="hidden"
          value={String(appearanceSettings.footer.visible)}
        />
      </div>
    </section>
  );
}

export function RegistrationFormSelectedElementPanel({
  appearanceSettings,
  ctaButton,
  errors,
  fieldDraftText,
  onClose,
  onFieldDraftChange,
  onSetCtaButton,
  onSetFooterAlignment,
  onSetFooterVisible,
  onSetHeaderAlignment,
  onSetHeaderVisible,
  onSetNextButton,
  onSetPreviousButton,
  onSetSubTitle,
  onSetSubmitMessage,
  onSetTitle,
  previousButton,
  nextButton,
  selectedElement,
  selectedQuestionLabel,
  subTitle,
  submitMessage,
  title,
}: RegistrationFormSelectedElementPanelProps) {
  void onSetFooterVisible;
  void onSetNextButton;
  void onSetPreviousButton;
  void nextButton;
  void previousButton;

  return (
    <main className={`${styles.panel} ${styles.middlePanel}`}>
      {selectedElement.type === "header" ? (
        <HeaderEditPanel
          appearanceSettings={appearanceSettings}
          errors={errors}
          onSetHeaderAlignment={onSetHeaderAlignment}
          onSetHeaderVisible={onSetHeaderVisible}
          onSetSubTitle={onSetSubTitle}
          onSetTitle={onSetTitle}
          subTitle={subTitle}
          title={title}
        />
      ) : selectedElement.type === "footer" ? (
        <FooterEditPanel
          appearanceSettings={appearanceSettings}
          ctaButton={ctaButton}
          errors={errors}
          onSetCtaButton={onSetCtaButton}
          onSetFooterAlignment={onSetFooterAlignment}
          onSetSubmitMessage={onSetSubmitMessage}
          submitMessage={submitMessage}
        />
      ) : (
        <section className={styles.sectionStack}>
          <SectionTitle>{selectedQuestionLabel}</SectionTitle>
          <p>
            Edit the selected field JSON. The existing save flow will persist
            the updated <code>questions</code> payload.
          </p>
          <textarea
            className={styles.fieldEditorTextarea}
            value={fieldDraftText}
            onChange={(event) => onFieldDraftChange(event.currentTarget.value)}
          />
        </section>
      )}

      <s-button variant="tertiary" onClick={onClose}>
        Close editor
      </s-button>
    </main>
  );
}
