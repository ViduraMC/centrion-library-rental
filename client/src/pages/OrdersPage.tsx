import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router';
import { listOrders } from '../api';
import { Pagination } from '../components/Pagination';
import { StatusMessage } from '../components/StatusMessage';
import { formatDate, formatMoney } from '../utils/format';
import { useRequest } from '../utils/useRequest';

export const OrdersPage = () => {
  const [searchParams] = useSearchParams();
  const page = Number(searchParams.get('page') ?? 1);
  const load = useCallback(() => listOrders(page), [page]);
  const { data: result, error, isLoading } = useRequest(load);

  return (
    <>
      <title>My orders | Library Rentals</title>
      <h1>My orders</h1>
      <StatusMessage error={error} isLoading={isLoading} />
      {result?.meta.total === 0 && (
        <p>
          You have not rented any books yet. <Link to="/">Browse books</Link>
        </p>
      )}
      {result && result.data.length > 0 && (
        <>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Books</th>
                  <th>Rented on</th>
                  <th>Due on</th>
                  <th className="amount">Total fee</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link to={`/orders/${order.id}`}>{order.id}</Link>
                    </td>
                    <td>{order.items.map(({ title }) => title).join(', ')}</td>
                    <td>{formatDate(order.orderDate)}</td>
                    <td>{formatDate(order.dueDate)}</td>
                    <td className="amount">{formatMoney(order.totalFeeCents, order.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination {...result.meta} />
        </>
      )}
    </>
  );
};
