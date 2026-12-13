import { Link, useLocation } from 'react-router';
import { AuthForm } from '../components/AuthForm';
import type { NavigationState } from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const NAME_MAX_LENGTH = 100;
const PASSWORD_MIN_LENGTH = 8;

export const RegisterPage = () => {
  const { register } = useAuth();
  const state = useLocation().state as NavigationState | null;
  return (
    <>
      <AuthForm
        title="Register"
        onSubmit={(readField) =>
          register({
            name: readField('name'),
            email: readField('email'),
            password: readField('password'),
          })
        }
      >
        <label>
          Name
          <input name="name" autoComplete="name" maxLength={NAME_MAX_LENGTH} required />
        </label>
        <label>
          Email
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Password (at least {PASSWORD_MIN_LENGTH} characters)
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={PASSWORD_MIN_LENGTH}
            required
          />
        </label>
      </AuthForm>
      <p>
        Already registered?{' '}
        <Link to="/login" state={state}>
          Log in
        </Link>
      </p>
    </>
  );
};
