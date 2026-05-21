export function CustomerPagination({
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
    <div className="pagination" aria-label="Pagination">
      <div className="pagination-buttons">
        <button
          type="button"
          className="pagination-arrow"
          disabled={page <= 1}
          onClick={onPrevious}
          aria-label="Previous page"
        >
          &lt;
        </button>
        <button
          type="button"
          className="pagination-arrow"
          disabled={page >= pageCount}
          onClick={onNext}
          aria-label="Next page"
        >
          &gt;
        </button>
      </div>
    </div>
  );
}
