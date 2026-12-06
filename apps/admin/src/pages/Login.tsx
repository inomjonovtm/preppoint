import { useState, type FormEvent } from 'react';
import { Logo } from '../logo';
import { ApiError } from '../api';
import { useAuth } from '../auth';
import { Button, Field } from '../ui';

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totp, setTotp] = useState('');
  const [needTotp, setNeedTotp] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await login(email, password, totp || undefined);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'totp_required') setNeedTotp(true);
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="login">
      <div className="login-art" aria-hidden="true">
        <div className="la la-sat">SAT</div>
        <div className="la la-ielts">IELTS</div>
        <div className="la la-mil">Milliy sertifikat</div>
      </div>
      <form className="login-card" onSubmit={submit}>
        <div className="logo logo-dark">
          <Logo size={30} />
          <small>admin</small>
        </div>
        <div>
          <h1>Kirish</h1>
          <p className="mut">Kontent, foydalanuvchilar va to'lovlarni boshqarish</p>
        </div>
        <Field label="Email">
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </Field>
        <Field label="Parol">
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {needTotp && (
          <Field label="2FA kodi" hint="Autentifikator ilovasidagi 6 xonali kod">
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={totp} onChange={(e) => setTotp(e.target.value.replace(/\D/g, ''))} className="otp" />
          </Field>
        )}
        {err && (
          <div className="alert" role="alert">
            {err}
          </div>
        )}
        <Button type="submit" kind="ink" disabled={busy} className="btn-block">
          {busy ? 'Tekshirilmoqda…' : 'Kirish'}
        </Button>
      </form>
    </div>
  );
}
