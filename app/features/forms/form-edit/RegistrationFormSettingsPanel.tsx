// File này render sidebar Settings/Element của form editor, gồm cấu hình form,
// danh sách element có thể edit và palette field để kéo vào preview.
import type {
  RegistrationFormEditorData,
  RegistrationFormEditorErrors,
} from "~/types/form.types";

import type {
  EditorTab,
  PaletteFieldItem,
  QuestionRow,
  SelectedElement,
} from "./registration-form-editor.types";
import { REGISTRATION_FORM_PALETTE_FIELDS } from "./registration-form-editor-fallback.utils";
import styles from "./registration-form-editor.module.css";

type Option = {
  description?: string;
  label: string;
  value: string;
};

// Props điều khiển toàn bộ panel settings và danh sách element bên trái.
type RegistrationFormSettingsPanelProps = {
  activeTab: EditorTab;
  approval: RegistrationFormEditorData["approval"];
  autoTag: boolean;
  customerTags: string;
  errors?: RegistrationFormEditorErrors;
  exemptTax: boolean;
  form: RegistrationFormEditorData;
  formName: string;
  formUrl: string;
  handle: string;
  isDraggingQuestionField: boolean;
  isHandleLocked: boolean;
  onDropQuestionFieldToRemove: () => void;
  onSelectElement: (element: Exclude<SelectedElement, null>) => void;
  onSelectElementTab: () => void;
  onSelectSettingsTab: () => void;
  onStartDraggingPaletteField: (field: PaletteFieldItem) => void;
  onStopDraggingPaletteField: () => void;
  onSetApproval: (value: RegistrationFormEditorData["approval"]) => void;
  onSetAutoTag: (value: boolean) => void;
  onSetCustomerTags: (value: string) => void;
  onSetExemptTax: (value: boolean) => void;
  onSetFormName: (value: string) => void;
  onSetHandle: (value: string) => void;
  onSetStatus: (value: RegistrationFormEditorData["status"]) => void;
  onSetSubmitMessage: (value: string) => void;
  questionRows: QuestionRow[];
  shouldShowHandleWarning: boolean;
  status: RegistrationFormEditorData["status"];
  submitMessage: string;
};

// Tùy chọn approval bám theo luồng B2B: merchant duyệt tay hoặc tự động duyệt.
const APPROVAL_OPTIONS = [
  {
    label: "Manual",
    value: "MANUAL",
    description: "Review before decision",
  },
  {
    label: "Auto",
    value: "AUTO",
    description: "Approved instantly upon registration",
  },
] as const satisfies ReadonlyArray<Option>;

// Hiển thị lỗi validation cạnh field tương ứng.
function FieldError({ error }: { error?: string }) {
  return error ? <p className={styles.errorText}>{error}</p> : null;
}

// Tiêu đề section dùng lại trong các nhóm settings.
function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className={styles.sectionTitle}>{children}</h2>;
}

// Switch custom trong thiết kế editor, vẫn giữ input checkbox thật cho accessibility.
function ToggleSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={styles.switchRow}>
      <input
        checked={checked}
        className={styles.switchInput}
        type="checkbox"
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <span className={styles.switchTrack} aria-hidden="true">
        <span className={styles.switchThumb} />
      </span>
      <span>{label}</span>
    </label>
  );
}

