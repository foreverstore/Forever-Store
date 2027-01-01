import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

const root = createRoot(document.getElementById('root'));
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error('Forever Store:', error); }
  render() {
    if (this.state.error) return <main dir="rtl" style={{minHeight:'100vh',padding:24,display:'grid',placeItems:'center',fontFamily:'system-ui'}}><section style={{maxWidth:520}}><h2>صار خطأ بتشغيل المتجر</h2><pre style={{whiteSpace:'pre-wrap',direction:'ltr',background:'#eee',padding:16,borderRadius:8}}>{this.state.error.message}</pre><button onClick={()=>location.reload()}>إعادة المحاولة</button></section></main>;
    return this.props.children;
  }
}
root.render(<ErrorBoundary><App /></ErrorBoundary>);

// Cache the lightweight storefront shell and built assets on the customer's device.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('Offline cache unavailable:', error));
  }, { once: true });
}
