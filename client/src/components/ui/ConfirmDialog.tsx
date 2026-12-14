import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { getErrorMessage } from '../../api/client';
import { StatusMessage } from './StatusMessage';

interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  isDanger?: boolean;
  /** When this fails, the dialog stays open and shows the problem. */
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Asks before an action that is hard to undo. Render it only while it is needed. */
export const ConfirmDialog = (props: ConfirmDialogProps) => {
  const { title, children, confirmLabel, isDanger = false, onConfirm, onClose } = props;
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const dialog = dialogRef.current;
    // The native modal keeps the focus inside and gives it back when it closes.
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const handleConfirm = async () => {
    setIsBusy(true);
    setError(undefined);
    try {
      await onConfirm();
      onClose();
    } catch (confirmError) {
      setError(getErrorMessage(confirmError));
      setIsBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onClose();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      <div className="dialog-body">{children}</div>
      <StatusMessage error={error} />
      <div className="button-row">
        <button type="button" className="button" disabled={isBusy} onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className={`button ${isDanger ? 'button-danger' : 'button-primary'}`}
          disabled={isBusy}
          onClick={handleConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
};
