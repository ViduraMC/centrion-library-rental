import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { addCopies, listCopies, removeCopy } from '../../api';
import { getErrorMessage } from '../../api/client';
import type { BookCopy } from '../../api/types';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import { formatShortDate, pluralize } from '../../utils/format';
import { useRequest } from '../../hooks/useRequest';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { QuantityStepper } from '../ui/QuantityStepper';
import { Select } from '../ui/Select';
import { StatusMessage } from '../ui/StatusMessage';

/** Every physical copy of a book: who has it, and adding or removing copies. */
export const CopiesSection = ({ bookId }: { bookId: string }) => {
  const { formats, fieldLimits } = useConfig();
  const showToast = useToast();
  const load = useCallback(() => listCopies(bookId), [bookId]);
  const { data: copies, error: loadError, isLoading, reload } = useRequest(load);
  const [format, setFormat] = useState(formats[0] ?? '');
  const [count, setCount] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [copyToRemove, setCopyToRemove] = useState<BookCopy>();

  const handleAdd = async () => {
    setIsSaving(true);
    setError(undefined);
    try {
      await addCopies(bookId, { format, count });
      showToast(`Added ${pluralize(count, `${format} copy`, `${format} copies`)}`);
      setCount(1);
      reload();
    } catch (addError) {
      setError(getErrorMessage(addError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="card form">
      <h2>Copies</h2>
      <form
        className="add-copies"
        onSubmit={(event) => {
          event.preventDefault();
          void handleAdd();
        }}
      >
        <Select
          label="Format"
          value={format}
          options={formats.map((value) => ({ value, label: value }))}
          onChange={setFormat}
        />
        <QuantityStepper
          label="Copies to add"
          value={count}
          max={fieldLimits.COPIES_PER_FORMAT_MAX}
          onChange={setCount}
        />
        <button type="submit" className="button" disabled={isSaving}>
          Add {pluralize(count, 'copy', 'copies')}
        </button>
      </form>
      <StatusMessage error={error} />
      <StatusMessage error={loadError} isLoading={isLoading && !copies} onRetry={reload} />
      {copies?.length === 0 && <p className="muted">This book has no copies yet.</p>}
      {copies && copies.length > 0 && (
        <ul className="copy-list">
          {copies.map((copy) => (
            <li key={copy.id}>
              <div>
                <span className="barcode">{copy.barcode}</span>
                <span className="muted">{copy.format}</span>
              </div>
              {copy.status === 'rented' ? (
                <Link to={`/admin/rentals/${copy.orderId}`} className="strong-link">
                  {copy.borrower?.name ?? 'Customer'}
                  {copy.dueDate && `, due ${formatShortDate(copy.dueDate)}`}
                </Link>
              ) : (
                <>
                  <span className="pill pill-positive">On the shelf</span>
                  <button
                    type="button"
                    className="button button-quiet button-small"
                    aria-label={`Remove copy ${copy.barcode}`}
                    onClick={() => setCopyToRemove(copy)}
                  >
                    Remove
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {copyToRemove && (
        <ConfirmDialog
          title="Remove this copy?"
          confirmLabel="Remove copy"
          isDanger
          onConfirm={async () => {
            await removeCopy(bookId, copyToRemove.id);
            showToast(`Copy ${copyToRemove.barcode} was removed`);
            reload();
          }}
          onClose={() => setCopyToRemove(undefined)}
        >
          <p>
            Copy <strong>{copyToRemove.barcode}</strong> ({copyToRemove.format}) will no longer be
            available to rent. This cannot be undone.
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
};
