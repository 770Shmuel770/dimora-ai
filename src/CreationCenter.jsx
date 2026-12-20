import React, { useEffect, useState } from 'react';
import { ImagePlus, Type, Upload, WandSparkles, Sparkles, X, ShieldCheck, Box, ArrowUpLeft, Download, LoaderCircle } from 'lucide-react';
import { createImageModel } from './services/tripoClient';
import ModelViewer from './ModelViewer.jsx';
import { supabase } from './lib/supabase.js';

export default function CreationCenter({ onNotice, onViewPlans }) {
  const [mode, setMode] = useState('image');
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationMessage, setGenerationMessage] = useState('');
  const [modelFile, setModelFile] = useState(null);
  const [creditBalance, setCreditBalance] = useState(null);
  const [unlimitedCredits, setUnlimitedCredits] = useState(false);
  const [freeComputePaused, setFreeComputePaused] = useState(false);
  const modalBackendConfigured = Boolean((import.meta.env.VITE_DIMORA_MODEL_API_URL || '').trim());

  useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase.from('credit_accounts').select('balance,unlimited_credits').eq('user_id', user.id).maybeSingle();
      if (active && !error) {
        setCreditBalance(Number(data?.balance ?? 0));
        setUnlimitedCredits(Boolean(data?.unlimited_credits));
      }
    })();
    return () => { active = false; };
  }, []);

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
    setImageFile(file);
    setFileName(file.name);
    setModelFile(null);
    setGenerationMessage('');
    setMode('image');
  };

  const start = async () => {
    if (freeComputePaused) {
      onNotice('יצירת המודלים מושהית עד לחידוש הקרדיט החינמי.');
      return;
    }
    if (mode === 'text') {
      onNotice('בשלב הניסוי הנוכחי אפשר ליצור מודל מתמונה בלבד.');
      return;
    }
    if (!imageFile) {
      onNotice('לניסוי הראשון צריך להעלות תמונה. בשלב הנוכחי אפשר לבדוק יצירה מתמונה בלבד.');
      return;
    }
    setIsGenerating(true);
    setModelFile(null);
    setGenerationMessage('בודק יתרת קרדיטים ומכין את היצירה...');
    let reservation = null;
    let uploadedAssetPath = null;
    try {
      const { data: reserved, error: reserveError } = await supabase.functions.invoke('manage-model-credits', {
        body: { action: 'reserve' }
      });
      if (reserveError) {
        let detail = '';
        try { detail = await reserveError.context?.json?.().then(body => body?.error || '').catch(() => ''); } catch {}
        if (detail === 'creation_limit_reached') {
          onNotice('הגעת למכסת היצירות החודשית שהוגדרה לחשבון. אפשר לפנות למנהל האתר.');
          setGenerationMessage('מכסת היצירות החודשית הסתיימה.');
          return;
        }
        if (detail === 'insufficient_credits') {
          setCreditBalance(0);
          onNotice('נגמרו הקרדיטים בחשבון. אפשר לעבור לעמוד המסלולים.');
          setGenerationMessage('אין מספיק קרדיטים ליצירת מודל.');
          return;
        }
        throw new Error('לא הצלחנו לבדוק או לשמור קרדיטים: ' + (detail || reserveError.message));
      }
      if (!reserved?.success || !reserved?.event_id) {
        if (reserved?.error === 'creation_limit_reached') {
          onNotice('הגעת למכסת היצירות החודשית שהוגדרה לחשבון. אפשר לפנות למנהל האתר.');
          setGenerationMessage('מכסת היצירות החודשית הסתיימה.');
          return;
        }
        if (reserved?.error === 'insufficient_credits') {
          setCreditBalance(0);
          onNotice('נגמרו הקרדיטים בחשבון. אפשר לעבור לעמוד המסלולים.');
          setGenerationMessage('אין מספיק קרדיטים ליצירת מודל.');
          return;
        }
        throw new Error('לא ניתן לשריין קרדיטים ליצירה הזאת.');
      }
      reservation = reserved;
      setCreditBalance(Number(reserved.balance));
      setUnlimitedCredits(Boolean(reserved.unlimited_credits));
      setGenerationMessage('הקרדיטים נשמרו. מתחבר למנוע התלת־ממד ומעלה את התמונה...');
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData?.session?.access_token) {
        throw new Error('פג תוקף החיבור לחשבון. התחבר מחדש ונסה שוב.');
      }
      const result = await createImageModel(imageFile, {
        accessToken: sessionData.session.access_token,
        eventId: reservation.event_id
      });
      setGenerationMessage('המודל נוצר. מוריד ושומר את קובץ ה־GLB בפרויקט הפרטי שלך...');
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData?.user) throw new Error('פג תוקף החיבור לחשבון. התחבר מחדש ונסה שוב.');

      const modelResponse = await fetch(result.url);
      if (!modelResponse.ok) throw new Error('לא הצלחנו להוריד את קובץ המודל מהשרת.');
      const modelBlob = await modelResponse.blob();
      if (result.objectUrl) URL.revokeObjectURL(result.url);
      if (!modelBlob.size) throw new Error('שרת המידול החזיר קובץ GLB ריק.');
      if (modelBlob.size > 100 * 1024 * 1024) throw new Error('קובץ המודל גדול ממגבלת האחסון של 100MB.');

      uploadedAssetPath = `${userData.user.id}/${reservation.event_id}.glb`;
      const { error: uploadError } = await supabase.storage
        .from('dimora-models')
        .upload(uploadedAssetPath, modelBlob, {
          contentType: 'model/gltf-binary',
          cacheControl: '3600',
          upsert: false
        });
      if (uploadError) throw new Error('המודל נוצר, אך לא הצלחנו לשמור את קובץ ה־GLB: ' + uploadError.message);

      const { data: previewLink, error: previewError } = await supabase.storage
        .from('dimora-models')
        .createSignedUrl(uploadedAssetPath, 86400);
      if (previewError || !previewLink?.signedUrl) throw new Error('הקובץ נשמר, אך לא הצלחנו להכין קישור לתצוגה.');

      const { data: downloadLink, error: downloadError } = await supabase.storage
        .from('dimora-models')
        .createSignedUrl(uploadedAssetPath, 86400, { download: true });
      if (downloadError || !downloadLink?.signedUrl) throw new Error('הקובץ נשמר, אך לא הצלחנו להכין קישור להורדה.');

      const { data: finished, error: finishError } = await supabase.functions.invoke('manage-model-credits', {
        body: {
          action: 'complete',
          event_id: reservation.event_id,
          file_name: fileName,
          asset_path: uploadedAssetPath
        }
      });
      if (finishError || !finished?.success) {
        throw new Error('המודל הועלה לאחסון, אך רישום הפרויקט נכשל: ' + (finished?.message || finishError?.message || finished?.error || 'שגיאה לא ידועה'));
      }

      setModelFile({ ...result, url: previewLink.signedUrl, downloadUrl: downloadLink.signedUrl, storagePath: uploadedAssetPath });
      setGenerationMessage('המודל נוצר, נשמר באחסון הפרטי ומופיע בפרויקטים שלך.');
      setCreditBalance(Number(reservation.balance));
      setUnlimitedCredits(Boolean(reservation.unlimited_credits));
      reservation = null;
      onNotice('המודל נשמר בהצלחה בפרויקטים שלך.');
    } catch (error) {
      const freeLimitReached = String(error?.message || '').includes('DIMORA_FREE_CREDIT_EXHAUSTED:');
      if (freeLimitReached) {
        setFreeComputePaused(true);
        setGenerationMessage(String(error.message).replace('DIMORA_FREE_CREDIT_EXHAUSTED: ', ''));
      }
      if (uploadedAssetPath) {
        await supabase.storage.from('dimora-models').remove([uploadedAssetPath]).catch(() => {});
      }
      if (reservation?.event_id) {
        const { data: refunded } = await supabase.functions.invoke('manage-model-credits', {
          body: { action: 'refund', event_id: reservation.event_id, reason: 'generation_failed' }
        });
        if (refunded?.success) setCreditBalance(Number(refunded.balance));
      }
      if (!freeLimitReached) setGenerationMessage(error?.message || 'לא הצלחנו ליצור את המודל. הקרדיטים הוחזרו אם נשמרו קודם.');
    } finally {
      setIsGenerating(false);
    }
  };

  return <div className="creation-page">
    <section className="creation-heading">
      <div><div className="eyebrow"><span className="eyebrow-line"/> DIMORA AI CREATION</div>
        <h1>מרכז <span>היצירה</span></h1>
        <p>יצירה מתמונה באמצעות Stable Fast 3D והחזרת מודל תלת־ממדי בפורמט GLB.</p>
      </div>
      <div className="creation-plan"><Sparkles size={16}/><span>ניסוי מנוע · תמונה ל־3D</span></div>
    </section>
    <div className="creation-layout">
      <section className="creation-form-card">
        <div className="creation-card-title"><div><span className="creation-step">01</span><div><h2>איך ניצור את המודל?</h2><p>בשלב הניסוי ניתן ליצור מתמונה אחת</p></div></div><span className="creation-chip">ניסוי פעיל</span></div>
        <div className="creation-mode-tabs">
          <button disabled title="יצירה מטקסט תתווסף בשלב מאוחר יותר"><Type size={17}/> מתיאור טקסט · בקרוב</button>
          <button className={mode==='image'?'active':''} onClick={()=>setMode('image')}><ImagePlus size={17}/> מתמונה</button>
          <button disabled title="שילוב טקסט ותמונה יתווסף בשלב מאוחר יותר"><Sparkles size={17}/> טקסט + תמונה · בקרוב</button>
        </div>
        {(mode==='text'||mode==='both') && <label className="creation-field"><span>תיאור המודל</span><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="בהמשך נוכל להוסיף גם יצירה מתיאור טקסט..." rows={6}/><small>{prompt.length}/1200 תווים · בניסוי הנוכחי הטקסט עדיין לא נשלח למנוע</small></label>}
        {(mode==='image'||mode==='both') && <div className="creation-field"><span>תמונת מקור</span><label className="creation-upload">
          {image ? <><img src={image} alt="תצוגה מקדימה של תמונת המקור"/><span className="creation-file-name">{fileName}</span></> : <><span className="upload-icon"><Upload size={22}/></span><b>לחץ לבחירת תמונה</b><small>PNG, JPG או WEBP · עד 10MB</small></>}
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseImage}/>
        </label>{image && <button className="remove-image" onClick={()=>{URL.revokeObjectURL(image);setImage(null);setImageFile(null);setFileName('');setModelFile(null);setGenerationMessage('');}}><X size={14}/> הסר תמונה</button>}</div>}
        <div className="creation-options"><div><span>רמת פירוט</span><b>סטנדרטית</b></div><div><span>תוצאה</span><b>קובץ GLB</b></div><div><span>מנוע</span><b>Stable Fast 3D · חיצוני</b></div></div>
        {freeComputePaused && <div className="creation-no-credits" role="status"><div><b>יצירת המודלים מושהית זמנית</b><span>הקרדיט החינמי של שרת DIMORA הסתיים או שמגבלת השימוש הופעלה. היצירה תתחדש לאחר חידוש הקרדיט.</span></div></div>}
        {unlimitedCredits && <div className="creation-unlimited-status" role="status"><b>קרדיטים בחשבון DIMORA ללא הגבלה</b><span>הגדרה זו נוגעת לקרדיטים באתר בלבד; היא אינה מעניקה זמן GPU או קרדיט ב־Modal.</span></div>}
        {!modalBackendConfigured && <div className="creation-no-credits" role="status"><div><b>שרת המידול של DIMORA עדיין לא חובר</b><span>יצירת מודלים תופעל לאחר פרסום שרת Modal והגדרת כתובת ה־API. לא תישלח תמונה לשרת Hugging Face הציבורי.</span></div></div>}
        {!unlimitedCredits && creditBalance === 0 && <div className="creation-no-credits" role="status"><div><b>נגמרו לך הקרדיטים</b><span>כדי להמשיך ליצור, אפשר לעבור לעמוד המסלולים ולבדוק את האפשרויות.</span></div><button onClick={onViewPlans}>לצפייה במסלולים <ArrowUpLeft size={15}/></button></div>}
        <button className="creation-submit" onClick={start} disabled={isGenerating || freeComputePaused || !modalBackendConfigured || mode === 'text' || !imageFile}><WandSparkles size={18}/> {isGenerating ? 'יוצר מודל...' : 'צור מודל תלת־ממדי'} {isGenerating ? <LoaderCircle size={17}/> : <ArrowUpLeft size={17}/>}</button>
        {generationMessage && <p className="creation-disclaimer" role="status">{generationMessage}</p>}
        {modelFile && <a className="creation-submit" href={modelFile.downloadUrl} target="_blank" rel="noreferrer"><Download size={17}/> הורדת מודל GLB</a>}
        <p className="creation-disclaimer"><ShieldCheck size={14}/> {modalBackendConfigured ? 'התמונה נשלחת למנוע Stable Fast 3D של DIMORA דרך שרת GPU.' : 'שרת DIMORA עדיין לא פורסם; לא תתבצע שליחת תמונות למנוע חיצוני.'} המנוע עשוי להיות עמוס או לא זמין. Powered by Stability AI.</p>
      </section>
      <aside className="creation-side">
        <div className="creation-preview-card"><div className="preview-top"><span><span className="preview-live"/> Stable Fast 3D · בדיקת API</span><span>TEST</span></div><div className={`creation-preview-art ${modelFile ? 'has-model' : ''}`}>{modelFile ? <ModelViewer src={modelFile.url}/> : <><div className="preview-ring ring-one"/><div className="preview-ring ring-two"/><div className="preview-cube"><div/></div><span className="preview-spark spark-one">✦</span><span className="preview-spark spark-two">✧</span></>}</div><h3>{modelFile ? 'המודל שלך מוכן לתצוגה' : 'המודל הראשון של DIMORA'}</h3><p>{modelFile ? 'אפשר לסובב את המודל ולשנות את זווית הצפייה. קובץ GLB זמין להורדה.' : 'החיבור למנוע מתבצע אוטומטית כשלוחצים על יצירת מודל. לאחר הצלחה יוצג כאן המודל התלת־ממדי.'}</p></div>
        <div className="creation-info-card"><div><Box size={17}/><b>מה בודקים בניסוי?</b></div><ol><li>העלאת תמונה למנוע.</li><li>יצירת מודל תלת־ממדי אמיתי.</li><li>קבלת קובץ GLB להורדה.</li><li>בהמשך: תצוגה ועריכה באתר.</li></ol></div>
      </aside>
    </div>
  </div>;
}
