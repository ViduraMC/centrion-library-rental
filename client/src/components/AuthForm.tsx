import { useState, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { NavigationState } from './Layout';
import { StatusMessage } from './StatusMessage';

interface AuthFormProps {
  title: string;
  children: ReactNode;
  /** Resolves to a message to show on the next page, if there is one. */
  onSubmit: (readField: (name: string) => string) => Promise<string | undefined>;
}

/** The shared behaviour of the login and register pages. */
export const AuthForm = ({ title, children, onSubmit }: AuthFormProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { from = '/' } = (useLocation().state ?? {}) as NavigationState;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const handleSubmit = async (form: HTMLFormElement) => {
    const formData = new FormData(form);
    const readField = (name: string) => {
      const value = formData.get(name);
      return typeof value === 'string' ? value : '';
    };
    setIsSubmitting(true);
    setError(undefined);
    try {
      const state: NavigationState = { message: await onSubmit(readField) };
      await navigate(from, { replace: true, state });
    } catch (submitError) {
      setError(getErrorMessage(submitError));
      setIsSubmitting(false);
    }
  };

  // While submitting, handleSubmit does the redirect so that it can pass on the message.
  if (user && !isSubmitting) return <Navigate to={from} replace />;
  return (
    <form
      className="auth-form"
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit(event.currentTarget);
      }}
    >
      <title>{`${title} | Library Rentals`}</title>
      <h1>{title}</h1>
      <StatusMessage error={error} />
      {children}
      <button type="submit" disabled={isSubmitting}>
        {title}
      </button>
    </form>
  );
};
