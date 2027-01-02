import React, { useState } from 'react';
import { collection, doc, getDocs, setDoc } from 'firebase/firestore';

function Item({ item, buyer, onSave }) {
  const [text, setText] = useState(item.secret);
  return (
    <div className="settings-row">
      <label>
        <span>مخزون {item.n + 1} · <b className={item.sold ? 'sold' : 'free'}>{item.sold ? 'مباع' : 'متوفر'}</b>{buyer && ` · ${buyer}`}</span>
        <textarea rows={6} maxLength={5000} readOnly={item.sold} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {!item.sold && text !== item.secret && <button type="button" onClick={() => onSave(text)}>حفظ التعديل</button>}
    </div>
  );
}

export default function Stock({ db, products, orders, wallets, notify }) {
  const [open, setOpen] = useState(null);
  const [items, setItems] = useState(null);
  const ref = (pid) => collection(db, 'artifacts', 'forever-store-xyz', 'public', 'data', 'catalog', pid, 'stock');

  async function show(p) {
    setItems(null);
    if (open === p.id) return setOpen(null);
    setOpen(p.id);
    try {
      const snap = await getDocs(ref(p.id));
      setItems(snap.docs.map((d) => ({ n: Number(d.id), secret: d.data().secret, sold: Number(d.id) < (p.sold || 0) })).sort((a, b) => a.n - b.n));
    } catch {
      setItems([]);
      notify('قراءة المخزون: صلاحيات Firestore رفضت العملية.');
    }
  }

  async function save(pid, n, secret) {
    try {
      await setDoc(doc(ref(pid), String(n)), { secret: secret.trim() });
      setItems((list) => list.map((x) => (x.n === n ? { ...x, secret: secret.trim() } : x)));
      notify('تم حفظ المخزون.');
    } catch {
      notify('تعديل المخزون: صلاحيات Firestore رفضت العملية.');
    }
  }

  const buyer = (pid, n) => {
    const order = orders.find((o) => o.productId === pid && o.n === n);
    return order && (wallets.find((w) => w.id === order.uid)?.email || order.uid);
  };
  const left = products.reduce((sum, p) => sum + (p.total || 0) - (p.sold || 0), 0);

  return (
    <section className="admin-panel">
      <h2>المخزون · متوفر {left}</h2>
      {!products.length && <p>ما في منتجات لسا.</p>}
      {products.map((p) => (
        <div key={p.id} className="settings-row">
          <div className="admin-product-row">
            <div><b>{p.name}</b><small>متوفر {(p.total || 0) - (p.sold || 0)} · مباع {p.sold || 0}</small></div>
            <button type="button" onClick={() => show(p)}>{open === p.id ? 'إغلاق' : 'عرض'}</button>
          </div>
          {open === p.id && (items === null ? <small>جاري التحميل…</small>
            : items.length === 0 ? <small>ما في مخزون.</small>
              : items.map((item) => <Item key={p.id + item.n} item={item} buyer={item.sold && buyer(p.id, item.n)} onSave={(t) => save(p.id, item.n, t)} />))}
        </div>
      ))}
    </section>
  );
}
