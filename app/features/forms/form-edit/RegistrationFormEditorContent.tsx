// File này quản lý state chính của form editor, điều phối sidebar, preview,
// selected element panel và submit toàn bộ dữ liệu qua save flow hiện tại.
import { useEffect, useMemo, useRef, useState } from "react";
import { SaveBar } from "@shopify/app-bridge-react";
import { Form, useNavigate } from "react-router";

import type {
  FormAppearanceSettings,
  RegistrationFormEditorData,
  RegistrationFormEditorErrors,
} from "~/types/form.types";

import {
  createRegistrationFormEditorTestQuestion,
  getRegistrationFormEditorFallbackQuestions,
  shouldUseRegistrationFormEditorFallback,
} from "./registration-form-editor-fallback.utils";
import { RegistrationFormPreviewPanel } from "./RegistrationFormPreviewPanel";
import { RegistrationFormSelectedElementPanel } from "./RegistrationFormSelectedElementPanel";
import { RegistrationFormSettingsPanel } from "./RegistrationFormSettingsPanel";
import {
  type EditorTab,
  type PaletteFieldItem,
  type SelectedElement,
} from "./registration-form-editor.types";
import {
  getQuestionById,
  getQuestionId,
  getQuestionLabel,
  getQuestionType,
  toJsonText,
  toOtherAppearanceSettings,
} from "./registration-form-editor.utils";
import styles from "./registration-form-editor.module.css";

type RegistrationFormEditorContentProps = {
  closePath?: string;
  form: RegistrationFormEditorData;
  errors?: RegistrationFormEditorErrors;
  isSubmitting: boolean;
  onClose?: () => void;
  showStickySaveBar?: boolean;
  showSaveBar?: boolean;
};

// Các field ẩn cần submit để action nhận đủ payload ngay cả khi UI đang ở tab khác.
type HiddenFormFieldsProps = {
  activeTab: EditorTab;
  appearanceSettings: FormAppearanceSettings;
  approval: RegistrationFormEditorData["approval"];
  autoTag: boolean;
  ctaButton: string;
  customerTags: string;
  exemptTax: boolean;
  form: RegistrationFormEditorData;
  formName: string;
  handle: string;
  isFooterSelected: boolean;
  isHeaderSelected: boolean;
  otherAppearanceSettings: Record<string, unknown>;
  previousButton: string;
  nextButton: string;
  questionsText: string;
  status: RegistrationFormEditorData["status"];
  subTitle: string;
  submitMessage: string;
  title: string;
};

// Input ẩn dạng controlled để submit giá trị hiện tại của editor.
function HiddenField({ name, value }: { name: string; value: string }) {
  return <input name={name} value={value} readOnly />;
}

// Gom toàn bộ dữ liệu editor thành form fields để route action xử lý như một HTML form chuẩn.
function HiddenFormFields({
  activeTab,
  appearanceSettings,
  approval,
  autoTag,
  ctaButton,
  customerTags,
  exemptTax,
  form,
  formName,
  handle,
  isFooterSelected,
  isHeaderSelected,
  otherAppearanceSettings,
  previousButton,
  nextButton,
  questionsText,
  status,
  subTitle,
  submitMessage,
  title,
}: HiddenFormFieldsProps) {
  return (
    <section className={styles.hiddenFields}>
      {activeTab !== "settings" ? (
        <>
          <HiddenField name="formName" value={formName} />
          <HiddenField name="handle" value={handle} />
          <HiddenField name="status" value={status} />
          <HiddenField name="published" value={String(form.published)} />
          <HiddenField name="template" value={form.template} />
          <HiddenField name="approval" value={approval} />
          <HiddenField name="exemptTax" value={String(exemptTax)} />
          <HiddenField name="autoTag" value={String(autoTag)} />
          <HiddenField name="customerTags" value={customerTags} />
          <textarea name="submitMessage" value={submitMessage} readOnly />
        </>
      ) : null}

      {!isHeaderSelected ? (
        <>
          <HiddenField name="title" value={title} />
          <HiddenField name="subTitle" value={subTitle} />
          <HiddenField
            name="headerVisible"
            value={String(appearanceSettings.header.visible)}
          />
          <HiddenField
            name="headerAlignment"
            value={appearanceSettings.header.alignment}
          />
        </>
      ) : null}

      {!isFooterSelected ? (
        <>
          <HiddenField name="ctaButton" value={ctaButton} />
          <HiddenField name="previousButton" value={previousButton} />
          <HiddenField name="nextButton" value={nextButton} />
          <HiddenField
            name="footerVisible"
            value={String(appearanceSettings.footer.visible)}
          />
          <HiddenField
            name="footerAlignment"
            value={appearanceSettings.footer.alignment}
          />
        </>
      ) : null}

      <textarea name="questions" value={questionsText} readOnly />
      <textarea name="rules" value={toJsonText(form.rules)} readOnly />
      <textarea
        name="appearanceSettings"
        value={toJsonText(otherAppearanceSettings)}
        readOnly
      />
    </section>
  );
}

