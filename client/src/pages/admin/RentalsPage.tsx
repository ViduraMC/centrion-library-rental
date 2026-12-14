import { useCallback } from 'react';
import { Link } from 'react-router';
import { listRentals } from '../../api';
import { RentalSummaryBar } from '../../components/admin/RentalSummaryBar';
import { StatusPill } from '../../components/StatusPill';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { StatusMessage } from '../../components/ui/StatusMessage';
import { useConfig } from '../../context/ConfigContext';
import { describeDueDate, formatShortDate, shortReference } from '../../utils/format';
import { useFilters } from '../../hooks/useFilters';
import { useRequest } from '../../hooks/useRequest';

const STATUS_OPTIONS = [
  { value: '', label: 'All rentals' },
  { value: 'active', label: 'Active' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'returned', label: 'Returned' },
];

export const RentalsPage = () => {
  const { fieldLimits } = useConfig();
  const { query, getFilter, setFilter, setSearch } = useFilters();
  const load = useCallback(() => listRentals(new URLSearchParams(query)), [query]);
  const { data: result, error, isLoading, reload } = useRequest(load);

  return (
    <>
      <PageHeader title="Rentals" description="Find a rental and take the books back." />
      <RentalSummaryBar />
      <div className="toolbar">
        <SearchInput
          label="Search rentals"
          placeholder="Search by customer, book, barcode or order ID…"
          maxLength={fieldLimits.SEARCH_MAX}
          value={getFilter('search')}
          onSearch={setSearch}
        />
        <Select
          label="Status"
          isLabelHidden
          value={getFilter('status')}
          options={STATUS_OPTIONS}
          onChange={(value) => setFilter('status', value)}
        />
      </div>
      <StatusMessage error={error} isLoading={isLoading && !result} onRetry={reload} />
      {result?.data.length === 0 && (
        <EmptyState title="No rentals found">
          {query ? 'Try another search or status.' : 'Rentals appear here after a checkout.'}
        </EmptyState>
      )}
      {result && result.data.length > 0 && (
        <div className={isLoading ? 'is-refreshing' : undefined} aria-busy={isLoading}>
          <div className="card table-card">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Books</th>
                  <th>Return by</th>
                  <th>Status</th>
                  <th>
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((rental) => (
                  <tr key={rental.id}>
                    <td data-label="Customer">
                      {rental.customer?.name}
                      <span className="muted">{rental.customer?.email}</span>
                    </td>
                    <td data-label="Books">
                      {rental.items.map(({ title }) => title).join(', ')}
                      <span className="muted">{shortReference(rental.id)}</span>
                    </td>
                    <td data-label="Return by">
                      {formatShortDate(rental.dueDate)}
                      <span className="muted">{describeDueDate(rental)}</span>
                    </td>
                    <td data-label="Status">
                      <StatusPill status={rental.status} />
                    </td>
                    <td className="amount">
                      <Link
                        to={`/admin/rentals/${rental.id}`}
                        className="button button-small"
                        aria-label={`Open rental ${shortReference(rental.id)}`}
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination {...result.meta} />
        </div>
      )}
    </>
  );
};
