import { ValidationMessage } from "../../../components/ValidationMessage/ValidationMessage";
import styles from "./edit-email-page.module.css";

const toolbarActions = [
  { id: "bold", label: "Bold", icon: "B" },
  { id: "italic", label: "Italic", icon: "I" },
  { id: "underline", label: "Underline", icon: "U" },
  { id: "bullet", label: "Bulleted list", icon: "*" },
  { id: "numbered", label: "Numbered list", icon: "1." },
  { id: "link", label: "Insert link", icon: "@" },
] as const;

type EmailEditorProps = {
  id: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
};

export function EmailEditor({
  id,
  value,
  error,
  onChange,
  onFocus,
}: EmailEditorProps) {
  const errorId = `${id}-error`;

  return (
    <>
      <div
        className={`${styles.editorShell} ${error ? styles.editorShellError : ""}`}
      >
        <div
          className={styles.toolbar}
          role="toolbar"
          aria-label="Email editor tools"
        >
          {toolbarActions.map((action) => (
            <button
              key={action.id}
              type="button"
              className={styles.toolbarButton}
              aria-label={action.label}
            >
              {action.icon}
            </button>
          ))}
        </div>
        <textarea
          id={id}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={styles.editorInput}
          onChange={(event) => onChange(event.currentTarget.value)}
          onFocus={onFocus}
        />
      </div>

      {error ? (
        <ValidationMessage id={errorId} message={error} />
      ) : null}
    </>
  );
}
