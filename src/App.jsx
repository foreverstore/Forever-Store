import React, { useEffect, useMemo, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendEmailVerification } from 'firebase/auth';
import { getFirestore, collection, doc, onSnapshot, addDoc, setDoc, updateDoc, deleteDoc, getDoc, serverTimestamp, query, collectionGroup, where } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyAgnFbPC4kJuvt0Sb9RVC1i-LsY5pBY2gQ',
  authDomain: 'forever-store-87c1b.firebaseapp.com',
  projectId: 'forever-store-87c1b',
  storageBucket: 'forever-store-87c1b.firebasestorage.app',
  messagingSenderId: '789510276329',
  appId: '1:789510276329:web:49810800e9511909c61c78'
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const APP_ID = 'forever-store-xyz';
const productsRef = collection(db, 'artifacts', APP_ID, 'public', 'data', 'products');
const ordersPath = (uid) => collection(db, 'artifacts', APP_ID, 'users', uid, 'orders');
const adminEmail = 'needsyouw@gmail.com';

function money(value) { return Number(value || 0).toFixed(2) + ' د.أ'; }
function friendlyError(error) {
  const code = error?.code || '';
  if (code.includes('permission-denied')) return 'ما عندك صلاحية لهالعملية. تأكد من قواعد Firestore.';
  if (code.includes('unavailable')) return 'الاتصال بقاعدة البيانات غير متاح. جرّب بعد شوي.';
  if (code.includes('auth/invalid-credential')) return 'الإيميل أو كلمة المرور مش صحيحة.';
  if (code.includes('auth/email-already-in-use')) return 'هذا الإيميل مسجل من قبل.';
  if (code.includes('auth/weak-password')) return 'كلمة المرور لازم تكون 6 أحرف على الأقل.';
  if (code.includes('auth/network-request-failed')) return 'فشل الاتصال. افحص الإنترنت.';
  return error?.message || 'صار خطأ غير متوقع.';
}

