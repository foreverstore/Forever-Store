react
import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  signInWithCustomToken,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  onSnapshot,
  collection
} from 'firebase/firestore';
import {
  ShieldCheck,
  Wallet,
  Search,
  Plus,
  Trash2,
  Edit3,
  LogOut,
  Lock,
  Mail,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Gamepad2
} from 'lucide-react';

const firebaseConfig = typeof __firebase_config !== 'undefined'
  ? JSON.parse(__firebase_config)
  : {
      apiKey: import.meta.env?.VITE_FIREBASE_API_KEY || 'AIzaSyAgnFbPC4kJuvt0Sb9RVC1i-LsY5pBY2gQ',
      authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || 'forever-store-87c1b.firebaseapp.com',
      projectId: import.meta.env?.VITE_FIREBASE_PROJECT_ID || 'forever-store-87c1b',
      storageBucket: import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET || 'forever-store-87c1b.firebasestorage.app',
      messagingSenderId: import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID || '789510276329',
      appId: import.meta.env?.VITE_FIREBASE_APP_ID || '1:789510276329:web:49810800e9511909c61c78',
      measurementId: import.meta.env?.VITE_FIREBASE_MEASUREMENT_ID || 'G-NPVKH0V0HF'
    };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined'
  ? __app_id
  : (import.meta.env?.VITE_APP_ID || 'forever-store-xyz');

