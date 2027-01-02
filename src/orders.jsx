import React, { useEffect, useState } from 'react';
import { doc, getDoc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, ROOT, money, ordersRef, useSession, Layout, AuthBox, mount } from './shared.jsx';

function ReviewForm({order,user}){const [name,setName]=useState('');const [rating,setRating]=useState('5');const [comment,setComment]=useState('');const [sent,setSent]=useState(!!order.reviewed);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');async function submit(e){e.preventDefault();if(!name.trim()||!comment.trim())return;setBusy(true);setMessage('');try{await setDoc(doc(db,...ROOT,'public','data','reviews',order.id),{uid:user.uid,orderId:order.id,customerName:name.trim().slice(0,50),rating:Number(rating),comment:comment.trim().slice(0,500),productName:order.productName||'طلب من المتجر',createdAt:serverTimestamp()});setSent(true);}catch{setMessage('تعذر نشر التقييم. تأكد أن الطلب تم تسليمه ثم حاول مجدداً.');}finally{setBusy(false);}}if(sent)return <p className="review-success">شكراً! تقييمك منشور الآن ❤️</p>;if(!order.deliveryInfo)return null;return <form className="review-form" onSubmit={submit}><b>قيّم تجربتك معنا</b><label>اسم العميل<input required maxLength={50} value={name} onChange={e=>setName(e.target.value)} placeholder="اسمك"/></label><label>التقييم<select value={rating} onChange={e=>setRating(e.target.value)}><option value="5">★★★★★ — 5 من 5</option><option value="4">★★★★ — 4 من 5</option><option value="3">★★★ — 3 من 5</option><option value="2">★★ — 2 من 5</option><option value="1">★ — 1 من 5</option></select></label><label>تعليقك<textarea required rows={3} maxLength={500} value={comment} onChange={e=>setComment(e.target.value)} placeholder="احكيلنا عن تجربتك..."/></label><button className="btn" disabled={busy}>{busy?'جارٍ النشر…':'نشر التقييم'}</button>{message&&<small>{message}</small>}</form>;}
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
        o.reviewed=(await getDoc(doc(db,...ROOT,'public','data','reviews',d.id)).catch(()=>null))?.exists()||false;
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
          <ReviewForm order={o} user={user}/>
        </div>
      ))}
    </Layout>
  );
}
mount(<Orders />);
