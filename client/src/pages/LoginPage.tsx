import { Link } from 'react-router';
import { AuthForm } from '../components/AuthForm';
import { TextField } from '../components/ui/TextField';
import { useAuth } from '../context/AuthContext';
import { useNavigationState } from '../hooks/useNavigationState';
import { useForm } from '../hooks/useForm';
import { checkEmail } from '../utils/validators';

export const LoginPage = () => {
  const { login } = useAuth();
  const state = useNavigationState();
  const form = useForm(
    { email: '', password: '' },
    {
      email: checkEmail,
      password: (value) => (value ? undefined : 'Enter your password'),
    },
  );

  return (
    <AuthForm
      form={form}
      title="Log in"
      description="Welcome back. Your cart and rentals are waiting."
      submitLabel="Log in"
      onSubmit={login}
      footer={
        <>
          New here?{' '}
          <Link to="/register" state={state} className="strong-link">
            Create an account
          </Link>
        </>
      }
    >
      <TextField {...form.field('email')} label="Email" type="email" autoComplete="email" />
      <TextField
        {...form.field('password')}
        label="Password"
        type="password"
        autoComplete="current-password"
      />
    </AuthForm>
  );
};
