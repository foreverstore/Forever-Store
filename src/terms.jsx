import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {useSettings} from './shared.jsx';
import './shop.css';
function TermsPage(){
 const settings=useSettings();
 const entries=(settings.policies||[]).map((p,i)=>({p,i})).filter(({p})=>p&&String(p.title||'').trim()&&String(p.content||'').trim());
 const [selected,setSelected]=useState(()=>{const m=location.hash.match(/policy-(\\d+)/);return m?Number(m[1]):null;});
 return <div className="shop"><header className="bar"><a className="logo" href="../">{settings.logo?<img src={settings.logo} alt=""/>:<span>FS</span>}{settings.name||'Forever Store'}</a><a className="balance" href="../">رجوع للمتجر</a></header><main className="policy-page"><h1>الشروط والتبويبات</h1><p className="desc">اختر التبويب الذي تريد قراءته.</p>{!settings.policies&&<p className="empty">جاري التحميل…</p>}{settings.policies&&entries.length===0&&<p className="empty">لا توجد معلومات منشورة حالياً.</p>}<div className="policy-list">{entries.map(({p,i})=><button className="policy-item" key={i} id={'policy-'+i} onClick={()=>setSelected(selected===i?null:i)}><b>{p.title}</b>{selected===i&&<div className="policy-content">{p.content}</div>}</button>)}</div></main><footer><a className="policy-footer-link" href="../">العودة إلى المتجر</a></footer></div>;
}
createRoot(document.getElementById('root')).render(<TermsPage/>);