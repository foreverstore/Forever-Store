import React, { useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { createRoot } from 'react-dom/client';
import { FaWhatsapp, FaInstagram } from 'react-icons/fa6';
import './shop.css';

const app = initializeApp({ apiKey: 'AIzaSyAgnFbPC4kJuvt0Sb9RVC1i-LsY5pBY2gQ', authDomain: 'forever-store-87c1b.firebaseapp.com', projectId: 'forever-store-87c1b', appId: '1:789510276329:web:49810800e9511909c61c78' });
export const auth = getAuth(app);
export const db = getFirestore(app);
export const ROOT = ['artifacts', 'forever-store-xyz'];
export const money = (n) => Number(n || 0).toFixed(2) + ' د.أ';
export const fils = (n) => Math.round(Number(n || 0) * 1000);
export const walletRef = (uid) => doc(db, ...ROOT, 'wallets', uid);
export const ordersRef = (uid) => collection(db, ...ROOT, 'users', uid, 'orders');

export function useSettings() {
  const [settings, setSettings] = useState({});
  useEffect(() => onSnapshot(doc(db, ...ROOT, 'public', 'data', 'settings', 'store'), (s) => setSettings(s.data() || {}), () => {}), []);
  return settings;
}

// 07XXXXXXXX → 9627XXXXXXXX
export const waLink = (number, text = '') => `https://wa.me/${String(number || '').replace(/\D/g, '').replace(/^00/, '').replace(/^07/, '9627')}${text && '?text=' + encodeURIComponent(text)}`;

const instaName = (v) => v.trim().replace(/^.*instagram\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0];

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

function ReviewStrip(){const [reviews,setReviews]=useState([]);useEffect(()=>onSnapshot(collection(db,...ROOT,'public','data','reviews'),snap=>setReviews(snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)).slice(0,25)),()=>setReviews([])),[]);if(!reviews.length)return null;const cards=[...reviews,...reviews];return <section className="reviews-section"><div className="reviews-heading"><h2>آراء عملائنا</h2><span>نورتوا Forever</span></div><div className="reviews-window"><div className="reviews-track">{cards.map((r,i)=><article className="review-card" key={r.id+'-'+i}><div className="review-top"><span className="review-avatar">{(String(r.customerName||'?').trim()[0]||'?').toUpperCase()}</span><b>{r.customerName}</b><span className="review-stars">{'★'.repeat(Math.max(1,Math.min(5,Number(r.rating)||0)))}</span></div><small>{r.productName||'تجربة شراء'}</small><p>{r.comment}</p></article>)}</div></div></section>;}
export function Layout({ page, session, children }) {
  const settings = useSettings();
  useEffect(() => {
    if (/^#[0-9a-f]{6}$/i.test(settings.color || '')) document.documentElement.style.setProperty('--accent', settings.color);
  }, [settings.color]);
  const base = page === 'store' ? './' : '../';
  const links = [['store', 'الرئيسية', base, '⌂'], ['wallet', 'المحفظة', base + 'wallet/', '◈'], ['orders', 'مشترياتي', base + 'orders/', '▤']];
  return (
    <div className="shop">
      <header className="bar">
        <a className="logo" href={base}>{settings.logo ? <img src={settings.logo} alt="" /> : <span>FS</span>}{settings.name || 'Forever Store'}</a>
        <a className="balance" href={base + 'wallet/'}>{session.user ? money(session.wallet?.balance) : 'دخول'}</a>
      </header>
      {session.user?.email === 'needsyouw@gmail.com' && session.user.emailVerified && <a className="btn" href={base + 'admin/'}>لوحة الإدارة</a>}
      {settings.notice && <p className="box">{settings.notice}</p>}
      <main>{children}</main>
      {page === 'store' && <ReviewStrip />}
      <footer>
        <div className="footer-channel-title">قنوات التواصل</div>
        {(settings.contacts || []).filter((c) => c.number).map((c, i) => (
          <a key={i} className="social wa" href={waLink(c.number)} target="_blank" rel="noopener noreferrer" aria-label={c.label || 'واتساب'}><FaWhatsapp /></a>
        ))}
        {settings.instagram && <a className="social ig" href={'https://instagram.com/' + encodeURIComponent(instaName(settings.instagram))} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><FaInstagram /></a>}
        <div className="footer-policy-grid">{(settings.policies || []).slice(0, 6).map((p, i) => p && String(p.title || '').trim() && String(p.content || '').trim() ? <a key={i} href={base + 'terms/#policy-' + i}>{p.title}</a> : null)}</div>
      </footer>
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
