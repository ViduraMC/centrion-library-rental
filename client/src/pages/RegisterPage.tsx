import { Link } from 'react-router';
import { AuthForm } from '../components/AuthForm';
import { TextField } from '../components/ui/TextField';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { useNavigationState } from '../hooks/useNavigationState';
import { useForm } from '../hooks/useForm';
import { checkEmail, checkNewPassword, checkText } from '../utils/validators';

export const RegisterPage = () => {
  const { register } = useAuth();
  const { fieldLimits } = useConfig();
  const state = useNavigationState();
  const form = useForm(
    { name: '', email: '', password: '', confirmPassword: '' },
    {
      name: (value) => checkText(value, 'your name', fieldLimits.NAME_MAX),
      email: checkEmail,
      password: (value) => checkNewPassword(value, fieldLimits),
      confirmPassword: (value, { password }) =>
        value === password ? undefined : 'The passwords are not the same',
    },
  );

  return (
    <AuthForm
      form={form}
      title="Create your account"
      description="Rent books and follow your due dates in one place."
      submitLabel="Create account"
      onSubmit={({ name, email, password }) => register({ name, email, password })}
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" state={state} className="strong-link">
            Log in
          </Link>
        </>
      }
    >
      <TextField {...form.field('name')} label="Full name" autoComplete="name" />
      <TextField {...form.field('email')} label="Email" type="email" autoComplete="email" />
      <TextField
        {...form.field('password')}
        label="Password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${fieldLimits.PASSWORD_MIN} characters`}
      />
      <TextField
        {...form.field('confirmPassword')}
        label="Repeat password"
        type="password"
        autoComplete="new-password"
      />
    </AuthForm>
  );
};
