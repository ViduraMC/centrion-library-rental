import { useCallback } from 'react';
import { useParams } from 'react-router';
import { getRental } from '../../api';
import { ReturnForm } from '../../components/admin/ReturnForm';
import { RentalFacts } from '../../components/RentalFacts';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusMessage } from '../../components/ui/StatusMessage';
import { shortReference } from '../../utils/format';
import { useRequest } from '../../hooks/useRequest';

export const RentalPage = () => {
  const { id = '' } = useParams();
  const load = useCallback(() => getRental(id), [id]);
  const { data: rental, error, isLoading, reload } = useRequest(load);

  if (!rental) return <StatusMessage error={error} isLoading={isLoading} onRetry={reload} />;
  return (
    <>
      <PageHeader
        title={`Rental ${shortReference(rental.id)}`}
        description={`Order ID ${rental.id}`}
        back={{ to: '/admin/rentals', label: 'All rentals' }}
      />
      <RentalFacts rental={rental} />
      <div className="split">
        <ReturnForm rental={rental} onReturned={reload} />
        <section className="card form">
          <h2>Customer</h2>
          <dl className="facts facts-stacked">
            <div>
              <dt>Name</dt>
              <dd>{rental.customer?.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${rental.customer?.email}`} className="strong-link">
                  {rental.customer?.email}
                </a>
              </dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>
                <a href={`tel:${rental.contactPhone}`} className="strong-link">
                  {rental.contactPhone}
                </a>
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  );
};
