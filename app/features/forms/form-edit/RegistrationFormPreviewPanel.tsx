// File này render phần preview của registration form và xử lý drag/drop field
// trong khu vực preview mà không thay đổi dữ liệu backend trực tiếp.
import type { FormAppearanceSettings } from "~/types/form.types";

import styles from "./registration-form-editor.module.css";

type PreviewFieldType =
  | "text"
  | "email"
  | "tel"
  | "select"
  | "textarea";

// Shape field đã được chuẩn hóa để preview có thể render nhất quán.
type PreviewField = {
  id: string;
  label: string;
  placeholder?: string;
  required: boolean;
  section: "company" | "contact";
  type: PreviewFieldType;
  value?: string;
};

type RegistrationFormPreviewPanelProps = {
  appearanceSettings: FormAppearanceSettings;
  ctaButton: string;
  formName: string;
  isDraggingPaletteField: boolean;
  onDropQuestionField: (targetId: string) => void;
  onEndDraggingQuestionField: () => void;
  onDropPaletteField: () => void;
  onStartDraggingQuestionField: (id: string) => void;
  questions: unknown[];
  subTitle: string;
  submitMessage: string;
  title: string;
};

// Field mặc định để preview vẫn có nội dung khi form chưa cấu hình field thật.
const DEFAULT_PREVIEW_FIELDS: PreviewField[] = [
  {
    id: "company-name",
    label: "Company name",
    placeholder: "Enter",
    required: false,
    section: "company",
    type: "text",
  },
  {
    id: "company-email",
    label: "Email",
    placeholder: "Enter",
    required: true,
    section: "company",
    type: "email",
  },
  {
    id: "company-address",
    label: "Address",
    placeholder: "Enter",
    required: false,
    section: "company",
    type: "text",
  },
  {
    id: "company-country",
    label: "Country",
    placeholder: "Enter",
    required: false,
    section: "company",
    type: "select",
  },
  {
    id: "company-tax-id",
    label: "Tax ID",
    placeholder: "Enter",
    required: false,
    section: "company",
    type: "text",
  },
  {
    id: "company-business-type",
    label: "Business type",
    placeholder: "Enter",
    required: false,
    section: "company",
    type: "text",
  },
  {
    id: "contact-first-name",
    label: "First name",
    placeholder: "Enter",
    required: true,
    section: "contact",
    type: "text",
  },
  {
    id: "contact-last-name",
    label: "Last name",
    placeholder: "Enter",
    required: true,
    section: "contact",
    type: "text",
  },
  {
    id: "contact-phone-number",
    label: "Phone number",
    placeholder: "Enter",
    required: false,
    section: "contact",
    type: "tel",
  },
];

// Kiểm tra dữ liệu có phải object thuần để đọc field an toàn từ JSON động.
function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

// Chuẩn hóa một question động từ DB thành field preview có label, type và section rõ ràng.
function toPreviewField(question: unknown, index: number): PreviewField | null {
  if (!isRecord(question)) {
    return null;
  }

  const label =
    (typeof question.label === "string" && question.label.trim()) ||
    (typeof question.name === "string" && question.name.trim()) ||
    `Field ${index + 1}`;

  const normalizedLabel = label.toLowerCase();
  const rawType =
    typeof question.type === "string"
      ? question.type.toLowerCase()
      : typeof question.fieldType === "string"
        ? question.fieldType.toLowerCase()
        : "";

  const placeholder =
    typeof question.placeholder === "string" && question.placeholder.trim()
      ? question.placeholder
      : typeof question.defaultValue === "string" && question.defaultValue.trim()
        ? question.defaultValue
        : typeof question.value === "string" && question.value.trim()
          ? question.value
          : "Enter";

  const required = Boolean(question.required);
  const section =
    normalizedLabel.includes("first name") ||
    normalizedLabel.includes("last name") ||
    normalizedLabel.includes("phone")
      ? "contact"
      : "company";

  const type: PreviewFieldType =
    rawType.includes("email") || normalizedLabel.includes("email")
      ? "email"
      : rawType.includes("phone") || normalizedLabel.includes("phone")
        ? "tel"
        : rawType.includes("textarea") || normalizedLabel.includes("text response")
          ? "textarea"
          : rawType.includes("select") ||
              rawType.includes("dropdown") ||
              normalizedLabel.includes("country")
            ? "select"
            : "text";

  return {
    id:
      (typeof question.id === "string" && question.id.trim()) ||
      `${section}-${index}`,
    label,
    placeholder,
    required,
    section,
    type,
    value:
      typeof question.defaultValue === "string" && question.defaultValue.trim()
        ? question.defaultValue
        : typeof question.value === "string" && question.value.trim()
          ? question.value
          : undefined,
  };
}

