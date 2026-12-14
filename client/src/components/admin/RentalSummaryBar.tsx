import { getRentalSummary } from '../../api';
import { useRequest } from '../../hooks/useRequest';
import { StatusMessage } from '../ui/StatusMessage';

export const RentalSummaryBar = () => {
  const { data: summary, error, reload } = useRequest(getRentalSummary);
  if (error) return <StatusMessage error={error} onRetry={reload} />;
  const figures = [
    { label: 'Open rentals', value: summary?.openRentals },
    { label: 'Overdue', value: summary?.overdueRentals },
    { label: 'Copies out', value: summary && `${summary.copiesOut} of ${summary.copies}` },
    { label: 'Books in the catalogue', value: summary?.books },
  ];
  return (
    <dl className="figures">
      {figures.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? '–'}</dd>
        </div>
      ))}
    </dl>
  );
};
