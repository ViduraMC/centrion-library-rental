import { useState } from 'react';
import { returnCopies } from '../../api';
import type { Rental } from '../../api/types';
import { useToast } from '../../context/ToastContext';
import { pluralize } from '../../utils/format';
import { ConfirmDialog } from '../ui/ConfirmDialog';

/** The copies of a rental, with a tick for each one the customer brings back. */
export const ReturnForm = ({ rental, onReturned }: { rental: Rental; onReturned: () => void }) => {
  const showToast = useToast();
  const [selected, setSelected] = useState<string[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);
  const copies = rental.items.flatMap(({ title, format, barcodes, barcodesOut }) =>
    barcodes.map((barcode) => ({ title, format, barcode, isOut: barcodesOut.includes(barcode) })),
  );
  const copiesOut = copies.filter(({ isOut }) => isOut).map(({ barcode }) => barcode);
  const isAllSelected = selected.length === copiesOut.length;
  const selectedLabel = pluralize(selected.length, 'copy', 'copies');

  const toggle = (barcode: string) =>
    setSelected(
      selected.includes(barcode)
        ? selected.filter((other) => other !== barcode)
        : [...selected, barcode],
    );

  return (
    <section className="card form">
      <div className="section-header">
        <h2>Copies</h2>
        {copiesOut.length > 1 && (
          <button
            type="button"
            className="button button-quiet button-small"
            onClick={() => setSelected(isAllSelected ? [] : copiesOut)}
          >
            {isAllSelected ? 'Select none' : 'Select all'}
          </button>
        )}
      </div>
      <ul className="copy-list">
        {copies.map(({ title, format, barcode, isOut }) => (
          <li key={barcode}>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={!isOut || selected.includes(barcode)}
                disabled={!isOut}
                onChange={() => toggle(barcode)}
              />
              <span>
                {title}
                <span className="muted">
                  {format} · <span className="barcode">{barcode}</span>
                </span>
              </span>
            </label>
            <span className={`pill ${isOut ? 'pill-warning' : 'pill-neutral'}`}>
              {isOut ? 'Out' : 'Returned'}
            </span>
          </li>
        ))}
      </ul>
      {copiesOut.length > 0 && (
        <div className="button-row">
          <button
            type="button"
            className="button button-primary"
            disabled={selected.length === 0}
            onClick={() => setIsConfirming(true)}
          >
            {selected.length === 0 ? 'Select copies to return' : `Return ${selectedLabel}`}
          </button>
        </div>
      )}
      {isConfirming && (
        <ConfirmDialog
          title={`Return ${selectedLabel}?`}
          confirmLabel="Confirm return"
          onConfirm={async () => {
            await returnCopies(rental.id, selected);
            showToast(`${selectedLabel} back on the shelf`);
            setSelected([]);
            onReturned();
          }}
          onClose={() => setIsConfirming(false)}
        >
          <p>Check that you have these copies in hand. Other customers can rent them right away.</p>
          <ul>
            {selected.map((barcode) => (
              <li key={barcode} className="barcode">
                {barcode}
              </li>
            ))}
          </ul>
        </ConfirmDialog>
      )}
    </section>
  );
};
