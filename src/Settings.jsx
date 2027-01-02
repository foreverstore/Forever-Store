import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import ImageUpload from './ImageUpload.jsx';

export default function Settings({ db, root, notify, section = 'all' }) {
  const [s, setS] = useState(null);
  const ref = doc(db, ...root, 'public', 'data', 'settings', 'store');

  useEffect(() => {
    getDoc(ref)
      .then((d) => setS({ name: 'Forever Store', heroTitle: '', heroText: '', banner: '', logo: '', color: '#14b8a6', notice: '', instagram: '', payments: [], contacts: [], orderCount: 500, customerCount: 365, ...d.data(), policies: d.data()?.policies || Array.from({ length: 6 }, () => ({ title: '', content: '' })) }))
      .catch(() => notify('تعذر تحميل الإعدادات.'));
  }, []);

  if (!s) return <p>جاري التحميل…</p>;
  const set = (key, value) => setS({ ...s, [key]: value });
  const text = (key, label, props) => <label>{label}<input value={s[key]} onChange={(e) => set(key, e.target.value)} {...props} /></label>;

  // الصورة بتنحفظ فوراً بدون زر الحفظ
  const image = (key, label, props) => <ImageUpload label={label} value={s[key]} {...props} onChange={async (url) => {
    await setDoc(ref, { [key]: url }, { merge: true });
    setS((prev) => ({ ...prev, [key]: url }));
  }} />;

  function list(key, title, first, firstLabel, second, secondLabel) {
    const change = (i, k, v) => set(key, s[key].map((x, j) => (j === i ? { ...x, [k]: v } : x)));
    return (
      <div className="admin-panel">
        <h2>{title}</h2>
        {s[key].map((x, i) => (
          <div className="settings-row" key={i}>
            <label>{firstLabel}<input value={x[first]} onChange={(e) => change(i, first, e.target.value)} /></label>
            <label>{secondLabel}<input value={x[second]} onChange={(e) => change(i, second, e.target.value)} /></label>
            <button type="button" className="danger" onClick={() => set(key, s[key].filter((_, j) => j !== i))}>حذف</button>
          </div>
        ))}
        {s[key].length < 6 && <button type="button" className="admin-ghost" onClick={() => set(key, [...s[key], { [first]: '', [second]: '' }])}>+ إضافة</button>}
      </div>
    );
  }

  const updatePolicy = (index, key, value) => set('policies', (s.policies || []).map((p, i) => i === index ? { ...p, [key]: value } : p));

  async function save(e) {
    e.preventDefault();
    try {
      await setDoc(ref, s);
      notify('تم الحفظ.');
    } catch {
      notify('صلاحيات Firestore رفضت الحفظ.');
    }
  }

  if (section === 'policies') {
    return (
      <form onSubmit={save}>
        <section className="admin-panel">
          <h2>الشروط والتبويبات</h2>
          <p className="policy-hint">ست خانات فارغة. اكتب عنوان كل تبويب ومحتواه، واترك أي خانة لا تريد عرضها فارغة.</p>
          {(s.policies || []).map((p, i) => (
            <div className="policy-editor" key={i}>
              <div className="settings-row"><h3>الخانة {i + 1}</h3><button type="button" className="danger" onClick={() => set('policies', s.policies.filter((_, j) => j !== i))}>حذف التبويب</button></div>
              <label>عنوان التبويب<input value={p.title || ''} placeholder="اكتب العنوان بنفسك" onChange={(e) => updatePolicy(i, 'title', e.target.value)} /></label>
              <label>المحتوى<textarea rows={7} value={p.content || ''} placeholder="اكتب النص الذي تريد أن يقرأه العميل" onChange={(e) => updatePolicy(i, 'content', e.target.value)} /></label>
            </div>
          ))}
          {s.policies.length < 6 && <button type="button" className="admin-ghost" onClick={() => set('policies', [...s.policies, { title: '', content: '' }])}>+ إضافة تبويب ({s.policies.length}/6)</button>}
        </section>
        <button>حفظ التبويبات</button>
      </form>
    );
  }

  return (
    <form onSubmit={save}>
      <div className="admin-panel"><h2>إحصائيات المتجر</h2><p className="policy-hint">أدخل الأرقام الحقيقية فقط؛ تظهر بحركة عدّ تصاعدية مدتها 3 ثوانٍ.</p><label>عدد الطلبات المنجزة<input type="number" min="0" step="1" value={s.orderCount ?? 0} onChange={e=>set('orderCount',Math.max(0,Number(e.target.value)||0))}/></label><label>عدد العملاء<input type="number" min="0" step="1" value={s.customerCount ?? 0} onChange={e=>set('customerCount',Math.max(0,Number(e.target.value)||0))}/></label></div>
      <div className="admin-panel">
        <h2>الواجهة</h2>
        {text('name', 'اسم المتجر')}
        {text('heroTitle', 'العنوان الرئيسي')}
        {text('heroText', 'النص تحت العنوان')}
        {image('logo', 'شعار المتجر', { maxSide: 200, maxChars: 30000 })}
        {image('banner', 'صورة البانر', { maxSide: 1200, maxChars: 180000 })}
        {text('color', 'اللون الأساسي', { type: 'color' })}
        {text('notice', 'إعلان يظهر أعلى الموقع')}
      </div>
      {list('payments', 'طرق الدفع', 'name', 'الاسم (مثال: CliQ)', 'details', 'التفاصيل (الاسم أو الرقم)')}
      {list('contacts', 'أرقام التواصل (واتساب)', 'label', 'الاسم (مثال: الدعم)', 'number', 'الرقم')}
      <div className="admin-panel">{text('instagram', 'حساب Instagram')}</div>
      <button>حفظ التغييرات</button>
    </form>
  );
}
