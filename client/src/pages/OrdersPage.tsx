import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router';
import { listOrders } from '../api';
import { StatusPill } from '../components/StatusPill';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { Pagination } from '../components/ui/Pagination';
import { StatusMessage } from '../components/ui/StatusMessage';
import { describeDueDate, formatMoney, formatShortDate, shortReference } from '../utils/format';
import { useRequest } from '../hooks/useRequest';

export const OrdersPage = () => {
  const [searchParams] = useSearchParams();
  const page = Number(searchParams.get('page') ?? 1);
  const load = useCallback(() => listOrders(page), [page]);
  const { data: result, error, isLoading, reload } = useRequest(load);

  return (
    <>
      <PageHeader title="My rentals" description="Everything you have rented, newest first." />
      <StatusMessage error={error} isLoading={isLoading && !result} onRetry={reload} />
      {result?.meta.total === 0 && (
        <EmptyState
          title="You have not rented any books yet"
          action={
            <Link to="/" className="button button-primary">
              Browse books
            </Link>
          }
        >
          Your rentals and their due dates appear here.
        </EmptyState>
      )}
      {result && result.data.length > 0 && (
        <>
          <div className="card table-card">
            <table>
              <thead>
                <tr>
                  <th>Books</th>
                  <th>Rented on</th>
                  <th>Return by</th>
                  <th>Status</th>
                  <th className="amount">Total fee</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((order) => (
                  <tr key={order.id}>
                    <td data-label="Books">
                      <Link to={`/orders/${order.id}`} className="strong-link">
                        {order.items.map(({ title }) => title).join(', ')}
                      </Link>
                      <span className="muted">{shortReference(order.id)}</span>
                    </td>
                    <td data-label="Rented on">{formatShortDate(order.orderDate)}</td>
                    <td data-label="Return by">
                      {formatShortDate(order.dueDate)}
                      <span className="muted">{describeDueDate(order)}</span>
                    </td>
                    <td data-label="Status">
                      <StatusPill status={order.status} />
                    </td>
                    <td data-label="Total fee" className="amount">
                      {formatMoney(order.totalFeeCents, order.currency)}
                    </td>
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
