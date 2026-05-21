import styles from "./Pagination.module.css";

export function Pagination({
  page,
  pageCount,
  onPrevious,
  onNext,
}: {
  page: number;
  pageCount: number;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <div className={styles.container} aria-label="Pagination">
      <s-stack
        direction="inline"
        gap="none"
        alignItems="center"
        justifyContent="center"
      >
        <s-button
          variant="secondary"
          disabled={page <= 1}
          onClick={onPrevious}
          icon="chevron-left"
          accessibilityLabel="Previous page"
        />
        <s-button
          variant="secondary"
          disabled={page >= pageCount}
          onClick={onNext}
          icon="chevron-right"
          accessibilityLabel="Next page"
        />
      </s-stack>
    </div>
  );
}
