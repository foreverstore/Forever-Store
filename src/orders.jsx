import React, { useEffect, useState } from 'react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db, ROOT, money, ordersRef, useSession, Layout, AuthBox, mount } from './shared.jsx';

function Orders() {
  const session = useSession();
  const [list, setList] = useState(null);
  const { user } = session;
  useEffect(() => {
    setList(null);
    if (!user) return;
    return onSnapshot(ordersRef(user.uid), async (s) => {
      const all = await Promise.all(s.docs.map(async (d) => {
        const o = { id: d.id, ...d.data({ serverTimestamps: 'estimate' }) };
        if (o.productId && Number.isInteger(o.n)) {
          const item = await getDoc(doc(db, ...ROOT, 'public', 'data', 'catalog', o.productId, 'stock', String(o.n))).catch(() => null);
          o.deliveryInfo = item?.data()?.secret;
        }
        return o;
      }));
      setList(all.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
    }, () => setList([]));
  }, [user]);
  return (
    <Layout page="orders" session={session}>
      {user === null && <AuthBox />}
      {user !== null && list === null && <p className="empty">جاري التحميل…</p>}
      {user && list?.length === 0 && <p className="empty">لسا ما عندك طلبات.</p>}
      {user && list?.map((o) => (
        <div className="box" key={o.id}>
          <b>{o.productName}</b>
          <small>{money(o.price)}{o.status ? ' · ' + o.status : ''}</small>
          {o.deliveryInfo && <>
            <code dir="ltr">{o.deliveryInfo}</code>
            <button className="link" onClick={() => navigator.clipboard.writeText(o.deliveryInfo)}>نسخ</button>
          </>}
        </div>
      ))}
    </Layout>
  );
}
mount(<Orders />);
