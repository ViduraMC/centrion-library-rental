import { getCoverUrl } from '../../api';
import type { AppConfig, Book } from '../../api/types';
import { useConfig } from '../../context/ConfigContext';
import { formatMoney, parseMoney, toMoneyInput } from '../../utils/format';
import { useForm } from '../../hooks/useForm';
import { checkRentalFee, checkText } from '../../utils/validators';
import { COVER_TYPES, CoverField } from '../ui/CoverField';
import { QuantityStepper } from '../ui/QuantityStepper';
import { Select } from '../ui/Select';
import { StatusMessage } from '../ui/StatusMessage';
import { TextField } from '../ui/TextField';

const BYTES_PER_KB = 1024;

interface BookFormProps {
  /** The book to change. Leave it out to add a new one. */
  book?: Book;
  submitLabel: string;
  onSubmit: (body: FormData) => Promise<void>;
}

const getInitialValues = ({ categories, formats }: AppConfig, book?: Book) => ({
  title: book?.title ?? '',
  author: book?.author ?? '',
  description: book?.description ?? '',
  category: book?.category ?? categories[0] ?? '',
  rentalFee: book ? toMoneyInput(book.rentalFeeCents) : '',
  cover: null as File | null,
  copies: Object.fromEntries(formats.map((format) => [format, 0])),
});
type BookFormValues = ReturnType<typeof getInitialValues>;

const toFormData = ({ rentalFee, cover, copies, ...details }: BookFormValues, isNew: boolean) => {
  const body = new FormData();
  for (const [name, value] of Object.entries(details)) body.set(name, value);
  body.set('rentalFeeCents', String(parseMoney(rentalFee)));
  if (cover) body.set('cover', cover);
  if (isNew) {
    const entries = Object.entries(copies).map(([format, count]) => ({ format, count }));
    body.set('copies', JSON.stringify(entries.filter(({ count }) => count > 0)));
  }
  return body;
};

export const BookForm = ({ book, submitLabel, onSubmit }: BookFormProps) => {
  const config = useConfig();
  const { categories, currency, fieldLimits, maxCoverSizeKb } = config;
  const isNew = !book;

  const checkCover = (cover: File | null) => {
    if (!cover) return isNew ? 'Choose a cover image' : undefined;
    if (!COVER_TYPES.includes(cover.type)) return 'Use a JPEG, PNG or WebP image';
    return cover.size > maxCoverSizeKb * BYTES_PER_KB
      ? `This image is larger than ${maxCoverSizeKb} KB`
      : undefined;
  };

  const form = useForm(getInitialValues(config, book), {
    title: (value) => checkText(value, 'the title', fieldLimits.TITLE_MAX),
    author: (value) => checkText(value, 'the author', fieldLimits.AUTHOR_MAX),
    description: (value) => checkText(value, 'a description', fieldLimits.DESCRIPTION_MAX),
    rentalFee: (value) => checkRentalFee(value, config),
    cover: checkCover,
    copies: (value) =>
      isNew && Object.values(value).every((count) => count === 0)
        ? 'Add at least one copy'
        : undefined,
  });
  const category = form.field('category');
  const copies = form.field('copies');

  return (
    <form
      className="card form"
      noValidate
      onSubmit={form.handleSubmit((values) => onSubmit(toFormData(values, isNew)))}
    >
      <h2>Details</h2>
      <TextField {...form.field('title')} label="Title" />
      <TextField {...form.field('author')} label="Author" />
      <TextField {...form.field('description')} label="Description" rows={5} />
      <div className="form-row">
        <Select
          label="Category"
          value={category.value}
          options={categories.map((value) => ({ value, label: value }))}
          onChange={category.onChange}
        />
        <TextField
          {...form.field('rentalFee')}
          label="Rental fee per copy"
          prefix={currency}
          inputMode="decimal"
          hint={`From ${formatMoney(config.rentalFeeMinCents, currency)} to ${formatMoney(
            config.rentalFeeMaxCents,
            currency,
          )}`}
        />
      </div>
      <CoverField
        {...form.field('cover')}
        currentUrl={book && getCoverUrl(book.coverImageId)}
        hint={`JPEG, PNG or WebP, up to ${maxCoverSizeKb} KB`}
      />
      {isNew && (
        <fieldset className="copies-field">
          <legend className="field-label">Copies</legend>
          {Object.entries(copies.value).map(([format, count]) => (
            <div key={format}>
              <span>{format}</span>
              <QuantityStepper
                label={`${format} copies`}
                value={count}
                min={0}
                max={fieldLimits.COPIES_PER_FORMAT_MAX}
                onChange={(next) => copies.onChange({ ...copies.value, [format]: next })}
              />
            </div>
          ))}
          <p className={copies.error ? 'field-error' : 'field-hint'} role="status">
            {copies.error ?? 'Every copy gets its own barcode.'}
          </p>
        </fieldset>
      )}
      <StatusMessage error={form.formError} />
      <div className="button-row">
        <button type="submit" className="button button-primary" disabled={form.isSubmitting}>
          {form.isSubmitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
};
