import type { ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import type { useForm } from '../hooks/useForm';
import { useNavigationState, type NavigationState } from '../hooks/useNavigationState';
import { PageHeader } from './ui/PageHeader';
import { StatusMessage } from './ui/StatusMessage';

interface AuthFormProps<Values extends object> {
  form: ReturnType<typeof useForm<Values>>;
  title: string;
  description: string;
  submitLabel: string;
  children: ReactNode;
  /** The link to the other form. */
  footer: ReactNode;
  /** Resolves to a message to show on the next page, if there is one. */
  onSubmit: (values: Values) => Promise<string | undefined>;
}

/** The shared frame and behaviour of the login and register pages. */
export const AuthForm = <Values extends object>(props: AuthFormProps<Values>) => {
  const { form, title, description, submitLabel, children, footer, onSubmit } = props;
  const { user } = useAuth();
  const navigate = useNavigate();
  const { from = '/' } = useNavigationState();

  const handleValid = async (values: Values) => {
    const state: NavigationState = { message: await onSubmit(values) };
    await navigate(from, { replace: true, state });
  };

  // While submitting, handleValid does the redirect so that it can pass on the message.
  if (user && !form.isSubmitting) return <Navigate to={from} replace />;
  return (
    <div className="auth">
      <form className="card form" noValidate onSubmit={form.handleSubmit(handleValid)}>
        <PageHeader title={title} description={description} />
        <StatusMessage error={form.formError} />
        {children}
        <button
          type="submit"
          className="button button-primary button-wide"
          disabled={form.isSubmitting}
        >
          {submitLabel}
        </button>
      </form>
      <p className="auth-footer">{footer}</p>
    </div>
  );
};