// Panel trái quản lý settings form và danh sách element/palette để kéo thả.
export function RegistrationFormSettingsPanel({
  activeTab,
  approval,
  autoTag,
  customerTags,
  errors,
  exemptTax,
  form,
  formName,
  formUrl,
  handle,
  isDraggingQuestionField,
  isHandleLocked,
  onDropQuestionFieldToRemove,
  onSelectElement,
  onSelectElementTab,
  onSelectSettingsTab,
  onStartDraggingPaletteField,
  onStopDraggingPaletteField,
  onSetApproval,
  onSetAutoTag,
  onSetCustomerTags,
  onSetExemptTax,
  onSetFormName,
  onSetHandle,
  onSetStatus,
  onSetSubmitMessage,
  questionRows,
  shouldShowHandleWarning,
  status,
  submitMessage,
}: RegistrationFormSettingsPanelProps) {
  return (
    <aside
      className={`${styles.panel} ${styles.leftPanel} ${
        isDraggingQuestionField ? styles.leftPanelRemoveTarget : ""
      }`}
      // Khi kéo field từ preview về sidebar, xem toàn bộ sidebar là vùng xóa
      // để merchant không cần thả đúng vào một điểm nhỏ.
      onDragOver={(event) => {
        if (isDraggingQuestionField) {
          event.preventDefault();
        }
      }}
      onDrop={(event) => {
        if (!isDraggingQuestionField) {
          return;
        }

        event.preventDefault();
        onDropQuestionFieldToRemove();
      }}
    >
      <div className={styles.tabs}>
        <button
          type="button"
          aria-pressed={activeTab === "settings"}
          className={styles.tabButton}
          onClick={onSelectSettingsTab}
        >
          Settings
        </button>
        <button
          type="button"
          aria-pressed={activeTab === "element"}
          className={styles.tabButton}
          onClick={onSelectElementTab}
        >
          Element
        </button>
      </div>

      {activeTab === "settings" ? (
        <div className={styles.sectionStack}>
          <input name="formName" type="hidden" value={formName} />
          <input name="handle" type="hidden" value={handle} />
          <input name="status" type="hidden" value={status} />
          <input name="published" type="hidden" value={String(form.published)} />
          <input name="template" type="hidden" value={form.template} />
          <input name="approval" type="hidden" value={approval} />
          <input name="autoTag" type="hidden" value={String(autoTag)} />
          <input name="exemptTax" type="hidden" value={String(exemptTax)} />
          <input name="customerTags" type="hidden" value={customerTags} />
          <input name="submitMessage" type="hidden" value={submitMessage} />

          <section className={styles.sectionStack}>
            <SectionTitle>General information</SectionTitle>
            <label className={styles.fieldLabel}>
              Form name
              <input
                value={formName}
                onChange={(event) => onSetFormName(event.currentTarget.value)}
              />
              <FieldError error={errors?.formName} />
            </label>

            <div className={styles.urlFieldGroup}>
              <div className={styles.urlLabelRow}>
                <span className={styles.fieldLabelTitle}>Registration form URL</span>
                <button type="button" className={styles.copyIconButton}>
                  Copy
                </button>
              </div>
              <input
                className={styles.readonlyInput}
                readOnly={isHandleLocked}
                value={formUrl}
                onChange={(event) => onSetHandle(event.currentTarget.value)}
              />
              <FieldError error={errors?.handle} />
              {shouldShowHandleWarning ? (
                <div className={styles.warningBox}>
                  Changing the Registration form URL will make the previously
                  shared URL inaccessible.
                </div>
              ) : null}
            </div>

            <div className={styles.toggleRow}>
              <span className={styles.fieldLabelTitle}>Status</span>
              <ToggleSwitch
                checked={status === "ACTIVE"}
                label={status === "ACTIVE" ? "Active" : "Inactive"}
                onChange={(checked) => onSetStatus(checked ? "ACTIVE" : "INACTIVE")}
              />
            </div>
          </section>

          <section className={styles.sectionStack}>
            <SectionTitle>Customer setting</SectionTitle>
            <div className={styles.fieldGroup}>
              <span className={styles.fieldLabelTitle}>Registration approval</span>
              <div className={styles.radioGroup}>
                {APPROVAL_OPTIONS.map((option) => (
                  <label key={option.value} className={styles.choiceLabel}>
                    <div className={styles.choiceHeading}>
                      <input
                        checked={approval === option.value}
                        className={styles.choiceRadio}
                        name="approvalChoice"
                        type="radio"
                        onChange={() =>
                          onSetApproval(
                            option.value as RegistrationFormEditorData["approval"],
                          )
                        }
                      />
                      <span className={styles.choiceTitle}>{option.label}</span>
                    </div>
                    {option.description ? (
                      <div className={styles.choiceDescription}>
                        {option.description}
                      </div>
                    ) : null}
                  </label>
                ))}
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.toggleRow}>
                <span className={styles.fieldLabelTitle}>Auto tag customers</span>
                <ToggleSwitch
                  checked={autoTag}
                  label={autoTag ? "On" : "Off"}
                  onChange={onSetAutoTag}
                />
              </div>
              <input
                disabled={!autoTag}
                placeholder="B2B"
                value={customerTags}
                onChange={(event) => onSetCustomerTags(event.currentTarget.value)}
              />
            </div>

            <div className={styles.toggleRow}>
              <span className={styles.fieldLabelTitle}>
                Auto exempt tax to approved customers
              </span>
              <ToggleSwitch
                checked={exemptTax}
                label={exemptTax ? "On" : "Off"}
                onChange={onSetExemptTax}
              />
            </div>
          </section>

          <section className={styles.sectionStack}>
            <SectionTitle>Form setting</SectionTitle>
            <label className={styles.fieldLabel}>
              Submission message
              <textarea
                value={submitMessage}
                onChange={(event) => onSetSubmitMessage(event.currentTarget.value)}
              />
              <FieldError error={errors?.submitMessage} />
            </label>
            <label className={styles.fieldLabel}>
              After submission redirect customers to
              <input placeholder="Not configured" readOnly value="" />
            </label>
          </section>
        </div>
      ) : (
        <nav aria-label="Form elements" className={styles.elementNav}>
          {[
            { label: "Header", element: { type: "header" } as const },
            { label: "Footer", element: { type: "footer" } as const },
          ].map((item) => (
            <div key={item.label} className={styles.elementRow}>
              <span>{item.label}</span>
              <button
                type="button"
                className={styles.rowButton}
                onClick={() => onSelectElement(item.element)}
              >
                Edit
              </button>
            </div>
          ))}

          <div className={styles.elementList}>
            {questionRows.length === 0 ? (
              <p>No fields configured.</p>
            ) : (
              questionRows.map((question) => (
                <div
                  key={question.id}
                  className={styles.staticElement}
                  draggable
                  onDragEnd={onStopDraggingPaletteField}
                  onDragStart={() =>
                    onStartDraggingPaletteField({
                      label: question.label,
                      type: question.type,
                    })
                  }
                >
                  <span>{question.label}</span>
                </div>
              ))
            )}
          </div>

          {REGISTRATION_FORM_PALETTE_FIELDS.map((field) => (
            <div
              key={field.type}
              className={styles.staticElement}
              draggable
              onDragEnd={onStopDraggingPaletteField}
              onDragStart={() => onStartDraggingPaletteField(field)}
            >
              <span>{field.label}</span>
            </div>
          ))}
        </nav>
      )}
    </aside>
  );
}