const ADMIN_EMAILS = ['needsyouw@gmail.com'];
const sanitizeInput = (str) => (typeof str === 'string' ? str.replace(/[<>]/g, '').trim() : '');

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [profiles, setProfiles] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(['اشتراك البلس', 'الألعاب الرقمية', 'حسابات الستيم']);
  const [paymentMethods, setPaymentMethods] = useState([
    { id: 'cliq', name: 'كليك (CliQ)', details: 'Alias: FOREVERSTORE — أرسل التحويل ثم تواصل على الواتساب مع إيميلك.' },
    { id: 'rajhi', name: 'بنك الراجحي', details: 'تحويل بنكي لحساب بنك الراجحي — أرسل الإيصال وإيميلك عبر الواتساب لتأكيد الشحن فوراً.' }
  ]);
  const [theme, setTheme] = useState({
    primaryColor: '#4f46e5',
    accentColor: '#10b981',
    bgColor: '#0c0f14'
  });

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newPayment, setNewPayment] = useState({ name: '', details: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [topupAmount, setTopupAmount] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'الألعاب الرقمية',
    price: '',
    description: '',
    deliveryInfo: '',
    badge: 'تسليم فوري'
  });

  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const isAuthorized = useMemo(() => {
    if (!user || user.isAnonymous) return false;
    return ADMIN_EMAILS.includes((user.email || '').toLowerCase());
  }, [user]);

  useEffect(() => {
    const init = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        try {
          await signInWithCustomToken(auth, __initial_auth_token);
        } catch (e) {
          console.error(e);
        }
      }
    };
    init();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user || !isAuthorized) return;

    const unsubProfiles = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', 'profiles'),
      (snap) => setProfiles(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    const unsubProducts = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', 'products'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setProducts(list);
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'main'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.categories)) setCategories(data.categories);
          if (Array.isArray(data.paymentMethods)) setPaymentMethods(data.paymentMethods);
          if (data.theme) setTheme((prev) => ({ ...prev, ...data.theme }));
        }
      }
    );

    return () => {
      unsubProfiles();
      unsubProducts();
      unsubSettings();
    };
  }, [user, isAuthorized]);

  const saveSettings = async (updates) => {
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'main'),
        { categories, paymentMethods, theme, ...updates },
        { merge: true }
      );
      showToast('تم حفظ الإعدادات وتطبيقها على الموقع فوراً!');
    } catch {
      showToast('تعذّر حفظ الإعدادات.', 'error');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const clean = sanitizeInput(newCategoryName);
    if (!clean || categories.includes(clean)) return;
    const updated = [...categories, clean];
    setCategories(updated);
    setNewCategoryName('');
    await saveSettings({ categories: updated });
  };

  const handleDeleteCategory = async (catName) => {
    const updated = categories.filter((c) => c !== catName);
    setCategories(updated);
    await saveSettings({ categories: updated });
  };

  const handleAddPayment = async (e) => {
    e.preventDefault();
    if (!newPayment.name.trim()) return;
    const updated = [
      ...paymentMethods,
      { id: `pay_${Date.now()}`, name: sanitizeInput(newPayment.name), details: sanitizeInput(newPayment.details) }
    ];
    setPaymentMethods(updated);
    setNewPayment({ name: '', details: '' });
    await saveSettings({ paymentMethods: updated });
  };

  const handleDeletePayment = async (id) => {
    const updated = paymentMethods.filter((m) => m.id !== id);
    setPaymentMethods(updated);
    await saveSettings({ paymentMethods: updated });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, sanitizeInput(email).toLowerCase(), password);
      if (!ADMIN_EMAILS.includes((cred.user.email || '').toLowerCase())) {
        await signOut(auth);
        setLoginError('هذا الحساب غير مصرّح له بدخول لوحة الإدارة.');
      }
    } catch {
      setLoginError('بيانات الدخول غير صحيحة.');
    } finally {
      setLoginLoading(false);
    }
  };

  const filteredProfiles = useMemo(() => {
    const q = sanitizeInput(searchQuery).toLowerCase();
    if (!q) return profiles;
    return profiles.filter((p) => (p.email && p.email.toLowerCase().includes(q)) || (p.phone && p.phone.includes(q)));
  }, [profiles, searchQuery]);

  const handleAddBalance = async (prof) => {
    const amount = parseFloat(topupAmount);
    if (isNaN(amount) || amount <= 0) {
      showToast('أدخل مبلغاً صحيحاً.', 'error');
      return;
    }
    const newBal = Number(((prof.balance || 0) + amount).toFixed(2));
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'profiles', prof.uid || prof.id), { balance: newBal });
    setTopupAmount('');
    showToast(`تم شحن ${amount} د.أ لحساب ${prof.email || prof.phone}.`);
  };

  const handleSavePrice = async (id) => {
    const p = parseFloat(editPrice);
    if (isNaN(p) || p < 0) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'products', id), { price: p });
    setEditingId(null);
    showToast('تم تحديث السعر.');
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price) return;
    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'products'), {
      name: sanitizeInput(newProduct.name),
      category: sanitizeInput(newProduct.category),
      price: parseFloat(newProduct.price),
      originalPrice: parseFloat(newProduct.price),
      description: sanitizeInput(newProduct.description),
      deliveryInfo: sanitizeInput(newProduct.deliveryInfo),
      badge: sanitizeInput(newProduct.badge),
      inStock: true,
      createdAt: Date.now()
    });
    setNewProduct({ name: '', category: categories[0] || 'الألعاب الرقمية', price: '', description: '', deliveryInfo: '', badge: 'تسليم فوري' });
    showToast('تمت إضافة المنتج!');
  };

  const handleDeleteProduct = async (id) => {
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'products', id));
    showToast('تم حذف المنتج.');
  };

  if (!authReady) {
    return <div className="min-h-screen bg-[#0c0f14] flex items-center justify-center text-slate-400">جاري التحقق...</div>;
  }

  if (!isAuthorized) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#0c0f14] flex items-center justify-center p-4 text-slate-100">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-7 space-y-6">
          <div className="text-center space-y-2">
            <ShieldCheck className="w-10 h-10 text-amber-400 mx-auto" />
            <h1 className="text-xl font-bold text-white">لوحة إدارة Forever Store</h1>
          </div>
          {loginError && <div className="bg-red-950/60 border border-red-800 text-red-200 text-xs p-3 rounded-xl">{loginError}</div>}
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
              <input type="email" required placeholder="بريد الإدارة" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#0c0f14] border border-slate-700 rounded-xl pr-10 pl-3 py-2.5 text-sm text-white" />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
              <input type="password" required placeholder="كلمة المرور" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-[#0c0f14] border border-slate-700 rounded-xl pr-10 pl-3 py-2.5 text-sm text-white" />
            </div>
            <button type="submit" disabled={loginLoading} className="w-full bg-amber-600 hover:bg-amber-500 text-white py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2">
              {loginLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>دخول لوحة التحكم</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-[#0c0f14] text-slate-100 font-sans">
      {toast && (
        <div className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-5 py-3 rounded-xl shadow-2xl border text-sm font-medium ${toast.type === 'error' ? 'bg-red-950/90 border-red-700 text-red-200' : 'bg-emerald-950/90 border-emerald-700 text-emerald-200'}`}>
          {toast.type === 'error' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          <span>{toast.message}</span>
        </div>
      )}

      <header className="bg-slate-900/90 border-b border-slate-800 px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Gamepad2 className="w-6 h-6 text-amber-400" />
          <div className="font-bold text-white text-sm">Forever Store — Admin Panel</div>
        </div>
        <button onClick={() => signOut(auth)} className="flex items-center gap-1.5 text-xs bg-slate-800 text-slate-300 px-3 py-2 rounded-xl">
          <LogOut className="w-3.5 h-3.5" />
          خروج
        </button>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-8">
        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-400" />
            شحن رصيد العملاء
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input type="text" placeholder="إيميل أو رقم هاتف العميل..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-[#0c0f14] border border-slate-700 rounded-xl pr-10 pl-4 py-2.5 text-sm text-white" />
            </div>
            <input type="number" step="0.5" placeholder="المبلغ (د.أ)" value={topupAmount} onChange={(e) => setTopupAmount(e.target.value)} className="w-full bg-[#0c0f14] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white" />
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {filteredProfiles.map((prof) => (
              <div key={prof.id} className="flex items-center justify-between gap-3 bg-[#0c0f14] border border-slate-800 rounded-xl p-3.5">
                <div className="text-sm">
                  <div className="font-semibold text-white">{prof.email}</div>
                  <div className="text-xs text-slate-400">{prof.phone} • الرصيد: <span className="text-emerald-400 font-bold">{Number(prof.balance || 0).toFixed(2)} د.أ</span></div>
                </div>
                <button onClick={() => handleAddBalance(prof)} className="bg-emerald-600 text-white px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  شحن فوري
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Edit3 className="w-5 h-5 text-indigo-400" />
            المنتجات والأسعار
          </h2>
          <form onSubmit={handleAddProduct} className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#0c0f14] p-4 rounded-xl border border-slate-800">
            <input type="text" placeholder="اسم المنتج" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
            <input type="number" step="0.5" placeholder="السعر (د.أ)" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
            <select value={newProduct.category} onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })} className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white">
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input type="text" placeholder="وصف مختصر" value={newProduct.description} onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })} className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white sm:col-span-2" />
            <input type="text" placeholder="معلومات التسليم" value={newProduct.deliveryInfo} onChange={(e) => setNewProduct({ ...newProduct, deliveryInfo: e.target.value })} className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white sm:col-span-2" />
            <button type="submit" className="bg-indigo-600 text-white rounded-lg px-4 py-2 text-sm font-semibold">+ إضافة</button>
          </form>

          <div className="space-y-2">
            {products.map((prod) => (
              <div key={prod.id} className="flex items-center justify-between gap-3 bg-[#0c0f14] border border-slate-800 rounded-xl p-3.5">
                <div>
                  <div className="font-semibold text-white text-sm">{prod.name}</div>
                  <div className="text-xs text-slate-400">السعر: {prod.price} د.أ</div>
                </div>
                <div className="flex items-center gap-2">
                  {editingId === prod.id ? (
                    <>
                      <input type="number" step="0.5" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-sm text-white" />
                      <button onClick={() => handleSavePrice(prod.id)} className="bg-emerald-600 text-white px-3 py-1 rounded-lg text-xs">حفظ</button>
                    </>
                  ) : (
                    <button onClick={() => { setEditingId(prod.id); setEditPrice(prod.price); }} className="bg-slate-800 text-slate-200 px-3 py-1.5 rounded-lg text-xs">تعديل السعر</button>
                  )}
                  <button onClick={() => handleDeleteProduct(prod.id)} className="p-1.5 rounded-lg bg-red-950/60 text-red-400"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">الأقسام</h2>
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input type="text" placeholder="اسم قسم جديد" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} className="flex-1 bg-[#0c0f14] border border-slate-700 rounded-xl px-4 py-2 text-sm text-white" />
            <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold">+ إضافة</button>
          </form>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <div key={cat} className="flex items-center gap-2 bg-[#0c0f14] border border-slate-800 px-3 py-1.5 rounded-xl text-xs">
                <span>{cat}</span>
                <button onClick={() => handleDeleteCategory(cat)} className="text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">طرق الدفع</h2>
          <form onSubmit={handleAddPayment} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input type="text" placeholder="الاسم (مثلاً: كليك)" value={newPayment.name} onChange={(e) => setNewPayment({ ...newPayment, name: e.target.value })} className="bg-[#0c0f14] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white" />
            <input type="text" placeholder="التفاصيل" value={newPayment.details} onChange={(e) => setNewPayment({ ...newPayment, details: e.target.value })} className="bg-[#0c0f14] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white sm:col-span-2" />
            <button type="submit" className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-semibold sm:col-span-3">+ إضافة طريقة دفع</button>
          </form>
          <div className="space-y-2">
            {paymentMethods.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 bg-[#0c0f14] border border-slate-800 rounded-xl p-3">
                <div>
                  <div className="font-semibold text-white text-sm">{m.name}</div>
                  <div className="text-xs text-slate-400">{m.details}</div>
                </div>
                <button onClick={() => handleDeletePayment(m.id)} className="text-red-400 p-1.5 rounded-lg bg-red-950/50"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">الألوان</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="flex items-center justify-between bg-[#0c0f14] border border-slate-800 rounded-xl p-3 text-sm">
              <span>الأساسي</span>
              <input type="color" value={theme.primaryColor} onChange={(e) => setTheme({ ...theme, primaryColor: e.target.value })} />
            </label>
            <label className="flex items-center justify-between bg-[#0c0f14] border border-slate-800 rounded-xl p-3 text-sm">
              <span>الواتساب</span>
              <input type="color" value={theme.accentColor} onChange={(e) => setTheme({ ...theme, accentColor: e.target.value })} />
            </label>
            <label className="flex items-center justify-between bg-[#0c0f14] border border-slate-800 rounded-xl p-3 text-sm">
              <span>الخلفية</span>
              <input type="color" value={theme.bgColor} onChange={(e) => setTheme({ ...theme, bgColor: e.target.value })} />
            </label>
          </div>
          <button onClick={() => saveSettings({ theme })} className="bg-amber-600 text-white px-5 py-2 rounded-xl text-sm font-semibold">حفظ الألوان</button>
        </section>
      </main>
    </div>
  );
}
