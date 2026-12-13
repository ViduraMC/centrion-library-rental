import { Link, useLocation } from 'react-router';
import { AuthForm } from '../components/AuthForm';
import type { NavigationState } from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export const LoginPage = () => {
  const { login } = useAuth();
  const state = useLocation().state as NavigationState | null;
  return (
    <>
      <AuthForm
        title="Log in"
        onSubmit={(readField) =>
          login({ email: readField('email'), password: readField('password') })
        }
      >
        <label>
          Email
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input type="password" name="password" autoComplete="current-password" required />
        </label>
      </AuthForm>
      <p>
        No account yet?{' '}
        <Link to="/register" state={state}>
          Register
        </Link>
      </p>
    </>
  );
};
