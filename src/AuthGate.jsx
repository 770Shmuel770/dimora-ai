import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from './lib/supabase.js';
import { LockKeyhole, Mail, UserRound, LogOut, X, ShieldCheck, UserPlus, LogIn, Settings } from 'lucide-react';

export default function AuthGate({ children }) {
  const [portalTarget, setPortalTarget] = useState(null);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [open, setOpen] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setPortalTarget(document.querySelector('.topbar-actions'));
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({data}) => {
      if (!alive) return;
      setSession(data?.session ?? null);
    });
    const {data: listener} = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) setProfile(null);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!session?.user) { setProfile(null); return; }
    let alive = true;
    supabase.from('profiles').select('display_name, role').eq('id', session.user.id).maybeSingle()
      .then(({data}) => { if (alive) setProfile(data || null); });
    return () => { alive = false; };
  }, [session]);

  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      if (isSignup) {
        if (!name.trim()) throw new Error('יש להזין שם לתצוגה.');
        const {data, error: e} = await supabase.auth.signUp({
          email: email.trim(), password,
          options: {data: {name: name.trim()}}
        });
        if (e) throw e;
        if (data.session) {
          setMessage('החשבון נוצר בהצלחה. התפקיד נקבע אוטומטית במערכת.');
          setOpen(false);
        } else {
          setMessage('נשלח מייל לאישור ההרשמה. לאחר האישור אפשר להתחבר.');
        }
      } else {
        const {error: e} = await supabase.auth.signInWithPassword({email: email.trim(), password});
        if (e) throw e;
        setOpen(false);
      }
    } catch (e) { setError(e.message || 'אירעה שגיאה. נסה שוב.'); }
    finally { setBusy(false); }
  };

  const signOut = async () => {
    const {error: e} = await supabase.auth.signOut();
    if (e) setError(e.message);
  };

  return <>
    {children}
    {portalTarget && createPortal(<div className="auth-entry" dir="rtl">
      {session ? <>
        <div className="auth-user-chip">
          <span className="auth-user-avatar">{(profile?.display_name || session.user.email || 'מ').charAt(0).toUpperCase()}</span>
          <span className="auth-user-info"><b>{profile?.display_name || session.user.email}</b><small>{profile?.role === 'admin' ? 'מנהל מערכת' : 'משתמש רשום'}</small></span>
          {profile?.role === 'admin' && <>
            <ShieldCheck size={16} className="auth-admin-mark"/>
            <button className="auth-admin-button" onClick={()=>window.dispatchEvent(new CustomEvent('dimora:navigate', {detail:'ניהול'}))}><Settings size={15}/> ניהול</button>
          </>}
          <button className="auth-logout" onClick={signOut} title="התנתקות" aria-label="התנתקות"><LogOut size={15}/></button>
        </div>
      </> : <div className="auth-entry-actions">
        <button className="auth-entry-login" onClick={()=>{setIsSignup(false);setOpen(true);setError('');setMessage('');}}><LogIn size={15}/> התחברות</button>
        <button className="auth-entry-signup" onClick={()=>{setIsSignup(true);setOpen(true);setError('');setMessage('');}}><UserPlus size={15}/> הרשמה</button>
      </div>}
      {message && <div className="auth-entry-message" role="status">{message}<button onClick={()=>setMessage('')} aria-label="סגירה">×</button></div>}
    </div>, portalTarget)}
    {open && <div className="auth-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
      <section className="auth-card auth-modal-card" dir="rtl" role="dialog" aria-modal="true" aria-label={isSignup?'הרשמה':'התחברות'}>
        <button className="auth-modal-close" onClick={()=>setOpen(false)} aria-label="סגירה"><X size={18}/></button>
        <div className="auth-mark">D</div>
        <div className="auth-eyebrow">DIMORA AI ACCOUNT</div>
        <h1>{isSignup ? 'יוצרים חשבון' : 'ברוכים השבים'}</h1>
        <p className="auth-subtitle">{isSignup ? 'הצטרפו ל־DIMORA AI ושמרו את סביבת היצירה שלכם.' : 'התחברו כדי להמשיך אל סביבת היצירה שלכם.'}</p>
        <form onSubmit={submit}>
          {isSignup && <label><span>שם לתצוגה</span><div className="auth-input"><UserRound size={17}/><input value={name} onChange={e=>setName(e.target.value)} placeholder="השם שלך" maxLength={40} required/></div></label>}
          <label><span>כתובת דוא״ל</span><div className="auth-input"><Mail size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com" autoComplete="email" required/></div></label>
          <label><span>סיסמה</span><div className="auth-input"><LockKeyhole size={17}/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="לפחות 6 תווים" minLength={6} autoComplete={isSignup?'new-password':'current-password'} required/></div></label>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy?'רק רגע...':isSignup?'יצירת חשבון':'התחברות'}</button>
        </form>
        <button className="auth-switch" onClick={()=>{setIsSignup(v=>!v);setError('');}}>{isSignup?'כבר יש לך חשבון? התחברות':'אין לך חשבון? הרשמה'}</button>
        <div className="auth-safe-note"><LockKeyhole size={13}/> תפקיד המשתמש נקבע בצד השרת.</div>
      </section>
    </div>}
  </>;
}