// Trả về danh sách field preview; fallback về field mặc định nếu form chưa có dữ liệu.
function getPreviewFields(questions: unknown[]) {
  const normalizedFields = questions
    .map((question, index) => toPreviewField(question, index))
    .filter((field): field is PreviewField => field !== null);

  return normalizedFields.length > 0 ? normalizedFields : DEFAULT_PREVIEW_FIELDS;
}

// Render control readonly tương ứng với type để merchant xem trước form đăng ký.
function renderPreviewControl(field: PreviewField) {
  if (field.type === "select") {
    return (
      <select className={styles.previewInput} disabled value={field.value ?? ""}>
        <option value="">{field.placeholder ?? "Enter"}</option>
      </select>
    );
  }

  if (field.type === "textarea") {
    return (
      <textarea
        className={styles.previewTextarea}
        disabled
        placeholder={field.placeholder ?? "Enter"}
        value={field.value ?? ""}
        readOnly
      />
    );
  }

  return (
    <input
      className={styles.previewInput}
      disabled
      placeholder={field.placeholder ?? "Enter"}
      type={field.type}
      value={field.value ?? ""}
      readOnly
    />
  );
}

// Panel preview bên phải, vừa hiển thị giao diện form vừa là drop target cho kéo thả field.
export function RegistrationFormPreviewPanel({
  appearanceSettings,
  ctaButton,
  formName,
  isDraggingPaletteField,
  onDropQuestionField,
  onEndDraggingQuestionField,
  onDropPaletteField,
  onStartDraggingQuestionField,
  questions,
  subTitle,
  submitMessage,
  title,
}: RegistrationFormPreviewPanelProps) {
  // Tách field theo nhóm để preview bám sát luồng đăng ký B2B: company trước, contact sau.
  const previewFields = getPreviewFields(questions);
  const companyFields = previewFields.filter((field) => field.section === "company");
  const contactFields = previewFields.filter((field) => field.section === "contact");

  return (
    <aside className={`${styles.panel} ${styles.previewPanel}`}>
      <div
        className={`${styles.previewCard} ${
          isDraggingPaletteField ? styles.previewDropTarget : ""
        }`}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          onDropPaletteField();
        }}
      >
        {appearanceSettings.header.visible ? (
          <div style={{ textAlign: appearanceSettings.header.alignment }}>
            <h3 className={styles.previewTitle}>{title || formName}</h3>
            <p className={styles.previewSubtitle}>{subTitle}</p>
          </div>
        ) : null}

        {isDraggingPaletteField ? (
          <div className={styles.dropHint}>Drop field here to add it to the form</div>
        ) : null}

        <section className={styles.previewSection}>
          <h4 className={styles.previewSectionTitle}>Company information</h4>
          <div className={styles.previewFields}>
            {companyFields.map((field) => (
              <div
                key={field.id}
                className={styles.previewField}
                draggable
                onDragEnd={onEndDraggingQuestionField}
                onDragOver={(event) => event.preventDefault()}
                onDragStart={() => onStartDraggingQuestionField(field.id)}
                onDrop={(event) => {
                  event.preventDefault();
                  onDropQuestionField(field.id);
                }}
              >
                <label className={styles.previewFieldLabel}>
                  {field.label}
                  {field.required ? (
                    <span className={styles.requiredMark}>*</span>
                  ) : null}
                </label>
                {renderPreviewControl(field)}
              </div>
            ))}
          </div>
        </section>

        <section className={styles.previewSection}>
          <h4 className={styles.previewSectionTitle}>Contact information</h4>
          <div className={styles.previewFields}>
            {contactFields.map((field) => (
              <div
                key={field.id}
                className={styles.previewField}
                draggable
                onDragEnd={onEndDraggingQuestionField}
                onDragOver={(event) => event.preventDefault()}
                onDragStart={() => onStartDraggingQuestionField(field.id)}
                onDrop={(event) => {
                  event.preventDefault();
                  onDropQuestionField(field.id);
                }}
              >
                <label className={styles.previewFieldLabel}>
                  {field.label}
                  {field.required ? (
                    <span className={styles.requiredMark}>*</span>
                  ) : null}
                </label>
                {renderPreviewControl(field)}
              </div>
            ))}
          </div>
        </section>

        {appearanceSettings.footer.visible ? (
          <div
            className={styles.previewFooter}
            style={{ textAlign: appearanceSettings.footer.alignment }}
          >
            {submitMessage ? (
              <p className={styles.previewFooterDescription}>{submitMessage}</p>
            ) : null}
            <button type="button" className={styles.plainButton}>
              {ctaButton}
            </button>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
