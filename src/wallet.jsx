import React, { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, ROOT, money, useSession, useSettings, waLink, Layout, AuthBox, Logout, mount } from './shared.jsx';

function Wallet() {
  const session = useSession();
  const settings = useSettings();
  const [pay, setPay] = useState({});
  useEffect(() => onSnapshot(doc(db, ...ROOT, 'public', 'data', 'settings', 'payment'), (s) => setPay(s.data() || {}), () => {}), []);
  const { user, wallet } = session;
  const methods = settings.payments?.length ? settings.payments : pay.alias ? [{ name: pay.method || 'CliQ', details: pay.alias }] : [];
  const phone = settings.contacts?.find((c) => c.number)?.number || pay.whatsapp;
  return (
    <Layout page="wallet" session={session}>
      {user === undefined && <p className="empty">جاري التحميل…</p>}
      {user === null && <AuthBox />}
      {user && <>
        <section className="hero"><p>رصيدك الحالي</p><h1>{money(wallet?.balance)}</h1><p>{user.email}</p></section>
        <div className="box">
          <h2>شحن الرصيد</h2>
          <p className="desc">{pay.instructions || 'حوّل المبلغ عبر CliQ ثم أرسل الإيصال.'}</p>
          {methods.map((m, i) => <div key={i}><b className="price">{m.name}</b><p className="desc">{m.details}</p></div>)}
          {phone && <a className="btn" href={waLink(phone, `مرحباً، بدي أشحن محفظتي\nالإيميل: ${user.email}`)} target="_blank" rel="noopener noreferrer">إرسال الإيصال بالواتساب</a>}
          <Logout />
        </div>
      </>}
    </Layout>
  );
}
mount(<Wallet />);
