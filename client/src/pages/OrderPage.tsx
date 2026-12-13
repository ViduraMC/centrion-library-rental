import { useCallback } from 'react';
import { Link, useParams } from 'react-router';
import { getOrder } from '../api';
import { StatusMessage } from '../components/StatusMessage';
import { formatDate, formatMoney } from '../utils/format';
import { useRequest } from '../utils/useRequest';

export const OrderPage = () => {
  const { id = '' } = useParams();
  const load = useCallback(() => getOrder(id), [id]);
  const { data: order, error, isLoading } = useRequest(load);

  if (!order) return <StatusMessage error={error} isLoading={isLoading} />;
  return (
    <>
      <title>Order details | Library Rentals</title>
      <h1>Order details</h1>
      <dl className="order-facts">
        <dt>Order ID</dt>
        <dd>{order.id}</dd>
        <dt>Rental date</dt>
        <dd>{formatDate(order.orderDate)}</dd>
        <dt>Due date</dt>
        <dd>{formatDate(order.dueDate)}</dd>
      </dl>
      <div className="table-wrapper">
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
                <td>
                  <Link to={`/books/${item.bookId}`}>{item.title}</Link>
                  <br />
                  <span className="muted">{item.author}</span>
                </td>
                <td>{item.format}</td>
                <td>{item.barcodes.join(', ')}</td>
                <td className="amount">{item.quantity}</td>
                <td className="amount">
                  {formatMoney(item.rentalFeeCents * item.quantity, order.currency)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={4} scope="row">
                Total fee
              </th>
              <td className="amount">
                <strong>{formatMoney(order.totalFeeCents, order.currency)}</strong>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p>
        <Link to="/orders">All my orders</Link>
      </p>
    </>
  );
};
