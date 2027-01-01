import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Forever Store could not find the #root element.');
}

const root = ReactDOM.createRoot(rootElement);

function showStartupError(error) {
  console.error('Forever Store startup failed:', error);
  const message = error?.message || String(error || 'Unknown error');

  root.render(
    <main dir="rtl" style={{
      minHeight: '100vh', display: 'grid', placeItems: 'center',
      padding: '24px', background: '#0c0f14', color: '#f1f5f9',
      fontFamily: 'Cairo, system-ui, sans-serif'
    }}>
      <section style={{
        width: '100%', maxWidth: '520px', padding: '24px',
        border: '1px solid #7f1d1d', borderRadius: '18px',
        background: '#171923', textAlign: 'right'
      }}>
        <h1 style={{ margin: '0 0 12px', color: '#fca5a5', fontSize: '20px' }}>
          تعذّر تشغيل Forever Store
        </h1>
        <p style={{ margin: '0 0 12px', color: '#cbd5e1', fontSize: '14px' }}>
          صار خطأ أثناء تحميل التطبيق. هاي تفاصيل الخطأ لتسهيل إصلاحه:
        </p>
        <pre dir="ltr" style={{
          whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
          padding: '12px', borderRadius: '10px', background: '#090b10',
          color: '#fca5a5', fontSize: '12px'
        }}>{message}</pre>
        <button type="button" onClick={() => window.location.reload()} style={{
          width: '100%', marginTop: '14px', padding: '12px',
          border: 0, borderRadius: '10px', background: '#4f46e5',
          color: 'white', fontWeight: 700
        }}>إعادة المحاولة</button>
      </section>
    </main>
  );
}

root.render(
  <main dir="rtl" style={{
    minHeight: '100vh', display: 'grid', placeItems: 'center',
    background: '#0c0f14', color: '#a5b4fc',
    fontFamily: 'Cairo, system-ui, sans-serif'
  }}>جاري تشغيل Forever Store…</main>
);

(async () => {
  try {
    const { default: App } = await import('./App.jsx');
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  } catch (error) {
    showStartupError(error);
  }
})();