export default function App() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('الكل');
  const [tab, setTab] = useState('store');
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [orderForm, setOrderForm] = useState({ name: '', phone: '', note: '' });
  const [adminProduct, setAdminProduct] = useState({ id: '', name: '', category: 'اشتراكات', price: '', description: '', imageUrl: '', deliveryInfo: '' });
  const [deliveryDrafts, setDeliveryDrafts] = useState({});

  const isAdmin = !!user && user.email?.toLowerCase() === adminEmail && user.emailVerified;

  useEffect(() => onAuthStateChanged(auth, (next) => { setUser(next); setLoading(false); }), []);
  useEffect(() => {
    return onSnapshot(productsRef, (snap) => {
      setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => !p.archived).sort((a,b) => String(a.name).localeCompare(String(b.name), 'ar')));
    }, (e) => setNotice(friendlyError(e)));
  }, []);
  useEffect(() => {
    if (!user) { setOrders([]); return; }
    return onSnapshot(ordersPath(user.uid), (snap) => setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))), (e) => setNotice(friendlyError(e)));
  }, [user]);
  useEffect(() => {
    if (!isAdmin) { setAdminOrders([]); return; }
    const q = query(collectionGroup(db, 'orders'), where('kind', '==', 'store-order'));
    return onSnapshot(q, (snap) => setAdminOrders(snap.docs.map(d => ({ id: d.id, uid: d.ref.parent.parent?.id, ...d.data(), ref: d.ref })).sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))), (e) => setNotice('تعذر تحميل الطلبات: ' + friendlyError(e)));
  }, [isAdmin]);

  const categories = useMemo(() => ['الكل', ...new Set(products.map(p => p.category).filter(Boolean))], [products]);
  const filtered = products.filter(p => (category === 'الكل' || p.category === category) && [p.name,p.description,p.category].join(' ').toLowerCase().includes(search.toLowerCase()));

  async function submitAuth(e) {
    e.preventDefault(); setBusy(true); setNotice('');
    try {
      if (authMode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(cred.user);
        setNotice('أنشأنا حسابك. افحص بريدك واضغط رابط التفعيل.');
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        setNotice('أهلاً بعودتك.');
      }
      setAuthOpen(false); setPassword('');
    } catch (e) { setNotice(friendlyError(e)); } finally { setBusy(false); }
  }
  async function submitOrder(e) {
    e.preventDefault();
    if (!user) { setAuthMode('login'); setAuthOpen(true); return; }
    if (!selected) return;
    setBusy(true);
    try {
      await addDoc(ordersPath(user.uid), {
        kind: 'store-order', uid: user.uid, email: user.email || '',
        customerName: orderForm.name.trim(), phone: orderForm.phone.trim(),
        note: orderForm.note.trim(), productId: selected.id,
        productName: selected.name, price: Number(selected.price),
        status: 'بانتظار التحويل', deliveryInfo: '',
        createdAt: serverTimestamp()
      });
      setSelected(null); setOrderForm({ name: '', phone: '', note: '' });
      setTab('orders'); setNotice('وصل طلبك! حوّل المبلغ عبر CliQ، ورح نراجع الطلب ونتواصل معك.');
    } catch (e) { setNotice(friendlyError(e)); } finally { setBusy(false); }
  }
  async function saveProduct(e) {
    e.preventDefault(); setBusy(true);
    try {
      const { id, deliveryInfo, ...fields } = adminProduct;
      const payload = { name: fields.name.trim(), category: fields.category.trim(), price: Number(fields.price), description: fields.description.trim(), imageUrl: fields.imageUrl.trim(), updatedAt: serverTimestamp(), archived: false };
      if (!payload.name || !payload.category || !Number.isFinite(payload.price) || payload.price <= 0) throw new Error('تأكد من اسم المنتج والقسم والسعر.');
      let productId = id;
      if (id) await updateDoc(doc(productsRef, id), payload);
      else { const created = await addDoc(productsRef, { ...payload, createdAt: serverTimestamp() }); productId = created.id; }
      if (deliveryInfo.trim()) await setDoc(doc(db, 'artifacts', APP_ID, 'private', 'productSecrets', productId), { deliveryInfo: deliveryInfo.trim(), updatedAt: serverTimestamp() });
      setAdminProduct({ id: '', name: '', category: 'اشتراكات', price: '', description: '', imageUrl: '', deliveryInfo: '' });
      setNotice('تم حفظ المنتج.');
    } catch (e) { setNotice(friendlyError(e)); } finally { setBusy(false); }
  }
  async function editProduct(p) {
    setBusy(true);
    try {
      const secret = await getDoc(doc(db, 'artifacts', APP_ID, 'private', 'productSecrets', p.id));
      setAdminProduct({ id: p.id, name: p.name || '', category: p.category || '', price: String(p.price || ''), description: p.description || '', imageUrl: p.imageUrl || '', deliveryInfo: secret.exists() ? secret.data().deliveryInfo || '' : '' });
      setTab('admin');
    } catch (e) { setNotice(friendlyError(e)); } finally { setBusy(false); }
  }
  async function fulfillOrder(order) {
    const deliveryInfo = deliveryDrafts[order.id] ?? order.deliveryInfo ?? '';
    setBusy(true);
    try {
      await updateDoc(order.ref, { deliveryInfo: deliveryInfo.trim(), status: deliveryInfo.trim() ? 'تم التسليم' : 'قيد المراجعة', updatedAt: serverTimestamp() });
      setNotice('تم تحديث الطلب.');
    } catch (e) { setNotice(friendlyError(e)); } finally { setBusy(false); }
  }
  async function removeProduct(id) {
    if (!confirm('تأكيد حذف المنتج؟')) return;
    try { await deleteDoc(doc(productsRef, id)); setNotice('تم حذف المنتج.'); } catch(e) { setNotice(friendlyError(e)); }
  }

  if (loading) return <div className="screen-message">لحظة، بنجهّز المتجر…</div>;
  return <div className="site" dir="rtl">
    <header className="topbar">
      <a className="brand" href="#" onClick={e => { e.preventDefault(); setTab('store'); }}>
        <span className="brand-mark">F</span><span><b>Forever Store</b><small>اختيارات رقمية، بسعر واضح.</small></span>
      </a>
      <nav className="desktop-nav">
        <button className={tab==='store'?'active':''} onClick={()=>setTab('store')}>المتجر</button>
        {user && <button className={tab==='orders'?'active':''} onClick={()=>setTab('orders')}>طلباتي</button>}
        {isAdmin && <button className={tab==='admin'?'active':''} onClick={()=>setTab('admin')}>الإدارة</button>}
      </nav>
      <div className="account-actions">
        {user ? <><span className="user-email">{user.email}</span><button className="button button-light" onClick={()=>signOut(auth)}>خروج</button></> : <button className="button button-dark" onClick={()=>{setAuthMode('login');setAuthOpen(true);}}>دخول</button>}
      </div>
    </header>
    <main>
      {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="إغلاق">×</button></div>}
      {tab==='store' && <>
        <section className="intro">
          <div><p className="eyebrow">FOREVER STORE · JORDAN</p><h1>أغراضك الرقمية،<br/>ببساطة.</h1><p className="intro-copy">اشتراكات وألعاب رقمية بأسعار واضحة. اختار اللي بناسبك، وابعت طلبك، والباقي علينا.</p><a className="text-link" href="#catalog">تصفّح المنتجات <span>←</span></a></div>
          <div className="intro-note"><span className="note-dot"></span><b>الدفع عبر CliQ</b><p>كل طلب بنراجعه يدويًا قبل التسليم. ما في خصم أو دفع تلقائي.</p></div>
        </section>
        <section id="catalog" className="catalog">
          <div className="section-heading"><div><p className="eyebrow">CATALOG</p><h2>المنتجات</h2></div><span className="muted">{filtered.length} منتج</span></div>
          <div className="filters"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="دوّر على منتج…" aria-label="بحث عن منتج"/><div className="category-list">{categories.map(c=><button key={c} className={category===c?'chosen':''} onClick={()=>setCategory(c)}>{c}</button>)}</div></div>
          {filtered.length ? <div className="product-grid">{filtered.map(p=><article className="product-card" key={p.id}>
            {p.imageUrl ? <img className="product-image" src={p.imageUrl} alt={p.name}/> : <div className="product-placeholder"><span>F</span></div>}
            <div className="product-info"><span className="product-category">{p.category}</span><h3>{p.name}</h3><p>{p.description || 'منتج رقمي متوفر للطلب.'}</p><div className="product-bottom"><b>{money(p.price)}</b><button className="button button-dark" onClick={()=>setSelected(p)}>اطلب الآن</button></div></div>
          </article>)}</div> : <div className="empty"><b>ما لقينا منتجات</b><p>جرّب كلمة ثانية أو غيّر القسم.</p></div>}
        </section>
      </>}
      {tab==='orders' && <section className="page-section"><p className="eyebrow">YOUR ORDERS</p><h2>طلباتي</h2>{orders.length ? <div className="orders-list">{orders.map(o=><article className="order-card" key={o.id}><div><b>{o.productName}</b><p>{o.status}</p>{o.deliveryInfo && <div className="delivery"><span>{o.deliveryInfo}</span><button onClick={()=>navigator.clipboard?.writeText(o.deliveryInfo)}>نسخ</button></div>}</div><strong>{money(o.price)}</strong></article>)}</div>:<div className="empty">لسّه ما عندك طلبات.</div>}</section>}
      {tab==='admin' && isAdmin && <section className="page-section admin-page"><p className="eyebrow">STORE CONTROL</p><h2>إدارة المتجر</h2><form className="admin-form" onSubmit={saveProduct}><h3>{adminProduct.id?'تعديل منتج':'إضافة منتج'}</h3><input required placeholder="اسم المنتج" value={adminProduct.name} onChange={e=>setAdminProduct({...adminProduct,name:e.target.value})}/><div className="form-row"><input required placeholder="القسم" value={adminProduct.category} onChange={e=>setAdminProduct({...adminProduct,category:e.target.value})}/><input required type="number" min="0.01" step="0.01" placeholder="السعر بالدينار" value={adminProduct.price} onChange={e=>setAdminProduct({...adminProduct,price:e.target.value})}/></div><input placeholder="رابط صورة المنتج (اختياري)" value={adminProduct.imageUrl} onChange={e=>setAdminProduct({...adminProduct,imageUrl:e.target.value})}/><textarea placeholder="وصف مختصر" value={adminProduct.description} onChange={e=>setAdminProduct({...adminProduct,description:e.target.value})}/><textarea placeholder="بيانات التسليم (خاصة بالإدارة)" value={adminProduct.deliveryInfo} onChange={e=>setAdminProduct({...adminProduct,deliveryInfo:e.target.value})}/><div className="form-row"><button className="button button-dark" disabled={busy}>حفظ المنتج</button><button type="button" className="button button-light" onClick={()=>setAdminProduct({id:'',name:'',category:'اشتراكات',price:'',description:'',imageUrl:'',deliveryInfo:''})}>إلغاء</button></div></form><h3 className="subheading">المنتجات الحالية</h3><div className="admin-products">{products.map(p=><div key={p.id}><span>{p.name} · {money(p.price)}</span><div><button onClick={()=>editProduct(p)}>تعديل</button><button onClick={()=>removeProduct(p.id)}>حذف</button></div></div>)}</div><h3 className="subheading">طلبات العملاء</h3><div className="orders-list">{adminOrders.map(o=><article className="admin-order" key={o.id}><div className="order-meta"><b>{o.productName}</b><span>{o.customerName} · {o.phone} · {o.email}</span><span>{money(o.price)} · {o.status}</span>{o.note && <p>{o.note}</p>}</div><textarea placeholder="اكتب بيانات التسليم بعد تأكيد التحويل" value={deliveryDrafts[o.id] ?? o.deliveryInfo ?? ''} onChange={e=>setDeliveryDrafts({...deliveryDrafts,[o.id]:e.target.value})}/><button className="button button-dark" onClick={()=>fulfillOrder(o)} disabled={busy}>حفظ وتحديث الطلب</button></article>)}</div></section>}
    </main>
    <footer><b>Forever Store</b><span>متجر رقمي مستقل · الأردن</span><a href="https://instagram.com/foreverstore.jo" target="_blank" rel="noreferrer">Instagram</a></footer>
    {selected && <div className="modal-backdrop" onClick={()=>setSelected(null)}><form className="modal" onSubmit={submitOrder} onClick={e=>e.stopPropagation()}><button type="button" className="modal-close" onClick={()=>setSelected(null)}>×</button><p className="eyebrow">NEW ORDER</p><h2>{selected.name}</h2><strong className="modal-price">{money(selected.price)}</strong><p className="modal-hint">بعد إرسال الطلب، حوّل المبلغ عبر CliQ. بنأكد التحويل يدويًا قبل التسليم.</p><label>اسمك<input required value={orderForm.name} onChange={e=>setOrderForm({...orderForm,name:e.target.value})}/></label><label>رقم واتساب<input required type="tel" value={orderForm.phone} onChange={e=>setOrderForm({...orderForm,phone:e.target.value})}/></label><label>ملاحظة (اختياري)<textarea value={orderForm.note} onChange={e=>setOrderForm({...orderForm,note:e.target.value})}/></label><button className="button button-dark full" disabled={busy}>{busy?'لحظة…':'إرسال الطلب'}</button></form></div>}
    {authOpen && <div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><form className="modal auth-modal" onSubmit={submitAuth} onClick={e=>e.stopPropagation()}><button type="button" className="modal-close" onClick={()=>setAuthOpen(false)}>×</button><p className="eyebrow">FOREVER ACCOUNT</p><h2>{authMode==='login'?'أهلاً بعودتك':'حساب جديد'}</h2><label>البريد الإلكتروني<input required type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>كلمة المرور<input required type="password" minLength="6" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="button button-dark full" disabled={busy}>{busy?'لحظة…':authMode==='login'?'تسجيل الدخول':'إنشاء حساب'}</button><button type="button" className="switch-auth" onClick={()=>setAuthMode(authMode==='login'?'register':'login')}>{authMode==='login'?'ما عندك حساب؟ أنشئ حساب':'عندك حساب؟ سجّل دخولك'}</button></form></div>}
  </div>;
}
