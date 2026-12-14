import { Link, useNavigate } from 'react-router';
import { checkout } from '../api';
import { ApiError } from '../api/client';
import { BookCover } from '../components/BookCover';
import type { NavigationState } from '../hooks/useNavigationState';
import { CheckboxField } from '../components/ui/CheckboxField';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusMessage } from '../components/ui/StatusMessage';
import { TextField } from '../components/ui/TextField';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useConfig } from '../context/ConfigContext';
import { addDays, formatDate, formatMoney, pluralize } from '../utils/format';
import { useForm } from '../hooks/useForm';
import { checkPhone } from '../utils/validators';

/** The last step before a rental: contact details, rental terms and a final look at the books. */
export const CheckoutPage = () => {
  const { user } = useAuth();
  const { currency, rentalDays, fieldLimits } = useConfig();
  const { cart, error: loadError, reload } = useCart();
  const navigate = useNavigate();
  const form = useForm(
    { contactPhone: '', hasAcceptedTerms: false },
    {
      contactPhone: (value) => checkPhone(value, fieldLimits),
      hasAcceptedTerms: (value) => (value ? undefined : 'Accept the rental terms to continue'),
    },
  );

  const placeOrder = async (values: typeof form.values) => {
    try {
      const order = await checkout(values);
      const state: NavigationState = {
        message: `Your rental is confirmed. We are sending the details to ${user?.email}.`,
      };
      await navigate(`/orders/${order.id}`, { replace: true, state });
      await reload().catch(() => undefined);
    } catch (error) {
      // Someone else may have rented a copy a moment ago. The cart then shows what is left.
      if (error instanceof ApiError) await reload().catch(() => undefined);
      throw error;
    }
  };

  if (!cart) return <StatusMessage error={loadError} isLoading={!loadError} />;
  if (cart.items.length === 0) {
    return (
      <>
        <PageHeader title="Checkout" />
        <EmptyState
          title="There is nothing to check out"
          action={
            <Link to="/" className="button button-primary">
              Browse books
            </Link>
          }
        >
          Add a book to your cart first.
        </EmptyState>
      </>
    );
  }

  const dueDate = formatDate(addDays(new Date(), rentalDays));
  return (
    <>
      <PageHeader
        title="Checkout"
        description="Check the details, then place your rental."
        back={{ to: '/cart', label: 'Back to cart' }}
      />
      <form className="split" noValidate onSubmit={form.handleSubmit(placeOrder)}>
        <div className="stack">
          <section className="card form">
            <h2>Contact details</h2>
            <dl className="facts">
              <div>
                <dt>Name</dt>
                <dd>{user?.name}</dd>
              </div>
              <div>
                <dt>Email for the confirmation</dt>
                <dd>{user?.email}</dd>
              </div>
            </dl>
            <TextField
              {...form.field('contactPhone')}
              label="Phone number"
              type="tel"
              autoComplete="tel"
              hint="The library calls this number only about this rental."
            />
          </section>
          <section className="card form">
            <h2>Rental terms</h2>
            <p>
              You can keep the books for {rentalDays} days. Please return them by{' '}
              <strong>{dueDate}</strong>.
            </p>
            <CheckboxField {...form.field('hasAcceptedTerms')}>
              I will return every copy in good condition by {dueDate}.
            </CheckboxField>
          </section>
        </div>

        <section className="card summary" aria-label="Your rental">
          <h2>Your rental</h2>
          <ul className="summary-items">
            {cart.items.map((line) => (
              <li key={line.id}>
                <BookCover coverImageId={line.coverImageId} size="small" />
                <div>
                  <p>{line.title}</p>
                  <p className="muted">
                    {line.format} · {pluralize(line.quantity, 'copy', 'copies')}
                  </p>
                  {line.quantity > line.availableCopies && (
                    <p className="field-error">Only {line.availableCopies} available now</p>
                  )}
                </div>
                <span className="amount">{formatMoney(line.lineTotalCents, currency)}</span>
              </li>
            ))}
          </ul>
          <dl className="summary-lines">
            <div className="summary-total">
              <dt>Total fee</dt>
              <dd>{formatMoney(cart.totalFeeCents, currency)}</dd>
            </div>
          </dl>
          <StatusMessage error={form.formError} />
          <button
            type="submit"
            className="button button-primary button-wide"
            disabled={form.isSubmitting}
          >
            {form.isSubmitting ? 'Placing your rental…' : 'Place rental'}
          </button>
          <p className="field-hint">This is a demo checkout. No payment is taken.</p>
        </section>
      </form>
    </>
  );
};
