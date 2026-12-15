import React, { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';
import { LockKeyhole, Mail, UserRound, LogOut, LoaderCircle } from 'lucide-react';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) setError(error.message);
      setSession(data?.session ?? null);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        const displayName = nextSession.user.user_metadata?.name || nextSession.user.email?.split('@')[0] || 'יוצר';
        try { localStorage.setItem('dimora-profile-name', displayName); } catch {}
      }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      if (isSignup) {
        if (!name.trim()) throw new Error('יש להזין שם לתצוגה.');
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { name: name.trim() } }
        });
        if (authError) throw authError;
        if (data.session) setMessage('החשבון נוצר בהצלחה. אפשר להתחיל להשתמש ב־DIMORA AI.');
        else setMessage('נשלח אליך מייל לאישור ההרשמה. אשר את כתובת הדוא״ל ואז התחבר.');
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
      }
    } catch (e) {
      setError(e.message || 'אירעה שגיאה. נסה שוב.');
    } finally { setBusy(false); }
  };

  const signOut = async () => {
    setBusy(true);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
    setBusy(false);
  };

  if (loading) return <div className="auth-loading"><LoaderCircle className="auth-spinner" size={28}/>טוען את DIMORA AI...</div>;

  if (session) return <><div className="auth-session-bar"><span><i/> מחובר: {session.user.email}</span><button onClick={signOut} disabled={busy}><LogOut size={14}/> התנתקות</button></div>{children}</>;

  return <main className="auth-screen" dir="rtl">
    <section className="auth-card">
      <div className="auth-mark">D</div>
      <div className="auth-eyebrow">CREATE BEYOND IMAGINATION</div>
      <h1>{isSignup ? 'יוצרים חשבון' : 'ברוכים השבים'}</h1>
      <p className="auth-subtitle">{isSignup ? 'הצטרפו ל־DIMORA AI ושמרו את סביבת היצירה שלכם.' : 'התחברו כדי להמשיך אל סביבת היצירה שלכם.'}</p>
      <form onSubmit={submit}>
        {isSignup && <label><span>שם לתצוגה</span><div className="auth-input"><UserRound size={17}/><input value={name} onChange={e=>setName(e.target.value)} placeholder="השם שלך" maxLength={40} required/></div></label>}
        <label><span>כתובת דוא״ל</span><div className="auth-input"><Mail size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com" autoComplete="email" required/></div></label>
        <label><span>סיסמה</span><div className="auth-input"><LockKeyhole size={17}/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="לפחות 6 תווים" minLength={6} autoComplete={isSignup ? 'new-password' : 'current-password'} required/></div></label>
        {error && <div className="auth-error" role="alert">{error}</div>}
        {message && <div className="auth-message" role="status">{message}</div>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'רק רגע...' : isSignup ? 'יצירת חשבון' : 'התחברות'}</button>
      </form>
      <button className="auth-switch" onClick={()=>{setIsSignup(v=>!v);setError('');setMessage('');}}>{isSignup ? 'כבר יש לך חשבון? התחברות' : 'אין לך חשבון? הרשמה'}</button>
      <div className="auth-safe-note"><LockKeyhole size={13}/> החשבון והנתונים האישיים מוגנים באמצעות Supabase.</div>
    </section>
  </main>;
}
