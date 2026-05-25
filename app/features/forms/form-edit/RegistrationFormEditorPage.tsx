// File này bọc form editor khi mở từ Shopify Admin, dùng portal để editor
// chiếm toàn màn hình và tách khỏi layout trang nền.
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { useLocation } from "react-router";

import type {
  RegistrationFormEditorData,
  RegistrationFormEditorErrors,
} from "~/types/form.types";

import { RegistrationFormEditorContent } from "./RegistrationFormEditorContent";

type RegistrationFormEditorPageProps = {
  form: RegistrationFormEditorData;
  errors?: RegistrationFormEditorErrors;
  isSubmitting: boolean;
};

// Wrapper cho màn hình editor trong Shopify Admin.
// Component render editor bằng portal để chiếm toàn màn hình và khóa scroll nền.
export function RegistrationFormEditorPage({
  form,
  errors,
  isSubmitting,
}: RegistrationFormEditorPageProps) {
  const location = useLocation();
  // Đảm bảo portal chỉ render phía client sau khi document đã sẵn sàng.
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isMounted]);

  if (!isMounted) {
    return null;
  }

  return createPortal(
    <RegistrationFormEditorContent
      closePath={`/app/customer-management/form-management${location.search}`}
      form={form}
      errors={errors}
      isSubmitting={isSubmitting}
    />,
    document.body,
  );
}
