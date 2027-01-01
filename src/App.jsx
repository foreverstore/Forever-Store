import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithCustomToken,
  signInAnonymously,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  updateDoc,
  addDoc,
  onSnapshot,
  collection
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import {
  Gamepad2,
  Wallet,
  ShoppingCart,
  LogIn,
  LogOut,
  UserPlus,
  CheckCircle2,
  AlertTriangle,
  Copy,
  MessageCircle,
  Lock,
  Sparkles,
  RefreshCw,
  X,
  Eye,
  EyeOff,
  Search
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
const functions = getFunctions(app);
const appId = typeof __app_id !== 'undefined'
  ? __app_id
  : (import.meta.env?.VITE_APP_ID || 'forever-store-xyz');

const sanitizeInput = (str) => (typeof str === 'string' ? str.replace(/[<>]/g, '').trim() : '');
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);


export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);

  const [activeTab, setActiveTab] = useState('store');
  const [language, setLanguage] = useState('ar');
  const isArabic = language === 'ar';
  const tr = (ar, en) => isArabic ? ar : en;

  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [myOrders, setMyOrders] = useState([]);
  const [categories, setCategories] = useState([
    'اشتراك البلس',
    'الألعاب الرقمية',
    'حسابات الستيم'
  ]);
  const [paymentMethods, setPaymentMethods] = useState([
    { id: 'cliq', name: 'كليك (CliQ)', details: 'تحقق من بيانات التحويل المعتمدة لدى الإدارة قبل إرسال المبلغ.' }
  ]);
  const [siteTheme, setSiteTheme] = useState({
    primaryColor: '#4f46e5',
    accentColor: '#10b981',
    bgColor: '#0c0f14'
  });

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('register');
  const [emailInput, setEmailInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmedBalanceLink, setConfirmedBalanceLink] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [lastSubmitTime, setLastSubmitTime] = useState(0);
  const [topupAmount, setTopupAmount] = useState('10');
  const [topupProof, setTopupProof] = useState('');
  const [topupBusy, setTopupBusy] = useState(false);
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminProduct, setAdminProduct] = useState({ id:'', name:'', category:'الألعاب الرقمية', price:'', description:'', deliveryInfo:'', badge:'' });
  const [story, setStory] = useState('');
  const [categoryDraft, setCategoryDraft] = useState('');
  const [topupRequests, setTopupRequests] = useState([]);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [purchasedOrder, setPurchasedOrder] = useState(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth init error:', err);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Public storefront data must load independently of Firebase Auth.
    // Anonymous sign-in can be slow or unavailable on some networks.
    const productsCol = collection(db, 'artifacts', appId, 'public', 'data', 'products');
    const unsub = onSnapshot(
      productsCol,
      async (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setProducts(list);
      },
      (err) => console.error('Products snapshot error:', err)
    );

    const settingsRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'main');
    const unsubSettings = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.categories) && data.categories.length > 0) setCategories(data.categories);
          if (Array.isArray(data.paymentMethods) && data.paymentMethods.length > 0) setPaymentMethods(data.paymentMethods);
          if (data.theme) setSiteTheme((prev) => ({ ...prev, ...data.theme }));
          if (typeof data.story === 'string') setStory(data.story);
        }
      },
      (err) => console.error('Settings snapshot error:', err)
    );

    return () => {
      unsub();
      unsubSettings();
    };
  }, []);

  useEffect(() => {
    if (!authUser || authUser.isAnonymous) {
      setUserProfile(null);
      setMyOrders([]);
      return;
    }

    const profileRef = doc(db, 'artifacts', appId, 'public', 'data', 'profiles', authUser.uid);
    const unsubProfile = onSnapshot(profileRef, (snap) => {
      setUserProfile(snap.exists() ? { id: snap.id, ...snap.data() } : null);
    });

    const ordersCol = collection(db, 'artifacts', appId, 'users', authUser.uid, 'orders');
    const unsubOrders = onSnapshot(ordersCol, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setMyOrders(list);
    });

    return () => {
      unsubProfile();
      unsubOrders();
    };
  }, [authUser]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    const now = Date.now();
    if (now - lastSubmitTime < 1500) {
      setAuthError('يرجى الانتظار قليلاً قبل المحاولة مجدداً.');
      return;
    }
    setLastSubmitTime(now);

    const cleanEmail = sanitizeInput(emailInput).toLowerCase();
    const cleanPhone = sanitizeInput(phoneInput);

    if (!isValidEmail(cleanEmail)) {
      setAuthError('يرجى إدخال بريد إلكتروني صحيح.');
      return;
    }
    if (passwordInput.length < 6) {
      setAuthError('كلمة المرور يجب أن تكون 6 خانات على الأقل.');
      return;
    }
    if (authMode === 'register') {
      if (cleanPhone.length < 8) {
        setAuthError('يرجى إدخال رقم واتساب صحيح.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('كلمتا المرور غير متطابقتين.');
        return;
      }
      if (!confirmedBalanceLink) {
        setAuthError('يرجى تأكيد ربط رصيدك بالإيميل ورقم الواتساب.');
        return;
      }
    }

    setAuthLoading(true);
    try {
      if (authMode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, passwordInput);
        await httpsCallable(functions, 'ensureProfile')({ phone: cleanPhone });
        showToast('تم إنشاء حسابك وربط محفظتك بنجاح!');
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, passwordInput);
        showToast('تم تسجيل الدخول بنجاح!');
      }
      setShowAuthModal(false);
      setPasswordInput('');
      setConfirmPasswordInput('');
      setConfirmedBalanceLink(false);
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setAuthError('هذا البريد مسجل مسبقاً، جرب تسجيل الدخول.');
      } else {
        setAuthError('بيانات الدخول غير صحيحة.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setActiveTab('store');
    await signInAnonymously(auth);
    showToast('تم تسجيل الخروج.');
  };

  const handlePurchase = async () => {
    if (!authUser || authUser.isAnonymous || !userProfile) {
      setSelectedProduct(null);
      setAuthMode('register');
      setShowAuthModal(true);
      showToast('سجّل حسابك أولاً لحفظ مشترياتك ورصيدك.', 'error');
      return;
    }
    if (!selectedProduct) return;
    setCheckoutLoading(true);
    try {
      const result = await httpsCallable(functions, 'purchaseProduct')({ productId: selectedProduct.id });
      const orderData = { id: result.data.orderId, productId: selectedProduct.id, productName: selectedProduct.name, price: selectedProduct.price, deliveryInfo: result.data.deliveryInfo, status: 'مكتمل - تم التسليم', createdAt: Date.now() };
      setPurchasedOrder(orderData);
      setSelectedProduct(null);
      showToast('تم الشراء بنجاح!');
    } catch (err) {
      showToast(err?.message || 'تعذّر إتمام الطلب.', 'error');
    } finally {
      setCheckoutLoading(false);
    }
  };

  const saveStoreSettings = async (e) => {
    e.preventDefault();
    setAdminBusy(true);
    try {
      const nextCategories = categoryDraft.split(',').map(x=>x.trim()).filter(Boolean);
      await httpsCallable(functions, 'saveStoreSettings')({ categories: nextCategories.length ? nextCategories : categories, story, theme: siteTheme });
      if (nextCategories.length) setCategories(nextCategories);
      showToast('تم حفظ إعدادات المتجر.');
    } catch (err) { showToast(err?.message || 'تعذر حفظ الإعدادات.', 'error'); }
    finally { setAdminBusy(false); }
  };
  const saveAdminProduct = async (e) => {
    e.preventDefault();
    setAdminBusy(true);
    try {
      await httpsCallable(functions, 'saveProduct')({ ...adminProduct, price: Number(adminProduct.price) });
      setAdminProduct({ id:'', name:'', category:categories[0] || 'الألعاب الرقمية', price:'', description:'', deliveryInfo:'', badge:'' });
      showToast('تم حفظ المنتج وبيانات تسليمه بشكل خاص.');
    } catch (err) { showToast(err?.message || 'تعذر حفظ المنتج.', 'error'); }
    finally { setAdminBusy(false); }
  };
  const editAdminProduct = async (id) => {
    setAdminBusy(true);
    try { const result = await httpsCallable(functions, 'getProductForAdmin')({ id }); const p=result.data; setAdminProduct({ id:p.id, name:p.name || '', category:p.category || '', price:String(p.price || ''), description:p.description || '', deliveryInfo:p.deliveryInfo || '', badge:p.badge || '' }); showToast('تم تحميل بيانات المنتج للتعديل.'); }
    catch (err) { showToast(err?.message || 'تعذر تحميل المنتج.', 'error'); }
    finally { setAdminBusy(false); }
  };
  const migrateSecrets = async () => {
    setAdminBusy(true);
    try { const result = await httpsCallable(functions, 'migrateProductSecrets')({}); showToast('تم نقل بيانات التسليم الخاصة لـ ' + result.data.migrated + ' منتج.'); }
    catch (err) { showToast(err?.message || 'تعذرت عملية حماية البيانات.', 'error'); }
    finally { setAdminBusy(false); }
  };

  const loadTopups = async () => {
    setAdminBusy(true);
    try { const result = await httpsCallable(functions, 'listTopups')({}); setTopupRequests(result.data.requests || []); }
    catch (err) { showToast(err?.message || 'تعذر تحميل الطلبات.', 'error'); }
    finally { setAdminBusy(false); }
  };
  const reviewTopup = async (requestId, decision) => {
    setAdminBusy(true);
    try { await httpsCallable(functions, 'reviewTopup')({ requestId, decision }); setTopupRequests(items => items.filter(item => item.id !== requestId)); showToast('تمت معالجة الطلب.'); }
    catch (err) { showToast(err?.message || 'تعذرت المعالجة.', 'error'); }
    finally { setAdminBusy(false); }
  };

  const submitTopup = async (e) => {
    e.preventDefault();
    if (!authUser || authUser.isAnonymous) { setShowAuthModal(true); return; }
    setTopupBusy(true);
    try {
      const result = await httpsCallable(functions, 'createTopupRequest')({ amount: Number(topupAmount), proofUrl: topupProof });
      showToast('تم إرسال طلب الشحن للإدارة. رقم الطلب: ' + result.data.requestId);
      setTopupProof('');
    } catch (err) { showToast(err?.message || 'تعذر إرسال طلب الشحن.', 'error'); }
    finally { setTopupBusy(false); }
  };

  const groupedProducts = useMemo(() => {
    const map = {};
    categories.forEach((cat) => {
      map[cat] = [];
    });
    products.forEach((prod) => {
      const cat = prod.category || categories[0] || 'الألعاب الرقمية';
      if (!map[cat]) map[cat] = [];
      map[cat].push(prod);
    });
    return map;
  }, [products, categories]);

  const filteredGroupedProducts = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (!query) return groupedProducts;
    const filtered = {};
    Object.entries(groupedProducts).forEach(([category, items]) => {
      const matches = items.filter((product) =>
        [product.name, product.description, product.category, product.badge]
          .filter(Boolean)
          .join(' ')
          .toLocaleLowerCase()
          .includes(query)
      );
      if (matches.length) filtered[category] = matches;
    });
    return filtered;
  }, [groupedProducts, searchQuery]);

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showToast('تم النسخ!');
  };

  return (
    <div dir={isArabic ? 'rtl' : 'ltr'} lang={language} style={{ backgroundColor: siteTheme.bgColor }} className="min-h-screen text-slate-100 font-sans">
      {toast && (
        <div
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-5 py-3 rounded-xl shadow-2xl border text-sm font-medium ${
            toast.type === 'error'
              ? 'bg-red-950/90 border-red-700 text-red-200'
              : 'bg-emerald-950/90 border-emerald-700 text-emerald-200'
          }`}
        >
          {toast.type === 'error' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          <span>{toast.message}</span>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-[#0c0f14]/85 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button onClick={() => setActiveTab('store')} className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
              <Gamepad2 className="w-5 h-5 text-white" />
            </div>
            <div className="text-right">
              <div className="font-bold text-base text-white">Forever Store</div>
              <div className="text-[11px] text-slate-400 -mt-0.5">{tr('تسليم فوري', 'Instant delivery')}</div>
            </div>
          </button>

          <div className="flex items-center gap-2"><button type="button" onClick={() => setLanguage(isArabic ? 'en' : 'ar')} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:border-indigo-400">{isArabic ? 'EN' : 'عربي'}</button></div>
          <nav className="hidden md:flex items-center gap-1 bg-slate-900/70 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('store')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium ${activeTab === 'store' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              المتجر
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium ${activeTab === 'orders' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              مشترياتي ({myOrders.length})
            </button>
            <button
              onClick={() => setActiveTab('wallet')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium ${activeTab === 'wallet' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              شحن الرصيد
            </button>
            {authUser?.email?.toLowerCase() === 'needsyouw@gmail.com' && authUser.emailVerified && <button onClick={() => { setActiveTab('admin'); loadTopups(); }} className="px-4 py-1.5 rounded-lg text-sm font-medium text-slate-300">الإدارة</button>}
          </nav>

          <div className="flex items-center gap-2">
            {authUser && !authUser.isAnonymous && userProfile ? (
              <>
                <button
                  onClick={() => setActiveTab('wallet')}
                  className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 px-3 py-1.5 rounded-xl text-sm font-semibold"
                >
                  <Wallet className="w-4 h-4" />
                  <span>{Number(userProfile.balance || 0).toFixed(2)} د.أ</span>
                </button>
                <button onClick={handleLogout} className="p-2 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white">
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setAuthMode('register');
                  setShowAuthModal(true);
                }}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-medium"
              >
                <LogIn className="w-4 h-4" />
                <span>{tr('دخول / تسجيل', 'Sign in / Register')}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="md:hidden flex items-center justify-around bg-slate-900/90 border-b border-slate-800 py-2 px-2 text-xs">
        <button onClick={() => setActiveTab('store')} className={activeTab === 'store' ? 'text-indigo-400 font-bold' : 'text-slate-400'}>{tr('المتجر', 'Store')}</button>
        <button onClick={() => setActiveTab('orders')} className={activeTab === 'orders' ? 'text-indigo-400 font-bold' : 'text-slate-400'}>{tr('مشترياتي', 'Orders')}</button>
        <button onClick={() => setActiveTab('wallet')} className={activeTab === 'wallet' ? 'text-indigo-400 font-bold' : 'text-slate-400'}>{tr('شحن الرصيد', 'Wallet')}</button>
        {authUser?.email?.toLowerCase() === 'needsyouw@gmail.com' && authUser.emailVerified && <button onClick={() => { setActiveTab('admin'); loadTopups(); }} className={activeTab === 'admin' ? 'text-indigo-400 font-bold' : 'text-slate-400'}>الإدارة</button>}
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'admin' && authUser?.email?.toLowerCase() === 'needsyouw@gmail.com' && authUser.emailVerified && (
          <section className="max-w-3xl mx-auto space-y-4">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">طلبات الشحن المعلقة</h2><button onClick={loadTopups} className="rounded-lg bg-indigo-600 px-4 py-2">{adminBusy ? 'انتظر...' : 'تحديث'}</button></div>
            {topupRequests.map(item => <div key={item.id} className="rounded-xl border border-slate-700 bg-slate-900 p-4 space-y-3">
              <div className="flex justify-between"><b>{item.email || item.uid}</b><b>{item.amount} د.أ</b></div>
              <a className="text-indigo-300 underline" href={item.proofUrl} target="_blank" rel="noopener noreferrer">عرض إثبات التحويل</a>
              <div className="flex gap-2"><button disabled={adminBusy} onClick={() => reviewTopup(item.id, 'approve')} className="rounded-lg bg-emerald-600 px-3 py-2">اعتماد الشحن</button><button disabled={adminBusy} onClick={() => reviewTopup(item.id, 'reject')} className="rounded-lg bg-red-700 px-3 py-2">رفض</button></div>
            </div>)}
            {!topupRequests.length && <p className="text-slate-400">لا توجد طلبات معروضة. اضغط تحديث.</p>}
            <div className="border-t border-slate-700 pt-5 space-y-3">
              <h3 className="text-lg font-bold">إعدادات المتجر وقصة Forever Store</h3>
              <form onSubmit={saveStoreSettings} className="grid gap-3">
                <input placeholder="الأقسام مفصولة بفواصل" value={categoryDraft} onChange={e=>setCategoryDraft(e.target.value)} className="rounded-lg bg-slate-800 p-3"/>
                <textarea placeholder="قصتنا / Our Story" value={story} onChange={e=>setStory(e.target.value)} className="rounded-lg bg-slate-800 p-3"/>
                <input value={siteTheme.primaryColor} onChange={e=>setSiteTheme({...siteTheme,primaryColor:e.target.value})} placeholder="اللون الأساسي #4f46e5" className="rounded-lg bg-slate-800 p-3"/>
                <input value={siteTheme.accentColor} onChange={e=>setSiteTheme({...siteTheme,accentColor:e.target.value})} placeholder="لون التمييز #10b981" className="rounded-lg bg-slate-800 p-3"/>
                <input value={siteTheme.bgColor} onChange={e=>setSiteTheme({...siteTheme,bgColor:e.target.value})} placeholder="لون الخلفية #0c0f14" className="rounded-lg bg-slate-800 p-3"/>
                <button disabled={adminBusy} className="rounded-lg bg-indigo-600 p-3">حفظ إعدادات المتجر</button>
              </form>
            </div>
            <div className="border-t border-slate-700 pt-5 space-y-3">
              <h3 className="text-lg font-bold">{adminProduct.id ? 'تعديل المنتج' : 'إضافة منتج'}</h3>
              <div className="space-y-2"><p className="text-sm text-slate-400">المنتجات الحالية — اختر منتجاً لتعديله:</p>
                {products.map(p => <button type="button" key={p.id} onClick={() => editAdminProduct(p.id)} className="block w-full text-right rounded-lg bg-slate-800 px-3 py-2 text-sm">{p.name} · {p.price} د.أ</button>)}
              </div>
              <form onSubmit={saveAdminProduct} className="grid gap-3">
                <input required placeholder="اسم المنتج" value={adminProduct.name} onChange={e=>setAdminProduct({...adminProduct,name:e.target.value})} className="rounded-lg bg-slate-800 p-3"/>
                <input required placeholder="القسم" value={adminProduct.category} onChange={e=>setAdminProduct({...adminProduct,category:e.target.value})} className="rounded-lg bg-slate-800 p-3"/>
                <input required type="number" min="1" step="0.01" placeholder="السعر بالدينار" value={adminProduct.price} onChange={e=>setAdminProduct({...adminProduct,price:e.target.value})} className="rounded-lg bg-slate-800 p-3"/>
                <input placeholder="شارة المنتج (اختياري)" value={adminProduct.badge} onChange={e=>setAdminProduct({...adminProduct,badge:e.target.value})} className="rounded-lg bg-slate-800 p-3"/>
                <textarea placeholder="وصف المنتج" value={adminProduct.description} onChange={e=>setAdminProduct({...adminProduct,description:e.target.value})} className="rounded-lg bg-slate-800 p-3"/>
                <textarea required placeholder="بيانات التسليم السرية (تظهر للمشتري فقط)" value={adminProduct.deliveryInfo} onChange={e=>setAdminProduct({...adminProduct,deliveryInfo:e.target.value})} className="rounded-lg bg-slate-800 p-3"/>
                <button disabled={adminBusy} className="rounded-lg bg-indigo-600 p-3 font-semibold">{adminBusy ? 'جارٍ الحفظ...' : adminProduct.id ? 'حفظ التعديلات' : 'حفظ المنتج'}</button>
              </form>
              {adminProduct.id && <button type="button" onClick={() => setAdminProduct({id:'',name:'',category:categories[0] || '',price:'',description:'',deliveryInfo:'',badge:''})} className="text-sm text-slate-400 underline">إلغاء التعديل / منتج جديد</button>}
              <button disabled={adminBusy} onClick={migrateSecrets} className="rounded-lg border border-amber-500/50 px-4 py-3 text-amber-300">حماية بيانات تسليم المنتجات القديمة</button>
            </div>
          </section>
        )}
        {activeTab === 'store' && (
          <div className="space-y-10">
            <section className="relative overflow-hidden rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-indigo-950 via-slate-900 to-[#101827] p-7 sm:p-10 shadow-2xl">
              <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-indigo-500/15 blur-3xl" />
              <div className="relative max-w-3xl space-y-4">
                <span className="inline-flex items-center gap-2 rounded-full border border-indigo-300/20 bg-indigo-400/10 px-3 py-1 text-xs font-semibold text-indigo-200"><Sparkles className="h-3.5 w-3.5" />{tr('متجرك الرقمي الموثوق', 'Your trusted digital store')}</span>
                <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">Forever Store</h1>
                <p className="max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">{tr('ألعاب واشتراكات رقمية، دفع من محفظتك، وتسليم بيانات مشترياتك مباشرة بعد إتمام الطلب.', 'Digital games and subscriptions, wallet checkout, and instant delivery details after your purchase.')}</p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button onClick={() => document.getElementById('store-catalog')?.scrollIntoView({behavior:'smooth'})} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-950/40 hover:bg-indigo-500">{tr('تصفح المنتجات', 'Explore products')}</button>
                  <button onClick={() => setActiveTab('wallet')} className="rounded-xl border border-slate-600 bg-slate-800/70 px-5 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-700">{tr('المحفظة والشحن', 'Wallet & top-up')}</button>
                </div>
              </div>
            </section>
            <div id="store-catalog" className="space-y-10">
            {story && <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6"><h2 className="text-xl font-bold text-white mb-2">{tr('قصتنا', 'Our story')}</h2><p className="text-sm leading-7 text-slate-300 whitespace-pre-wrap">{story}</p></section>}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-white">{tr('ابحث عن منتجك', 'Find your product')}</h2>
                  <p className="mt-1 text-xs text-slate-400">{tr('ابحث بالاسم أو الوصف أو القسم', 'Search by name, description, or category')}</p>
                </div>
                <span className="shrink-0 rounded-lg bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-300">{products.length} {tr('منتج', 'products')}</span>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr('مثال: نتفلكس، ستيم، بلايستيشن...', 'Try Netflix, Steam, PlayStation...')}
                  aria-label={tr('ابحث عن المنتجات', 'Search products')}
                  className="w-full rounded-xl border border-slate-700 bg-[#0c0f14] py-3 pr-11 pl-12 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
                {searchQuery && <button type="button" onClick={() => setSearchQuery('')} aria-label={tr('مسح البحث', 'Clear search')} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"><X className="h-4 w-4" /></button>}
              </div>
              {searchQuery.trim() && <p className="text-xs text-slate-400">{tr(`نتائج البحث عن: ${searchQuery}`, `Search results for: ${searchQuery}`)} · {Object.values(filteredGroupedProducts).reduce((total, items) => total + items.length, 0)} {tr('نتيجة', 'results')}</p>}
            </section>
            {searchQuery.trim() && Object.keys(filteredGroupedProducts).length === 0 && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center">
                <Search className="mx-auto mb-3 h-8 w-8 text-slate-500" />
                <h3 className="font-bold text-white">{tr('ما لقينا منتجات مطابقة', 'No matching products found')}</h3>
                <p className="mt-1 text-sm text-slate-400">{tr('جرّب كلمة ثانية أو امسح البحث لعرض كل المنتجات.', 'Try another term or clear the search to see all products.')}</p>
                <button type="button" onClick={() => setSearchQuery('')} className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">{tr('عرض كل المنتجات', 'Show all products')}</button>
              </div>
            )}
            {Object.entries(filteredGroupedProducts).map(([categoryName, items]) => (
              <section key={categoryName} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: siteTheme.primaryColor }} />
                    {categoryName}
                  </h2>
                  <span className="text-xs text-slate-400">{tr(`${items.length} منتجات • اسحب يمين/يسار`, `${items.length} products • swipe to explore`)}</span>
                </div>

                {items.length === 0 ? (
                  <div className="bg-slate-900/40 border border-slate-800/70 rounded-2xl p-6 text-sm text-slate-500">
                    {tr('لا توجد منتجات في هذا القسم حالياً.', 'No products in this category yet.')}
                  </div>
                ) : (
                  <div className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory">
                    {items.map((product) => (
                      <div
                        key={product.id}
                        className="min-w-[270px] max-w-[290px] shrink-0 snap-start bg-slate-900/75 border border-slate-800 hover:border-slate-600 rounded-2xl p-5 flex flex-col justify-between"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-lg bg-slate-800 text-slate-300">
                              {categoryName}
                            </span>
                            {product.badge && (
                              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-slate-800 text-slate-200">
                                {product.badge}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-white">{product.name}</h3>
                          <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{product.description}</p>
                        </div>

                        <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between">
                          <div>
                            <div className="text-lg font-bold text-white">
                              {product.price} <span className="text-xs font-normal text-slate-400">د.أ</span>
                            </div>
                          </div>
                          <button
                            onClick={() => setSelectedProduct(product)}
                            style={{ backgroundColor: siteTheme.primaryColor }}
                            className="flex items-center gap-1.5 hover:opacity-90 text-white px-3.5 py-2 rounded-xl text-xs font-semibold"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            {tr('شراء', 'Buy now')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ))}
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-white">{tr('مشترياتي ومعلومات التسليم', 'My orders & delivery')}</h2>
            {!authUser || authUser.isAnonymous ? (
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-8 text-center space-y-4">
                <Lock className="w-10 h-10 text-slate-500 mx-auto" />
                <p className="text-slate-300">{tr('سجّل دخولك لمشاهدة مشترياتك.', 'Sign in to view your orders.')}</p>
                <button onClick={() => setShowAuthModal(true)} className="bg-indigo-600 text-white px-5 py-2 rounded-xl text-sm">
                  تسجيل الدخول
                </button>
              </div>
            ) : myOrders.length === 0 ? (
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-8 text-center text-slate-400">
                {tr('لا توجد طلبات حتى الآن.', 'No orders yet.')}
              </div>
            ) : (
              <div className="space-y-4">
                {myOrders.map((order) => (
                  <div key={order.id} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-white text-lg">{order.productName}</h3>
                      <span className="text-xs bg-emerald-500/15 text-emerald-300 px-3 py-1 rounded-full">
                        {order.status} • {order.price} د.أ
                      </span>
                    </div>
                    <div className="bg-[#0c0f14] border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
                      <code className="text-sm text-emerald-300 break-all">{order.deliveryInfo}</code>
                      <button onClick={() => copyToClipboard(order.deliveryInfo)} className="p-2 rounded-lg bg-slate-800 text-slate-300">
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'wallet' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-white">{tr('محفظة Forever Store', 'Forever Store Wallet')}</h2>
                  <p className="text-sm text-slate-400">{tr('اشحن رصيدك واشترِ بضغطة زر واحدة', 'Top up your balance and checkout in one click')}</p>
                </div>
                <div className="text-left">
                  <div className="text-xs text-slate-400">{tr('رصيدك الحالي', 'Current balance')}</div>
                  <div className="text-3xl font-bold text-emerald-400">
                    {userProfile ? Number(userProfile.balance || 0).toFixed(2) : '0.00'} <span className="text-sm">د.أ</span>
                  </div>
                </div>
              </div>

              <div className="bg-indigo-500/10 border border-indigo-500/25 rounded-xl p-4 text-sm text-indigo-200 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>{tr('شحن سريع بعد تأكيد التحويل من الإدارة', 'Fast top-up after admin transfer confirmation')}</span>
                </div>
                <p className="text-xs text-slate-300">
                  يُضاف الرصيد مباشرة إلى حسابك المرتبط بإيميلك ورقم هاتفك فور تأكيد التحويل من الإدارة.
                </p>
              </div>

              <div className="space-y-3">
                <div className="font-semibold text-white text-sm">{tr('طرق الدفع المتاحة:', 'Available payment methods:')}</div>
                <div className="grid grid-cols-1 gap-3">
                  {paymentMethods.map((method) => (
                    <div key={method.id} className="bg-[#0c0f14] border border-slate-800 rounded-xl p-4 space-y-1">
                      <div className="font-bold text-white text-sm">{method.name}</div>
                      <p className="text-xs text-slate-400 leading-relaxed">{method.details}</p>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={submitTopup} className="space-y-3 border-t border-slate-800 pt-4">
                <h3 className="font-bold text-white">{tr('طلب شحن عبر CliQ', 'Request a CliQ top-up')}</h3>
                <p className="text-xs text-slate-400">{tr('حوّل المبلغ إلى بيانات CliQ المعتمدة، ثم أرسل رابط صورة الإيصال. لن يُضاف الرصيد إلا بعد مراجعة الإدارة.', 'Transfer using the official CliQ details, then submit your receipt image link. Funds are added only after admin review.')}</p>
                <input type="number" min="1" max="10000" step="0.01" required value={topupAmount} onChange={e=>setTopupAmount(e.target.value)} placeholder={tr('المبلغ بالدينار', 'Amount in JOD')} className="w-full bg-[#0c0f14] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white" />
                <input type="url" required value={topupProof} onChange={e=>setTopupProof(e.target.value)} placeholder={tr('رابط صورة إيصال التحويل (https://...)', 'Transfer receipt image URL (https://...)')} className="w-full bg-[#0c0f14] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white" />
                <button disabled={topupBusy || !authUser || authUser.isAnonymous} style={{backgroundColor:siteTheme.accentColor}} className="w-full text-white py-3 rounded-xl font-semibold disabled:opacity-50">{topupBusy ? tr('جارٍ الإرسال...', 'Submitting...') : tr('إرسال طلب الشحن للمراجعة', 'Submit top-up request')}</button>
              </form>
            </div>
          </div>
        )}
      </main>

      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-6 space-y-5 relative">
            <button onClick={() => setShowAuthModal(false)} className="absolute left-4 top-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-white">
              {authMode === 'register' ? tr('إنشاء حساب جديد', 'Create your account') : tr('تسجيل الدخول', 'Welcome back')}
            </h3>
            {authError && (
              <div className="bg-red-950/60 border border-red-800 text-red-200 text-xs p-3 rounded-xl">{authError}</div>
            )}
            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder={tr('البريد الإلكتروني', 'Email address')}
                className="w-full bg-[#0c0f14] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white"
              />
              {authMode === 'register' && (
                <input
                  type="tel"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder={tr('رقم الواتساب', 'WhatsApp number')}
                  className="w-full bg-[#0c0f14] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white"
                />
              )}
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={tr('كلمة المرور', 'Password')}
                  className="w-full bg-[#0c0f14] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {authMode === 'register' && (
                <>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder={tr('تأكيد كلمة المرور', 'Confirm password')}
                    className="w-full bg-[#0c0f14] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white"
                  />
                  <label className="flex items-start gap-2.5 bg-amber-500/10 border border-amber-500/25 p-3 rounded-xl cursor-pointer text-xs text-amber-200">
                    <input
                      type="checkbox"
                      checked={confirmedBalanceLink}
                      onChange={(e) => setConfirmedBalanceLink(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>أؤكد أن رصيدي ومشترياتي ستكون مرتبطة بهذا الإيميل ورقم الواتساب بشكل دائم.</span>
                  </label>
                </>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
              >
                {authLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : authMode === 'register' ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                <span>{authMode === 'register' ? tr('إنشاء الحساب', 'Create account') : tr('دخول', 'Sign in')}</span>
              </button>
            </form>
            <div className="text-center text-xs text-slate-400">
              {authMode === 'register' ? (
                <button onClick={() => setAuthMode('login')} className="text-indigo-400 hover:underline">{tr('عندي حساب — تسجيل الدخول', 'Already have an account? Sign in')}</button>
              ) : (
                <button onClick={() => setAuthMode('register')} className="text-indigo-400 hover:underline">{tr('مستخدم جديد — إنشاء حساب', 'New here? Create an account')}</button>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-6 space-y-5 relative">
            <button onClick={() => setSelectedProduct(null)} className="absolute left-4 top-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-white">{tr('تأكيد الطلب', 'Confirm purchase')}</h3>
            <div className="bg-[#0c0f14] border border-slate-800 rounded-xl p-4 space-y-2 text-sm">
              <div className="font-bold text-white">{selectedProduct.name}</div>
              <div className="text-emerald-400 font-bold">{selectedProduct.price} د.أ</div>
            </div>
            <button
              onClick={handlePurchase}
              disabled={checkoutLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
            >
              {checkoutLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{tr('تأكيد الشراء', 'Confirm purchase')}</span>
            </button>
          </div>
        </div>
      )}

      {purchasedOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl w-full max-w-md p-6 space-y-5 text-center">
            <h3 className="text-xl font-bold text-white">{tr('مبروك! تم الشراء بنجاح', 'Purchase completed!')}</h3>
            <div className="bg-[#0c0f14] border border-slate-700 rounded-xl p-4 text-right flex items-center justify-between gap-2">
              <code className="text-sm text-emerald-300 break-all">{purchasedOrder.deliveryInfo}</code>
              <button onClick={() => copyToClipboard(purchasedOrder.deliveryInfo)} className="p-2 rounded-lg bg-slate-800 text-slate-300">
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <button onClick={() => setPurchasedOrder(null)} className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-semibold">
              {tr('إغلاق', 'Close')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
