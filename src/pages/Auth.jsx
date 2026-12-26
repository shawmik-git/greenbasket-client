import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useApp } from '../context.jsx';
import { Field, Spinner } from '../lib/ui.jsx';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export const passwordError = (value) => {
  if (value.length < 6) return 'Must be at least 6 characters long';
  if (!/[A-Z]/.test(value)) return 'Must contain an uppercase letter';
  if (!/[a-z]/.test(value)) return 'Must contain a lowercase letter';
  return '';
};

function GoogleButton({ role }) {
  const { login, toast } = useApp();
  const box = useRef(null);
  const roleRef = useRef(role);
  roleRef.current = role;
  useEffect(() => {
    if (!CLIENT_ID) return;
    const render = () => {
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: async ({ credential }) => {
          try {
            login(await api('/auth/google', { method: 'POST', body: { credential, role: roleRef.current } }));
          } catch (error) {
            toast(error.message, 'error');
          }
        },
      });
      if (box.current) window.google.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', width: 280 });
    };
    if (window.google?.accounts) return render();
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = render;
    script.onerror = () => toast('Could not load Google sign-in', 'error');
    document.head.append(script);
  }, []);
  if (!CLIENT_ID) return null;
  return <><div className="divider">or</div><div className="google" ref={box} /></>;
}

const AuthCard = ({ title, children }) => (
  <div className="container section"><div className="card auth"><h1>{title}</h1>{children}</div></div>
);

/** Shared submit handling: busy state and error toast. */
function useSubmit(action) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      await action(values);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return { busy, submit };
}

export function Login() {
  const { user, login } = useApp();
  const from = useLocation().state?.from;
  const { busy, submit } = useSubmit(async (values) => login(await api('/auth/login', { method: 'POST', body: values })));
  if (user) return <Navigate to={from || '/dashboard'} replace />;
  return (
    <AuthCard title="Welcome back">
      <form onSubmit={submit}>
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required autoComplete="current-password" />
        <Link className="small" to="/forgot-password">Forgot password?</Link>
        <button className="btn" disabled={busy}>{busy ? <Spinner /> : 'Login'}</button>
      </form>
      <GoogleButton />
      <p>New here? <Link to="/register" state={{ from }}>Register</Link></p>
    </AuthCard>
  );
}

export function Register() {
  const { user, toast } = useApp();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const error = password && passwordError(password);
  const { busy, submit } = useSubmit(async (values) => {
    const problem = passwordError(values.password);
    if (problem) throw new Error(problem);
    await api('/auth/register', { method: 'POST', body: values });
    toast('Registration successful. Please log in.');
    navigate('/login', { state: { from } });
  });
  if (user) return <Navigate to={from || '/dashboard'} replace />;
  return (
    <AuthCard title="Create your account">
      <form onSubmit={submit}>
        <Field label="Name" name="name" required maxLength={80} />
        <Field label="Email" name="email" type="email" required />
        <Field label="Photo URL" name="photo" type="url" placeholder="https://…" />
        <Field label="Password" name="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} error={error} autoComplete="new-password" />
        <Field label="Role" name="role" as="select" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="customer">Normal User</option>
          <option value="manager">Store Manager</option>
        </Field>
        <button className="btn" disabled={busy || Boolean(error)}>{busy ? <Spinner /> : 'Register'}</button>
      </form>
      <GoogleButton role={role} />
      <p>Already registered? <Link to="/login" state={{ from }}>Login</Link></p>
    </AuthCard>
  );
}

export function ForgotPassword() {
  const { toast } = useApp();
  const { busy, submit } = useSubmit(async (values) => toast((await api('/auth/forgot-password', { method: 'POST', body: values })).message));
  return (
    <AuthCard title="Forgot password">
      <form onSubmit={submit}>
        <Field label="Email" name="email" type="email" required />
        <button className="btn" disabled={busy}>{busy ? <Spinner /> : 'Send reset link'}</button>
      </form>
      <p><Link to="/login">Back to login</Link></p>
    </AuthCard>
  );
}

export function ResetPassword() {
  const { toast, logout } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [password, setPassword] = useState('');
  const { busy, submit } = useSubmit(async () => {
    const data = await api('/auth/reset-password', { method: 'POST', body: { password, token: params.get('token') } });
    logout();
    toast(data.message);
    navigate('/login');
  });
  const error = password && passwordError(password);
  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={submit}>
        <Field label="New password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} error={error} />
        <button className="btn" disabled={busy || Boolean(error)}>{busy ? <Spinner /> : 'Update password'}</button>
      </form>
    </AuthCard>
  );
}
