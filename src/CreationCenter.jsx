import React, { useEffect, useState } from 'react';
import { ImagePlus, Type, Upload, WandSparkles, Sparkles, X, ShieldCheck, Box, ArrowUpLeft } from 'lucide-react';

export default function CreationCenter({ onNotice }) {
  const [mode, setMode] = useState('text');
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState(null);
  const [fileName, setFileName] = useState('');
  useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);
  const chooseImage = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotice('אפשר לבחור קובץ תמונה בלבד.');
      event.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      onNotice('התמונה גדולה מדי. בחר תמונה עד 10MB.');
      event.target.value = '';
      return;
    }
    if (image) URL.revokeObjectURL(image);
    setImage(URL.createObjectURL(file));
    setFileName(file.name);
    setMode('image');
  };
  const start = () => onNotice('מרכז היצירה מוכן מבחינת הממשק. מנוע יצירת המודלים בענן עדיין לא חובר, ולכן הבקשה לא נשלחה.');
  return <div className="creation-page">
    <section className="creation-heading">
      <div><div className="eyebrow"><span className="eyebrow-line"/> DIMORA AI CREATION</div>
        <h1>מרכז <span>היצירה</span></h1>
        <p>התחל מרעיון, מתמונה או משילוב של שניהם — והכן את הבקשה למודל התלת־ממדי שלך.</p>
      </div>
      <div className="creation-plan"><Sparkles size={16}/><span>מרחב יצירה אישי</span></div>
    </section>
    <div className="creation-layout">
      <section className="creation-form-card">
        <div className="creation-card-title"><div><span className="creation-step">01</span><div><h2>איך ניצור את המודל?</h2><p>בחר את נקודת ההתחלה שלך</p></div></div><span className="creation-chip">יצירה חדשה</span></div>
        <div className="creation-mode-tabs">
          <button className={mode==='text'?'active':''} onClick={()=>setMode('text')}><Type size={17}/> מתיאור טקסט</button>
          <button className={mode==='image'?'active':''} onClick={()=>setMode('image')}><ImagePlus size={17}/> מתמונה</button>
          <button className={mode==='both'?'active':''} onClick={()=>setMode('both')}><Sparkles size={17}/> טקסט + תמונה</button>
        </div>
        {(mode==='text'||mode==='both') && <label className="creation-field"><span>תיאור המודל</span><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="לדוגמה: רובוט ידידותי בסגנון עתידני, עם גוף כסוף, עיניים כחולות ופרטים מדויקים..." rows={6}/><small>{prompt.length}/1200 תווים</small></label>}
        {(mode==='image'||mode==='both') && <div className="creation-field"><span>תמונת מקור</span><label className="creation-upload">
          {image ? <><img src={image} alt="תצוגה מקדימה של תמונת המקור"/><span className="creation-file-name">{fileName}</span></> : <><span className="upload-icon"><Upload size={22}/></span><b>לחץ לבחירת תמונה</b><small>PNG, JPG או WEBP · עד 10MB</small></>}
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseImage}/>
        </label>{image && <button className="remove-image" onClick={()=>{URL.revokeObjectURL(image);setImage(null);setFileName('');}}><X size={14}/> הסר תמונה</button>}</div>}
        <div className="creation-options"><div><span>רמת פירוט</span><b>סטנדרטית</b></div><div><span>תוצאה</span><b>מודל תלת־ממדי</b></div><div><span>מנוע</span><b>ענן · בהכנה</b></div></div>
        <button className="creation-submit" onClick={start} disabled={(mode==='text'&&!prompt.trim())||(mode==='image'&&!image)||(mode==='both'&&!prompt.trim()&&!image)}><WandSparkles size={18}/> הכנת מודל <ArrowUpLeft size={17}/></button>
        <p className="creation-disclaimer"><ShieldCheck size={14}/> הקבצים נשארים כרגע בתצוגה המקומית בדפדפן. מנוע היצירה והעלאה מאובטחת יתחברו בשלב הבא.</p>
      </section>
      <aside className="creation-side">
        <div className="creation-preview-card"><div className="preview-top"><span><span className="preview-live"/> תצוגת סביבת היצירה</span><span>PREVIEW</span></div><div className="creation-preview-art"><div className="preview-ring ring-one"/><div className="preview-ring ring-two"/><div className="preview-cube"><div/></div><span className="preview-spark spark-one">✦</span><span className="preview-spark spark-two">✧</span></div><h3>הרעיון הבא שלך מתחיל כאן</h3><p>אחרי חיבור מנוע ה־AI, המודל שייווצר יופיע כאן ויוכל לעבור לעריכה ב־Blender.</p></div>
        <div className="creation-info-card"><div><Box size={17}/><b>מה יקרה בהמשך?</b></div><ol><li>הבקשה תישלח למנוע AI מאובטח.</li><li>המודל ייווצר ויוצג בתצוגה תלת־ממדית.</li><li>אפשר יהיה להעביר אותו ל־Blender ולערוך.</li><li>בסיום ניתן יהיה לייצא את המודל.</li></ol></div>
      </aside>
    </div>
  </div>;
}
