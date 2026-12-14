import { useCallback } from 'react';
import { Link, useParams } from 'react-router';
import { getOrder } from '../api';
import { RentalFacts } from '../components/RentalFacts';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusMessage } from '../components/ui/StatusMessage';
import { formatMoney, shortReference } from '../utils/format';
import { useRequest } from '../hooks/useRequest';

export const OrderPage = () => {
  const { id = '' } = useParams();
  const load = useCallback(() => getOrder(id), [id]);
  const { data: order, error, isLoading, reload } = useRequest(load);

  if (!order) return <StatusMessage error={error} isLoading={isLoading} onRetry={reload} />;
  return (
    <>
      <PageHeader
        title={`Rental ${shortReference(order.id)}`}
        description={`Order ID ${order.id}`}
        back={{ to: '/orders', label: 'My rentals' }}
      />
      <RentalFacts rental={order} />
      <div className="card table-card">
        <table>
          <thead>
            <tr>
              <th>Book</th>
              <th>Format</th>
              <th>Copies</th>
              <th className="amount">Quantity</th>
              <th className="amount">Fee</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={`${item.bookId}:${item.format}`}>
                <td data-label="Book">
                  <Link to={`/books/${item.bookId}`} className="strong-link">
                    {item.title}
                  </Link>
                  <span className="muted">{item.author}</span>
                </td>
                <td data-label="Format">{item.format}</td>
                <td data-label="Copies">
                  {item.barcodes.map((barcode) => (
                    <span key={barcode} className="barcode">
                      {barcode}
                      {!item.barcodesOut.includes(barcode) && ' (returned)'}
                    </span>
                  ))}
                </td>
                <td data-label="Quantity" className="amount">
                  {item.quantity}
                </td>
                <td data-label="Fee" className="amount">
                  {formatMoney(item.rentalFeeCents * item.quantity, order.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};
