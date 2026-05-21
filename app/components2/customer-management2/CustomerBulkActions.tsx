export function CustomerBulkActions({
  selectedCount,
  disabled,
  onApprove,
  onReject,
  onDelete,
}: {
  selectedCount: number;
  disabled: boolean;
  onApprove: () => void;
  onReject: () => void;
  onDelete: () => void;
}) {
  if (!selectedCount) {
    return null;
  }

  return (
    <div className="bulk-actions" aria-live="polite">
      <span className="bulk-actions-count">{selectedCount} selected</span>
      <div className="bulk-actions-buttons">
        <s-button
          variant="secondary"
          disabled={disabled}
          onClick={onApprove}
        >
          Approve
        </s-button>
        <s-button
          variant="secondary"
          disabled={disabled}
          onClick={onReject}
        >
          Reject
        </s-button>
        <s-button
          variant="secondary"
          disabled={disabled}
          onClick={onDelete}
        >
          Delete
        </s-button>
      </div>
    </div>
  );
}
