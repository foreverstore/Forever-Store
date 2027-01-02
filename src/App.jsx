import React, { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, ROOT, money, fils, walletRef, useSession, useSettings, Layout } from './shared.jsx';

const stockLeft = (p) => (p.total || 0) - (p.sold || 0);

export default function App() {
  const session = useSession();
  const settings = useSettings();
  const [products, setProducts] = useState(null);
  const [cat, setCat] = useState('الكل');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => onSnapshot(collection(db, ...ROOT, 'public', 'data', 'catalog'),
    (s) => setProducts(s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => !p.archived)),
    () => { setProducts([]); setMsg('تعذر تحميل المنتجات.'); }), []);

  async function buy() {
    if (!session.user) { location.href = './wallet/'; return; }
    setBusy(true);
    setMsg('');
    try {
      const uid = session.user.uid;
      await runTransaction(db, async (tx) => {
        const pRef = doc(db, ...ROOT, 'public', 'data', 'catalog', selected.id);
        const p = (await tx.get(pRef)).data();
        const w = (await tx.get(walletRef(uid))).data();
        const sold = p.sold || 0;
        if (p.price !== selected.price) throw new Error('السعر تغيّر، راجعه وأعد المحاولة.');
        if (sold >= (p.total || 0)) throw new Error('نفدت الكمية.');
        if (!w || fils(w.balance) < fils(p.price)) throw new Error('رصيدك غير كافٍ، اشحن محفظتك.');
        const oid = `${selected.id}_${sold}`;
        tx.set(doc(db, ...ROOT, 'users', uid, 'orders', oid), { uid, productId: selected.id, productName: p.name, n: sold, price: p.price, createdAt: serverTimestamp() });
        tx.update(pRef, { sold: sold + 1, lastOrder: oid });
        tx.update(walletRef(uid), { balance: (fils(w.balance) - fils(p.price)) / 1000, lastOrder: oid, lastBuyAt: serverTimestamp() });
      });
      location.href = './orders/';
    } catch (e) {
      setMsg(e.code ? 'تعذر إتمام الشراء، انتظر ثواني وجرّب.' : e.message);
      setBusy(false);
    }
  }

  const cats = ['الكل', ...new Set((products || []).map((p) => p.category).filter(Boolean))];
  const visible = (products || []).filter((p) => (cat === 'الكل' || p.category === cat) && String(p.name).toLowerCase().includes(search.toLowerCase()));

  return (
    <Layout page="store" session={session}>
      <section className="hero">{settings.banner && <img src={settings.banner} alt="" />}<h1>{settings.heroTitle || 'ألعابك واشتراكاتك بتسليم فوري'}</h1><p>{settings.heroText || 'اشحن محفظتك، اختار، واستلم مباشرة.'}</p></section>
      <input placeholder="ابحث عن لعبة أو اشتراك…" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="chips">{cats.map((c) => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}</div>
      {products === null && <p className="empty">جاري التحميل…</p>}
      {products && !visible.length && <p className="empty">ما في منتجات حالياً.</p>}
      <div className="grid">
        {visible.map((p) => (
          <button key={p.id} className="card" onClick={() => { setSelected(p); setMsg(''); }}>
            {p.imageUrl ? <img src={p.imageUrl} alt="" loading="lazy" /> : <div className="ph">FS</div>}
            <small>{p.category}</small>
            <b>{p.name}</b>
            <span>{stockLeft(p) > 0 ? money(p.price) : 'نفد'}</span>
          </button>
        ))}
      </div>
      {msg && !selected && <p className="empty">{msg}</p>}
      {selected && (
        <div className="sheet" onClick={() => setSelected(null)}>
          <div className="box" onClick={(e) => e.stopPropagation()}>
            <h2>{selected.name}</h2>
            <p className="desc">{selected.description}</p>
            <b className="price">{money(selected.price)}</b>
            <button className="btn" disabled={busy || stockLeft(selected) <= 0} onClick={buy}>{stockLeft(selected) > 0 ? 'شراء فوري' : 'نفدت الكمية'}</button>
            {msg && <p>{msg}</p>}
            <button className="link" onClick={() => setSelected(null)}>إغلاق</button>
          </div>
        </div>
      )}
    </Layout>
  );
}