// Component chính của form editor: quản lý state chỉnh sửa, save bar, drag/drop và preview.
export function RegistrationFormEditorContent({
  closePath,
  form,
  errors,
  isSubmitting,
  onClose,
  showStickySaveBar = false,
  showSaveBar = true,
}: RegistrationFormEditorContentProps) {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);

  // State điều hướng UI: tab trái đang mở và element đang được chọn để edit.
  const [activeTab, setActiveTab] = useState<EditorTab>("settings");
  const [selectedElement, setSelectedElement] = useState<SelectedElement>(null);

  // State dữ liệu nghiệp vụ của form, khởi tạo từ loader data và submit qua action.
  const [formName, setFormName] = useState(form.formName);
  const [handle, setHandle] = useState(form.handle);
  const [status, setStatus] = useState(form.status);
  const [approval, setApproval] = useState(form.approval);
  const [autoTag, setAutoTag] = useState(form.autoTag);
  const [exemptTax, setExemptTax] = useState(form.exemptTax);
  const [customerTags, setCustomerTags] = useState(form.customerTags.join(", "));
  const [submitMessage, setSubmitMessage] = useState(form.submitMessage);
  const [title, setTitle] = useState(form.title);
  const [subTitle, setSubTitle] = useState(form.subTitle);
  const [ctaButton, setCtaButton] = useState(form.ctaButton);
  const [previousButton, setPreviousButton] = useState(form.previousButton);
  const [nextButton, setNextButton] = useState(form.nextButton);
  const [questions, setQuestions] = useState(form.questions);
  const [appearanceSettings, setAppearanceSettings] = useState(
    form.appearanceSettings,
  );

  // State hỗ trợ fallback dev, JSON editor và thao tác kéo thả field.
  const [fallbackQuestions, setFallbackQuestions] = useState<unknown[]>([]);
  const [fieldDraftText, setFieldDraftText] = useState("");
  const [draggingPaletteField, setDraggingPaletteField] =
    useState<PaletteFieldItem | null>(null);
  const [draggingQuestionId, setDraggingQuestionId] = useState<string | null>(
    null,
  );

  const otherAppearanceSettings = toOtherAppearanceSettings(appearanceSettings);
  const hasPublishedUrl = form.published;
  const shouldUseFallbackQuestions =
    shouldUseRegistrationFormEditorFallback(questions);
  const displayQuestions = shouldUseFallbackQuestions
    ? fallbackQuestions
    : questions;
  const questionsText = toJsonText(displayQuestions);

  // Handle chỉ được tự sinh khi form chưa published để tránh làm gãy URL đã chia sẻ.
  const isHandleLocked = !hasPublishedUrl;
  const formUrl = `https://www.myshopify.com/pages/${handle}`;
  const hasSelectedElement = selectedElement !== null;
  const isHeaderSelected = selectedElement?.type === "header";
  const isFooterSelected = selectedElement?.type === "footer";

  const questionRows = displayQuestions.map((question, index) => ({
    id: getQuestionId(question, index),
    label: getQuestionLabel(question, index),
    type: getQuestionType(question),
  }));

  const selectedQuestion =
    selectedElement?.type === "field"
      ? getQuestionById(displayQuestions, selectedElement.id)
      : null;

  const selectedQuestionLabel =
    selectedElement?.type === "field"
      ? getQuestionLabel(
          selectedQuestion,
          displayQuestions.findIndex(
            (question, index) =>
              getQuestionId(question, index) === selectedElement.id,
          ),
        )
      : "";

  const initialFallbackQuestions = useMemo(
    () =>
      shouldUseRegistrationFormEditorFallback(form.questions)
        ? getRegistrationFormEditorFallbackQuestions()
        : [],
    [form.questions],
  );

  // Xác định editor có thay đổi chưa để bật SaveBar và chặn submit thừa.
  const isDirty =
    formName !== form.formName ||
    handle !== form.handle ||
    status !== form.status ||
    approval !== form.approval ||
    autoTag !== form.autoTag ||
    exemptTax !== form.exemptTax ||
    customerTags !== form.customerTags.join(", ") ||
    submitMessage !== form.submitMessage ||
    title !== form.title ||
    subTitle !== form.subTitle ||
    ctaButton !== form.ctaButton ||
    previousButton !== form.previousButton ||
    nextButton !== form.nextButton ||
    toJsonText(appearanceSettings) !== toJsonText(form.appearanceSettings) ||
    toJsonText(questions) !== toJsonText(form.questions) ||
    toJsonText(fallbackQuestions) !== toJsonText(initialFallbackQuestions);

  // Đồng bộ lại local state khi loader/action trả về form mới.
  useEffect(() => {
    setFormName(form.formName);
    setHandle(form.handle);
    setStatus(form.status);
    setApproval(form.approval);
    setAutoTag(form.autoTag);
    setExemptTax(form.exemptTax);
    setCustomerTags(form.customerTags.join(", "));
    setSubmitMessage(form.submitMessage);
    setTitle(form.title);
    setSubTitle(form.subTitle);
    setCtaButton(form.ctaButton);
    setPreviousButton(form.previousButton);
    setNextButton(form.nextButton);
    setQuestions(form.questions);
    setAppearanceSettings(form.appearanceSettings);
    setFallbackQuestions(
      shouldUseRegistrationFormEditorFallback(form.questions)
        ? getRegistrationFormEditorFallbackQuestions()
        : [],
    );
  }, [
    form.approval,
    form.autoTag,
    form.ctaButton,
    form.customerTags,
    form.exemptTax,
    form.formName,
    form.handle,
    form.nextButton,
    form.previousButton,
    form.questions,
    form.status,
    form.subTitle,
    form.submitMessage,
    form.title,
    form.appearanceSettings,
  ]);

  // Cập nhật visibility của header trong appearance settings mà vẫn giữ các cấu hình khác.
  const handleSetHeaderVisible = (visible: boolean) => {
    setAppearanceSettings((current) => ({
      ...current,
      header: {
        ...current.header,
        visible,
      },
    }));
  };

  // Cập nhật alignment của header trong appearance settings.
  const handleSetHeaderAlignment = (alignment: FormAppearanceSettings["header"]["alignment"]) => {
    setAppearanceSettings((current) => ({
      ...current,
      header: {
        ...current.header,
        alignment,
      },
    }));
  };

  // Cập nhật visibility của footer trong appearance settings mà vẫn giữ các cấu hình khác.
  const handleSetFooterVisible = (visible: boolean) => {
    setAppearanceSettings((current) => ({
      ...current,
      footer: {
        ...current.footer,
        visible,
      },
    }));
  };

  // Cập nhật alignment của footer trong appearance settings.
  const handleSetFooterAlignment = (alignment: FormAppearanceSettings["footer"]["alignment"]) => {
    setAppearanceSettings((current) => ({
      ...current,
      footer: {
        ...current.footer,
        alignment,
      },
    }));
  };

  // Đổi tên form và tự sinh handle khi URL chưa bị khóa bởi trạng thái published.
  const handleFormNameChange = (value: string) => {
    setFormName(value);

    if (isHandleLocked) {
      setHandle(
        value
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || "registration-form",
      );
    }
  };

  // Chuẩn hóa URL/handle merchant nhập về slug storefront hợp lệ.
  const handleUrlChange = (value: string) => {
    const trimmedValue = value.trim();
    const nextHandle = trimmedValue
      .replace(/^https?:\/\/[^/]+\/pages\//i, "")
      .replace(/^\/?pages\//i, "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    setHandle(nextHandle || "registration-form");
  };

  // Khi chọn một field động, nạp JSON hiện tại vào textarea để merchant chỉnh trực tiếp.
  useEffect(() => {
    if (selectedElement?.type !== "field") {
      setFieldDraftText("");
      return;
    }

    const question = getQuestionById(displayQuestions, selectedElement.id);
    setFieldDraftText(toJsonText(question ?? {}));
  }, [displayQuestions, selectedElement]);

  // Chuyển về tab settings và bỏ chọn element đang edit.
  const handleSelectSettingsTab = () => {
    setActiveTab("settings");
    setSelectedElement(null);
  };

  // Chuyển sang tab element để chọn header/footer/field.
  const handleSelectElementTab = () => {
    setActiveTab("element");
    setSelectedElement(null);
  };

  // Cập nhật JSON field đang chọn; nếu JSON chưa hợp lệ thì giữ questions hợp lệ gần nhất.
  const handleFieldDraftChange = (value: string) => {
    setFieldDraftText(value);

    if (selectedElement?.type !== "field") {
      return;
    }

    try {
      const parsed = JSON.parse(value) as unknown;

      if (shouldUseFallbackQuestions) {
        setFallbackQuestions((currentQuestions) =>
          currentQuestions.map((question, index) =>
            getQuestionId(question, index) === selectedElement.id
              ? parsed
              : question,
          ),
        );
        return;
      }

      setQuestions((currentQuestions) =>
        currentQuestions.map((question, index) =>
          getQuestionId(question, index) === selectedElement.id
            ? parsed
            : question,
        ),
      );
    } catch {
      // Giữ questions hợp lệ gần nhất trong lúc merchant đang nhập JSON chưa hợp lệ.
    }
  };

  // Bắt đầu kéo một field từ palette hoặc danh sách element.
  const handleStartDraggingPaletteField = (field: PaletteFieldItem) => {
    setDraggingPaletteField(field);
  };

  // Kết thúc thao tác kéo palette field.
  const handleStopDraggingPaletteField = () => {
    setDraggingPaletteField(null);
  };

  // Thả palette field vào preview để tạo question mới.
  const handleDropPaletteField = () => {
    if (!draggingPaletteField) {
      return;
    }

    const nextQuestion = createRegistrationFormEditorTestQuestion(
      draggingPaletteField,
      `field-${Date.now()}`,
    );

    if (shouldUseFallbackQuestions) {
      setFallbackQuestions((currentQuestions) => [
        ...currentQuestions,
        nextQuestion,
      ]);
    } else {
      setQuestions((currentQuestions) => [...currentQuestions, nextQuestion]);
    }

    setSelectedElement(null);
    setFieldDraftText("");
    setDraggingPaletteField(null);
  };

  // Sắp xếp lại questions khi merchant kéo một field đang có sang vị trí khác.
  const reorderQuestions = (items: unknown[], targetId: string) => {
    if (!draggingQuestionId || draggingQuestionId === targetId) {
      return items;
    }

    const sourceIndex = items.findIndex(
      (question, index) => getQuestionId(question, index) === draggingQuestionId,
    );
    const targetIndex = items.findIndex(
      (question, index) => getQuestionId(question, index) === targetId,
    );

    if (sourceIndex < 0 || targetIndex < 0) {
      return items;
    }

    const nextItems = [...items];
    const [movedQuestion] = nextItems.splice(sourceIndex, 1);
    nextItems.splice(targetIndex, 0, movedQuestion);
    return nextItems;
  };

  // Ghi nhận question đang được kéo trong preview.
  const handleStartDraggingQuestionField = (id: string) => {
    setDraggingQuestionId(id);
  };

  // Thả question đang kéo vào vị trí field đích.
  const handleDropQuestionField = (targetId: string) => {
    if (!draggingQuestionId) {
      return;
    }

    if (shouldUseFallbackQuestions) {
      setFallbackQuestions((currentQuestions) =>
        reorderQuestions(currentQuestions, targetId),
      );
    } else {
      setQuestions((currentQuestions) => reorderQuestions(currentQuestions, targetId));
    }

    setDraggingQuestionId(null);
  };

  // Dọn state drag khi thao tác kéo question kết thúc.
  // Xóa field đang kéo khỏi đúng nguồn questions đang render,
  // đồng thời giữ nguyên save flow hiện tại qua questionsText.
  const handleRemoveDraggedQuestionField = () => {
    if (!draggingQuestionId) {
      return;
    }

    if (shouldUseFallbackQuestions) {
      setFallbackQuestions((currentQuestions) =>
        currentQuestions.filter(
          (question, index) =>
            getQuestionId(question, index) !== draggingQuestionId,
        ),
      );
    } else {
      setQuestions((currentQuestions) =>
        currentQuestions.filter(
          (question, index) =>
            getQuestionId(question, index) !== draggingQuestionId,
        ),
      );
    }

    if (
      selectedElement?.type === "field" &&
      selectedElement.id === draggingQuestionId
    ) {
      setSelectedElement(null);
      setFieldDraftText("");
    }

    setDraggingQuestionId(null);
  };

  const handleEndDraggingQuestionField = () => {
    setDraggingQuestionId(null);
  };

  // Khôi phục toàn bộ editor về dữ liệu ban đầu từ loader.
  const handleDiscardChanges = () => {
    setActiveTab("settings");
    setSelectedElement(null);
    setFormName(form.formName);
    setHandle(form.handle);
    setStatus(form.status);
    setApproval(form.approval);
    setAutoTag(form.autoTag);
    setExemptTax(form.exemptTax);
    setCustomerTags(form.customerTags.join(", "));
    setSubmitMessage(form.submitMessage);
    setTitle(form.title);
    setSubTitle(form.subTitle);
    setCtaButton(form.ctaButton);
    setPreviousButton(form.previousButton);
    setNextButton(form.nextButton);
    setAppearanceSettings(form.appearanceSettings);
    setQuestions(form.questions);
    setFallbackQuestions(initialFallbackQuestions);
    setFieldDraftText("");
  };

  // Submit form hiện tại để route action lưu thay đổi.
  const handleSaveChanges = () => {
    formRef.current?.requestSubmit();
  };

  // Đóng editor bằng callback custom hoặc điều hướng về closePath.
  const handleClose = () => {
    if (onClose) {
      onClose();
      return;
    }

    if (closePath) {
      navigate(closePath);
    }
  };

  return (
    <>
      {showSaveBar ? (
        <SaveBar id="registration-form-editor-save-bar" open={isDirty}>
          <button
            variant="primary"
            disabled={isSubmitting}
            loading={isSubmitting}
            onClick={handleSaveChanges}
          >
            Save
          </button>
          <button disabled={isSubmitting} onClick={handleDiscardChanges}>
            Discard
          </button>
        </SaveBar>
      ) : null}

      <Form method="post" ref={formRef}>
        <div className={styles.editorShell}>
          <div className={styles.editorFrame}>
            <div className={styles.topBar}>
              <div className={styles.topBarTitle}>
                <span aria-hidden="true">Edit</span>
                <strong>Edit form</strong>
              </div>
              <s-button
                accessibilityLabel="Close editor"
                icon="x"
                variant="tertiary"
                onClick={handleClose}
              />
            </div>

            {showStickySaveBar && isDirty ? (
              <div className={styles.stickySaveBar}>
                <div className={styles.stickySaveBarContent}>
                  <s-text>You have unsaved changes</s-text>
                  <div className={styles.stickySaveBarActions}>
                    <s-button
                      variant="secondary"
                      disabled={isSubmitting ? true : undefined}
                      onClick={handleDiscardChanges}
                    >
                      Discard
                    </s-button>
                    <s-button
                      variant="primary"
                      disabled={isSubmitting ? true : undefined}
                      loading={isSubmitting ? true : undefined}
                      onClick={handleSaveChanges}
                    >
                      Save
                    </s-button>
                  </div>
                </div>
              </div>
            ) : null}

            <div className={styles.editorBody}>
              <div
                className={`${styles.editorGrid} ${
                  hasSelectedElement
                    ? styles.editorGridThreeColumn
                    : styles.editorGridTwoColumn
                }`}
              >
                <RegistrationFormSettingsPanel
                  activeTab={activeTab}
                  approval={approval}
                  autoTag={autoTag}
                  customerTags={customerTags}
                  errors={errors}
                  exemptTax={exemptTax}
                  form={form}
                  formName={formName}
                  formUrl={formUrl}
                  handle={handle}
                  isDraggingQuestionField={draggingQuestionId !== null}
                  isHandleLocked={isHandleLocked}
                  onDropQuestionFieldToRemove={handleRemoveDraggedQuestionField}
                  onSelectElement={setSelectedElement}
                  onSelectElementTab={handleSelectElementTab}
                  onSelectSettingsTab={handleSelectSettingsTab}
                  onStartDraggingPaletteField={handleStartDraggingPaletteField}
                  onStopDraggingPaletteField={handleStopDraggingPaletteField}
                  onSetApproval={setApproval}
                  onSetAutoTag={setAutoTag}
                  onSetCustomerTags={setCustomerTags}
                  onSetExemptTax={setExemptTax}
                  onSetFormName={handleFormNameChange}
                  onSetHandle={handleUrlChange}
                  onSetStatus={setStatus}
                  onSetSubmitMessage={setSubmitMessage}
                  questionRows={questionRows}
                  shouldShowHandleWarning={hasPublishedUrl}
                  status={status}
                  submitMessage={submitMessage}
                />

                {selectedElement ? (
                  <RegistrationFormSelectedElementPanel
                  ctaButton={ctaButton}
                  appearanceSettings={appearanceSettings}
                  errors={errors}
                  fieldDraftText={fieldDraftText}
                  onClose={() => setSelectedElement(null)}
                  onFieldDraftChange={handleFieldDraftChange}
                  onSetCtaButton={setCtaButton}
                  onSetFooterAlignment={handleSetFooterAlignment}
                  onSetFooterVisible={handleSetFooterVisible}
                  onSetHeaderAlignment={handleSetHeaderAlignment}
                  onSetHeaderVisible={handleSetHeaderVisible}
                  onSetNextButton={setNextButton}
                  onSetPreviousButton={setPreviousButton}
                  onSetSubTitle={setSubTitle}
                  onSetSubmitMessage={setSubmitMessage}
                  onSetTitle={setTitle}
                  previousButton={previousButton}
                  nextButton={nextButton}
                  selectedElement={selectedElement}
                  selectedQuestionLabel={selectedQuestionLabel}
                  subTitle={subTitle}
                  submitMessage={submitMessage}
                    title={title}
                  />
                ) : null}

                <RegistrationFormPreviewPanel
                  appearanceSettings={appearanceSettings}
                  ctaButton={ctaButton}
                  formName={formName}
                  isDraggingPaletteField={draggingPaletteField !== null}
                  onDropQuestionField={handleDropQuestionField}
                  onEndDraggingQuestionField={handleEndDraggingQuestionField}
                  onDropPaletteField={handleDropPaletteField}
                  onStartDraggingQuestionField={handleStartDraggingQuestionField}
                  questions={displayQuestions}
                  subTitle={subTitle}
                  submitMessage={submitMessage}
                  title={title}
                />
              </div>

              <HiddenFormFields
                activeTab={activeTab}
                appearanceSettings={appearanceSettings}
                approval={approval}
                autoTag={autoTag}
                ctaButton={ctaButton}
                customerTags={customerTags}
                exemptTax={exemptTax}
                form={form}
                formName={formName}
                handle={handle}
                isFooterSelected={Boolean(isFooterSelected)}
                isHeaderSelected={Boolean(isHeaderSelected)}
              otherAppearanceSettings={otherAppearanceSettings}
                previousButton={previousButton}
                nextButton={nextButton}
                questionsText={questionsText}
                status={status}
                subTitle={subTitle}
                submitMessage={submitMessage}
                title={title}
              />

              {!showStickySaveBar ? (
                <div className={styles.actions}>
                  <s-button
                    variant="primary"
                    type="submit"
                    loading={isSubmitting ? true : undefined}
                    disabled={isSubmitting ? true : undefined}
                  >
                    Save
                  </s-button>
                  <s-button variant="secondary" onClick={handleClose}>
                    Back
                  </s-button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </Form>
    </>
  );
}
