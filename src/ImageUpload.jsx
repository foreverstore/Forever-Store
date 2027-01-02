import React, { useState } from 'react';

// تصغير الصورة بالمتصفح حتى تنحفظ داخل قاعدة البيانات
async function compress(file, maxSide, maxChars) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    for (let side = maxSide; side >= 200; side = Math.round(side * 0.8)) {
      const k = Math.min(1, side / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const g = c.getContext('2d');
      g.fillStyle = '#161d28';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      for (const q of [0.82, 0.65, 0.5]) {
        let out = c.toDataURL('image/webp', q);
        if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', q);
        if (out.length <= maxChars) return out;
      }
    }
    throw new Error('too big');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ImageUpload({ label, value, onChange, maxSide = 600, maxChars = 80000 }) {
  const [state, setState] = useState('');
  async function pick(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setState('جاري الرفع…');
    try {
      await onChange(await compress(file, maxSide, maxChars));
      setState('تم ✓');
    } catch {
      setState('تعذر رفع الصورة، جرّب صورة ثانية.');
    }
  }
  return (
    <div className="upload">
      <span>{label}</span>
      {value && <img src={value} alt="" />}
      <label className="upload-btn">📷 {value ? 'تغيير الصورة' : 'رفع صورة'}<input type="file" accept="image/*" hidden onChange={pick} /></label>
      {value && <button type="button" className="danger" onClick={() => onChange('')}>إزالة</button>}
      {state && <small>{state}</small>}
    </div>
  );
}
