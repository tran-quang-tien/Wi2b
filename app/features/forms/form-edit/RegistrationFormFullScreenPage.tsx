// File này render phiên bản fullscreen standalone của form editor,
// dùng cho route mở editor bằng token riêng ngoài luồng Admin thông thường.
import { useLocation } from "react-router";

import type {
  RegistrationFormEditorData,
  RegistrationFormEditorErrors,
} from "~/types/form.types";

import { RegistrationFormEditorContent } from "./RegistrationFormEditorContent";

type RegistrationFormFullScreenPageProps = {
  form: RegistrationFormEditorData;
  errors?: RegistrationFormEditorErrors;
  isSubmitting: boolean;
};

// Phiên bản editor toàn màn hình dùng cho route standalone có token riêng.
// Khi đóng editor, ưu tiên quay lại lịch sử trước đó rồi mới fallback về trang quản lý form.
export function RegistrationFormFullScreenPage({
  form,
  errors,
  isSubmitting,
}: RegistrationFormFullScreenPageProps) {
  const location = useLocation();

  return (
    <RegistrationFormEditorContent
      form={form}
      errors={errors}
      isSubmitting={isSubmitting}
      onClose={() => {
        if (window.history.length > 1) {
          window.history.back();
          return;
        }

        window.location.assign(`/app/customer-management/form-management${location.search}`);
      }}
      showStickySaveBar
      showSaveBar={false}
    />
  );
}
