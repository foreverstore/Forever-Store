import React, { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, ROOT, money, useSession, Layout, AuthBox, Logout, mount } from './shared.jsx';

function Wallet() {
  const session = useSession();
  const [pay, setPay] = useState({});
  useEffect(() => onSnapshot(doc(db, ...ROOT, 'public', 'data', 'settings', 'payment'), (s) => setPay(s.data() || {}), () => {}), []);
  const { user, wallet } = session;
  const phone = String(pay.whatsapp || '').replace(/\D/g, '');
  const text = encodeURIComponent(`مرحباً، بدي أشحن محفظتي\nالإيميل: ${user?.email || ''}`);
  return (
    <Layout page="wallet" session={session}>
      {user === undefined && <p className="empty">جاري التحميل…</p>}
      {user === null && <AuthBox />}
      {user && <>
        <section className="hero"><p>رصيدك الحالي</p><h1>{money(wallet?.balance)}</h1><p>{user.email}</p></section>
        <div className="box">
          <h2>شحن الرصيد</h2>
          <p className="desc">{pay.instructions || 'حوّل المبلغ عبر CliQ ثم أرسل الإيصال.'}</p>
          {pay.alias && <b className="price">{pay.method || 'CliQ'}: {pay.alias}</b>}
          {phone && <a className="btn" href={`https://wa.me/${phone}?text=${text}`} target="_blank" rel="noopener noreferrer">إرسال الإيصال بالواتساب</a>}
          <Logout />
        </div>
      </>}
    </Layout>
  );
}
mount(<Wallet />);
