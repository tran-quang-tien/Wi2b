import styles from "./ValidationMessage.module.css";

type ValidationMessageProps = {
  id?: string;
  message: string;
};

export function ValidationMessage({ id, message }: ValidationMessageProps) {
  return (
    <p id={id} className={styles.validationMessage} role="alert">
      <span className={styles.validationIcon} aria-hidden="true">
        !
      </span>
      {message}
    </p>
  );
}
