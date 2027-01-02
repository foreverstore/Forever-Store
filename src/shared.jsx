import React, { useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { createRoot } from 'react-dom/client';
import './shop.css';

const app = initializeApp({ apiKey: 'AIzaSyAgnFbPC4kJuvt0Sb9RVC1i-LsY5pBY2gQ', authDomain: 'forever-store-87c1b.firebaseapp.com', projectId: 'forever-store-87c1b', appId: '1:789510276329:web:49810800e9511909c61c78' });
export const auth = getAuth(app);
export const db = getFirestore(app);
export const ROOT = ['artifacts', 'forever-store-xyz'];
export const money = (n) => Number(n || 0).toFixed(2) + ' د.أ';
export const fils = (n) => Math.round(Number(n || 0) * 1000);
export const walletRef = (uid) => doc(db, ...ROOT, 'wallets', uid);
export const ordersRef = (uid) => collection(db, ...ROOT, 'users', uid, 'orders');

// undefined = لسا بيحمّل
export function useSession() {
  const [user, setUser] = useState(undefined);
  const [wallet, setWallet] = useState(null);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  useEffect(() => {
    setWallet(null);
    if (!user) return;
    return onSnapshot(walletRef(user.uid), (s) => {
      if (s.exists()) setWallet(s.data());
      else setDoc(walletRef(user.uid), { email: user.email, balance: 0, createdAt: serverTimestamp() }).catch(() => {});
    }, () => {});
  }, [user]);
  return { user, wallet };
}

export function Layout({ page, session, children }) {
  const base = page === 'store' ? './' : '../';
  const links = [['store', 'الرئيسية', base, '⌂'], ['wallet', 'المحفظة', base + 'wallet/', '◈'], ['orders', 'مشترياتي', base + 'orders/', '▤']];
  return (
    <div className="shop">
      <header className="bar">
        <a className="logo" href={base}><span>FS</span>Forever Store</a>
        <a className="balance" href={base + 'wallet/'}>{session.user ? money(session.wallet?.balance) : 'دخول'}</a>
      </header>
      {session.user?.email === 'needsyouw@gmail.com' && <a className="btn" href={base + 'admin/'}>لوحة الإدارة</a>}
      <main>{children}</main>
      <nav className="bottom">
        {links.map(([k, t, href, icon]) => <a key={k} href={href} className={page === k ? 'on' : ''}><i>{icon}</i>{t}</a>)}
      </nav>
    </div>
  );
}

export function AuthBox() {
  const [register, setRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  async function submit(e) {
    e.preventDefault();
    setMsg('');
    try {
      if (register) await createUserWithEmailAndPassword(auth, email.trim(), password);
      else await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setMsg('تعذر إتمام العملية، تأكد من البيانات.');
    }
  }
  async function reset() {
    await sendPasswordResetEmail(auth, email.trim()).catch(() => {});
    setMsg('إذا الإيميل مسجل رح يوصلك رابط.');
  }
  return (
    <form className="box" onSubmit={submit}>
      <h2>{register ? 'حساب جديد' : 'تسجيل الدخول'}</h2>
      <input type="email" required placeholder="البريد الإلكتروني" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" required minLength={register ? 8 : 6} placeholder="كلمة المرور" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button className="btn">{register ? 'إنشاء الحساب' : 'دخول'}</button>
      {msg && <p>{msg}</p>}
      <button type="button" className="link" onClick={() => setRegister(!register)}>{register ? 'عندي حساب' : 'إنشاء حساب جديد'}</button>
      <button type="button" className="link" onClick={reset}>نسيت كلمة المرور</button>
    </form>
  );
}

export const Logout = () => <button className="link" onClick={() => signOut(auth)}>تسجيل الخروج</button>;
export const mount = (node) => createRoot(document.getElementById('root')).render(node);
