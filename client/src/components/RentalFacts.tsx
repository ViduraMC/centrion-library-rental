import type { Order } from '../api/types';
import { describeDueDate, formatDate, formatMoney } from '../utils/format';
import { StatusPill } from './StatusPill';

/** The key facts of a rental, for the customer and for the library staff. */
export const RentalFacts = ({ rental }: { rental: Order }) => (
  <dl className="facts">
    <div>
      <dt>Status</dt>
      <dd>
        <StatusPill status={rental.status} />
      </dd>
    </div>
    <div>
      <dt>Rented on</dt>
      <dd>{formatDate(rental.orderDate)}</dd>
    </div>
    <div>
      <dt>Return by</dt>
      <dd>
        {formatDate(rental.dueDate)}
        <span className="muted">{describeDueDate(rental)}</span>
      </dd>
    </div>
    <div>
      <dt>Total fee</dt>
      <dd>{formatMoney(rental.totalFeeCents, rental.currency)}</dd>
    </div>
  </dl>
);
