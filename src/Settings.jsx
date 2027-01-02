import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export default function Settings({ db, root, notify }) {
  const [s, setS] = useState(null);
  const ref = doc(db, ...root, 'public', 'data', 'settings', 'store');

  useEffect(() => {
    getDoc(ref)
      .then((d) => setS({ name: 'Forever Store', heroTitle: '', heroText: '', banner: '', color: '#14b8a6', notice: '', instagram: '', payments: [], contacts: [], ...d.data() }))
      .catch(() => notify('تعذر تحميل الإعدادات.'));
  }, []);

  if (!s) return <p>جاري التحميل…</p>;
  const set = (key, value) => setS({ ...s, [key]: value });
  const text = (key, label, props) => <label>{label}<input value={s[key]} onChange={(e) => set(key, e.target.value)} {...props} /></label>;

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
        <button type="button" className="admin-ghost" onClick={() => set(key, [...s[key], { [first]: '', [second]: '' }])}>+ إضافة</button>
      </div>
    );
  }

  async function save(e) {
    e.preventDefault();
    try {
      await setDoc(ref, s);
      notify('تم الحفظ.');
    } catch {
      notify('صلاحيات Firestore رفضت الحفظ.');
    }
  }

  return (
    <form onSubmit={save}>
      <div className="admin-panel">
        <h2>الواجهة</h2>
        {text('name', 'اسم المتجر')}
        {text('heroTitle', 'العنوان الرئيسي')}
        {text('heroText', 'النص تحت العنوان')}
        {text('banner', 'رابط صورة البانر', { type: 'url' })}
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
