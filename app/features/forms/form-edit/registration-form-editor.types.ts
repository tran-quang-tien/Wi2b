// Tab đang mở trong panel trái của form editor.
// File này định nghĩa các type dùng chung cho form editor,
// gồm tab, selected element, question row và palette field.
export type EditorTab = "settings" | "element";

// Element đang được chọn để chỉnh sửa trong panel giữa.
export type SelectedElement =
  | null
  | { type: "header" }
  | { type: "footer" }
  | { type: "field"; id: string };

// Dữ liệu tóm tắt của một question để render danh sách field.
export type QuestionRow = {
  id: string;
  label: string;
  type: string;
};

// Các loại field có sẵn trong palette local của form editor.
export type PaletteFieldType =
  | "text_line"
  | "text"
  | "number"
  | "email"
  | "phone"
  | "country"
  | "radio"
  | "checkbox"
  | "select"
  | "file"
  | "datetime"
  | "url"
  | "terms";

// Field trong palette kéo thả. Cho phép string mở rộng để tương thích dữ liệu DB cũ.
export type PaletteFieldItem = {
  label: string;
  type: PaletteFieldType | string;
};
