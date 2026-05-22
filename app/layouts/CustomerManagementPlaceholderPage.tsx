import styles from "./customer-management-placeholder.module.css";

type CustomerManagementPlaceholderPageProps = {
  title: string;
  description: string;
};

export function CustomerManagementPlaceholderPage({
  title,
  description,
}: CustomerManagementPlaceholderPageProps) {
  return (
    <div className={styles.card}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
    </div>
  );
}
