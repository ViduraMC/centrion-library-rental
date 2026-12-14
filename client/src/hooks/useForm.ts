import { useState, type SyntheticEvent } from 'react';
import { flushSync } from 'react-dom';
import { ApiError, getErrorMessage, isFieldErrors } from '../api/client';

/** One check per field. It returns the problem, or undefined when the value is fine. */
export type Rules<Values> = {
  [Name in keyof Values]?: (value: Values[Name], values: Values) => string | undefined;
};
type Errors<Values> = Partial<Record<keyof Values, string>>;

/** What an input component needs to show and change one value of a form. */
export interface Field<Value> {
  name: string;
  value: Value;
  error: string | undefined;
  onChange: (value: Value) => void;
  onBlur: () => void;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Form state with a message per field, shared by every form in the app. */
export const useForm = <Values extends object>(initialValues: Values, rules: Rules<Values>) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Errors<Values>>({});
  const [formError, setFormError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const check = (name: keyof Values, current: Values) => rules[name]?.(current[name], current);

  const field = <Name extends keyof Values & string>(name: Name): Field<Values[Name]> => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (value) => {
      const next = { ...values, [name]: value };
      setValues(next);
      // A field that already shows a problem is checked again on every change.
      if (errors[name]) setErrors({ ...errors, [name]: check(name, next) });
    },
    onBlur: () => {
      // An empty field is only a problem once the form is sent.
      if (values[name]) setErrors((current) => ({ ...current, [name]: check(name, values) }));
    },
  });

  const showFieldErrors = (form: HTMLFormElement, found: Errors<Values>) => {
    // The messages have to be on the page before the first wrong field can get the focus.
    flushSync(() => setErrors(found));
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  };

  const showServerError = (form: HTMLFormElement, error: unknown) => {
    const details = error instanceof ApiError ? error.details : undefined;
    const known = isFieldErrors(details) ? details.filter(({ field: name }) => name in values) : [];
    if (known.length === 0) {
      setFormError(getErrorMessage(error));
      return;
    }
    const found = known.map(({ field: name, message }) => [name, capitalize(message)]);
    showFieldErrors(form, Object.fromEntries(found) as Errors<Values>);
  };

  const submit = async (form: HTMLFormElement, onValid: (values: Values) => Promise<void>) => {
    setFormError(undefined);
    const found: Errors<Values> = {};
    for (const name of Object.keys(rules) as (keyof Values)[]) {
      const problem = check(name, values);
      if (problem) found[name] = problem;
    }
    if (Object.keys(found).length > 0) {
      showFieldErrors(form, found);
      return;
    }

    setIsSubmitting(true);
    try {
      await onValid(values);
    } catch (error) {
      showServerError(form, error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit =
    (onValid: (values: Values) => Promise<void>) => (event: SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();
      void submit(event.currentTarget, onValid);
    };

  return { values, field, formError, isSubmitting, handleSubmit };
};
