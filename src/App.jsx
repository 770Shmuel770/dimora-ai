import React, { useEffect, useState } from 'react';
import {
  Home, FolderKanban, WandSparkles, Box, Clapperboard, Layers3, Library,
  Users, GraduationCap, Settings, Search, Bell, ChevronDown, Plus,
  ArrowUpLeft, Sparkles, ImagePlus, Type, Upload, SlidersHorizontal,
  Rotate3D, Move3D, Scaling, MousePointer2, Eye, MoreHorizontal, Play, Clock3,
  Command, Crown, CircleHelp, Menu, X, Check, LockKeyhole, Copy, Trash2, PencilLine, Save, UserRound, BellRing,
  ShieldCheck, Activity, UsersRound, Database, Megaphone, Settings2, FileText, CreditCard, Wallet, ReceiptText
} from 'lucide-react';
import ThreePreview from './ThreePreview.jsx';
import CreationCenter from './CreationCenter.jsx';
import ModelViewer from './ModelViewer.jsx';
import Plans from './Plans.jsx';
import { supabase } from './lib/supabase.js';
import dimoraLogo from '../לוגו תלת־ממדי עתידני DIMORA AI.png';

const nav = [
  { title: 'ראשי', items: [['בית', Home], ['הפרויקטים שלי', FolderKanban]] },
  { title: 'יצירה וסטודיו', items: [['מרכז היצירה', WandSparkles], ['מידול ועריכה', Box], ['אנימציה', Clapperboard], ['סטודיו סצנות', Layers3]] },
  { title: 'משאבים', items: [['ספריית נכסים', Library]] },
  { title: 'קהילה ולמידה', items: [['קהילת יוצרים', Users], ['מרכז למידה', GraduationCap]] }
];
const materials = [
  { id:'chrome', name:'כרום מלוטש', sub:'מתכת • החזר אור גבוה', color:'#a8c8e8' },
  { id:'gold', name:'זהב חם', sub:'מתכת • גימור יוקרתי', color:'#d69a43' },
  { id:'violet', name:'סגול מט', sub:'משטח • גימור רך', color:'#9878ef' },
  { id:'cyan', name:'טורקיז זוהר', sub:'זכוכית • אפקט זוהר', color:'#39d9df' },
  { id:'rose', name:'ורוד פנינה', sub:'פנינה • החזר עדין', color:'#df8db4' }
];

function Brand() {
  return <div className="brand"><img src={dimoraLogo} alt="DIMORA AI" /></div>;
}
function App() {
  const [page, setPage] = useState(() => {
    try { return localStorage.getItem('dimora-start-page') || 'בית'; } catch { return 'בית'; }
  });
  const [material, setMaterial] = useState('chrome');
  const [isAdmin, setIsAdmin] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState(null);
  const [usersCountError, setUsersCountError] = useState(false);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminUsersLoading, setAdminUsersLoading] = useState(false);
  const [adminUsersError, setAdminUsersError] = useState('');
  const [adminSavingUserId, setAdminSavingUserId] = useState(null);
  const [adminRefreshKey, setAdminRefreshKey] = useState(0);
  const [adminUserSearch, setAdminUserSearch] = useState('');
  const [selectedAdminUserId, setSelectedAdminUserId] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState(() => {
    try { return localStorage.getItem('dimora-editor-mode') || 'מתחיל'; } catch { return 'מתחיל'; }
  });
  const [profileName, setProfileName] = useState(() => {
    try { return localStorage.getItem('dimora-profile-name') || 'היוצר שלי'; } catch { return 'היוצר שלי'; }
  });
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    try { return localStorage.getItem('dimora-notifications-enabled') !== 'false'; } catch { return true; }
  });
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [subscriptionInfo, setSubscriptionInfo] = useState({loading:false, plan:'free', status:'inactive', credits:null, error:''});
  const [startPage, setStartPage] = useState(() => {
    try { return localStorage.getItem('dimora-start-page') || 'בית'; } catch { return 'בית'; }
  });
  const [notice, setNotice] = useState('');
  const [savedProjects, setSavedProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState('');
  const [bridgeToken, setBridgeToken] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('dimora-bridge-session') || 'null');
      if (saved?.token && saved.expiresAt > Date.now()) return saved.token;
      localStorage.removeItem('dimora-bridge-session');
    } catch {}
    return '';
  });
  const [bridgeStatus, setBridgeStatus] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('dimora-bridge-session') || 'null');
      return saved?.token && saved.expiresAt > Date.now() ? 'בודק חיבור...' : 'לא נבדק';
    } catch { return 'לא נבדק'; }
  });
  const [bridgeBusy, setBridgeBusy] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(true);
  const toggleMenu = () => {
    if (window.matchMedia('(max-width: 800px)').matches) setMobileOpen(open => !open);
    else setDesktopMenuOpen(open => !open);
  };
  const closeMenu = () => {
    if (window.matchMedia('(max-width: 800px)').matches) setMobileOpen(false);
    else setDesktopMenuOpen(false);
  };
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const addNotification = (title, message) => setNotifications(items => [{id: Date.now(), title, message, time: new Date().toLocaleTimeString('he-IL', {hour:'2-digit', minute:'2-digit'}), read:false}, ...items]);
  const unreadNotifications = notifications.filter(item => !item.read).length;
  const [tab, setTab] = useState('חומרים');
  const [tool, setTool] = useState('select');
  const [sceneObjects, setSceneObjects] = useState([{id:'starter',type:'torus',name:'מודל לדוגמה'}]);
  const [selectedObject, setSelectedObject] = useState('starter');
  const addObject = (type, name) => { const id = `${type}-${Date.now()}`; setSceneObjects(items => [...items, {id,type,name}]); setSelectedObject(id); };
  const renameObject = () => {
    const current = sceneObjects.find(obj => obj.id === selectedObject);
    if (!current) return;
    const nextName = window.prompt('מה יהיה השם החדש של האובייקט?', current.name);
    if (nextName && nextName.trim()) setSceneObjects(items => items.map(obj => obj.id === selectedObject ? {...obj, name:nextName.trim()} : obj));
  };
  const duplicateObject = () => {
    const current = sceneObjects.find(obj => obj.id === selectedObject);
    if (!current) return;
    const id = current.type + '-' + Date.now();
    setSceneObjects(items => [...items, {...current, id, name:current.name + ' - עותק'}]);
    setSelectedObject(id);
  };
  const deleteObject = () => {
    const current = sceneObjects.find(obj => obj.id === selectedObject);
    if (!current || !window.confirm('למחוק את ' + current.name + ' מהסצנה?')) return;
    const remaining = sceneObjects.filter(obj => obj.id !== selectedObject);
    setSceneObjects(remaining);
    setSelectedObject(remaining[0]?.id || null);
  };
  useEffect(() => {
    let active = true;
    const checkRole = async (currentSession) => {
      if (!currentSession?.user) { if (active) setIsAdmin(false); return; }
      const { data, error } = await supabase.from('profiles').select('role').eq('id', currentSession.user.id).maybeSingle();
      if (active) setIsAdmin(!error && data?.role === 'admin');
    };
    supabase.auth.getSession().then(({ data }) => checkRole(data?.session));
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      checkRole(currentSession);
    });
    const handleAdminNavigation = () => {
      if (isAdmin) go('ניהול');
    };
    window.addEventListener('dimora:navigate', handleAdminNavigation);
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
      window.removeEventListener('dimora:navigate', handleAdminNavigation);
    };
  }, [isAdmin]);

  useEffect(() => {
    if (page === 'ניהול' && !isAdmin) setPage('בית');
  }, [page, isAdmin]);

  useEffect(() => {
    if (page !== 'ניהול' || !isAdmin) return;
    let active = true;
    const loadUserCount = async () => {
      setUsersCountError(false);
      const { data, error } = await supabase.rpc('admin_user_count');
      if (!active) return;
      if (error) {
        setUsersCountError(true);
        setRegisteredUsers(null);
      } else {
        setRegisteredUsers(Number(data));
      }
    };
    loadUserCount();
    return () => { active = false; };
  }, [page, isAdmin]);

  useEffect(() => {
    if (page !== 'ניהול משתמשים' || !isAdmin) return;
    let active = true;
    setAdminUsersLoading(true);
    setAdminUsersError('');
    Promise.all([
      supabase.rpc('admin_list_users'),
      supabase.rpc('admin_list_user_entitlements')
    ]).then(([usersResult, entitlementsResult]) => {
      if (!active) return;
      if (usersResult.error || entitlementsResult.error) {
        setAdminUsersError('לא ניתן לטעון את נתוני המשתמשים וההרשאות: ' + (usersResult.error?.message || entitlementsResult.error?.message));
      } else {
        const entitlements = new Map((entitlementsResult.data || []).map(item => [item.user_id, item]));
        setAdminUsers((usersResult.data || []).map(user => {
          const entitlement = entitlements.get(user.user_id) || {};
          return {
            ...user,
            creation_limit: entitlement.creation_limit ?? null,
            unlimited_credits: Boolean(entitlement.unlimited_credits),
            admin_edit_unlimited: Boolean(entitlement.unlimited_credits),
            creations_this_month: Number(entitlement.creations_this_month || 0),
            admin_edit_plan: user.plan || 'free',
            admin_edit_balance: entitlement.unlimited_credits ? '0' : String(user.credit_balance ?? 0),
            admin_edit_limit: entitlement.creation_limit == null ? '0' : String(entitlement.creation_limit),
            admin_edit_unlimited: Boolean(entitlement.unlimited_credits)
          };
        }));
      }
      setAdminUsersLoading(false);
    }).catch(error => {
      if (active) {
        setAdminUsersError('לא ניתן לטעון את רשימת המשתמשים: ' + (error.message || 'שגיאה לא ידועה'));
        setAdminUsersLoading(false);
      }
    });
    return () => { active = false; };
  }, [page, isAdmin, adminRefreshKey]);

  useEffect(() => {
    if (bridgeToken) checkBlenderBridge();
  }, []);
  useEffect(() => {
    if (page !== 'הפרויקטים שלי') return;
    let active = true;
    setProjectsLoading(true);
    setProjectsError('');
    (async () => {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData?.user) throw new Error('כדי לראות את הפרויקטים צריך להתחבר לחשבון.');
      const { data, error } = await supabase
        .from('user_projects')
        .select('id,name,description,status,asset_url,created_at')
        .eq('user_id', userData.user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const withLinks = await Promise.all((data || []).map(async project => {
        if (!project.asset_url) return { ...project, previewUrl: null, downloadUrl: null };
        const [preview, download] = await Promise.all([
          supabase.storage.from('dimora-models').createSignedUrl(project.asset_url, 86400),
          supabase.storage.from('dimora-models').createSignedUrl(project.asset_url, 86400, { download: true })
        ]);
        return {
          ...project,
          previewUrl: preview.error ? null : preview.data?.signedUrl || null,
          downloadUrl: download.error ? null : download.data?.signedUrl || null
        };
      }));
      if (active) setSavedProjects(withLinks);
    })().catch(error => {
      if (active) setProjectsError(error?.message || 'לא הצלחנו לטעון את הפרויקטים.');
    }).finally(() => {
      if (active) setProjectsLoading(false);
    });
    return () => { active = false; };
  }, [page]);
  useEffect(() => {
    document.title = page === 'בית' ? 'DIMORA AI — Create beyond imagination' : `${page} | DIMORA AI`;
  }, [page]);
  useEffect(() => {
    const handleShortcut = event => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const saveBridgeToken = value => {
    setBridgeToken(value);
    try {
      if (value.trim()) {
        localStorage.setItem('dimora-bridge-session', JSON.stringify({
          token: value.trim(),
          expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
        }));
      } else {
        localStorage.removeItem('dimora-bridge-session');
      }
    } catch {
      setNotice('לא ניתן לשמור את המפתח בדפדפן. אפשר להדביק אותו מחדש.');
    }
  };
  const activeMaterial = materials.find(m => m.id === material);
  const searchItems = [...new Map([...nav.flatMap(group => group.items.map(([name, Icon]) => [name, {name, Icon}])), ['הגדרות', {name:'הגדרות', Icon:Settings}], ['מנויים ותשלומים', {name:'מנויים ותשלומים', Icon:CreditCard}]]).values()].filter(item => item.name.includes(searchQuery.trim()));
  const go = p => { setPage(p); setMobileOpen(false); };
  const saveAdminUserEntitlements = async user => {
    const plan = user.admin_edit_plan ?? user.plan ?? 'free';
    const balance = Number(user.admin_edit_balance ?? user.credit_balance ?? 0);
    const limitText = user.admin_edit_limit !== undefined ? String(user.admin_edit_limit) : (user.creation_limit == null ? '0' : String(user.creation_limit));
    const requestedLimit = Number(limitText);
    const creationLimit = requestedLimit < 1 ? null : requestedLimit;
    const unlimitedCredits = balance < 1;
    if (!Number.isInteger(balance) || balance < 0 || balance > 1000000 ||
        (creationLimit !== null && (!Number.isInteger(creationLimit) || creationLimit < 0 || creationLimit > 100000))) {
      setNotice('בדוק את הערכים: קרדיטים ומספר יצירות חייבים להיות מספרים שלמים וחיוביים.');
      return;
    }
    setAdminSavingUserId(user.user_id);
    try {
      const { data, error } = await supabase.rpc('admin_update_user_entitlements', {
        p_user_id: user.user_id,
        p_plan: plan,
        p_credit_balance: balance,
        p_creation_limit: creationLimit,
        p_unlimited_credits: unlimitedCredits
      });
      if (error) throw error;
      if (!data?.success) throw new Error('העדכון לא אושר על ידי השרת.');
      setAdminUsers(items => items.map(item => item.user_id === user.user_id ? {
        ...item, plan, credit_balance: balance, creation_limit: creationLimit,
        unlimited_credits: unlimitedCredits,
        subscription_status: 'active',
        admin_edit_plan: plan, admin_edit_balance: unlimitedCredits ? '0' : String(balance),
        admin_edit_limit: creationLimit == null ? '0' : String(creationLimit),
        admin_edit_unlimited: unlimitedCredits
      } : item));
      setNotice('ההרשאות של המשתמש עודכנו ונשמרו בשרת.');
    } catch (error) {
      setNotice('לא ניתן לשמור את ההרשאות: ' + (error.message || 'שגיאה לא ידועה'));
    } finally {
      setAdminSavingUserId(null);
    }
  };
  useEffect(() => {
    if (page !== 'מנויים ותשלומים') return;
    let active = true;
    setSubscriptionInfo(s => ({...s, loading:true, error:''}));
    (async () => {
      try {
        const {data:{user}, error:userError} = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) throw new Error('יש להתחבר לחשבון כדי לצפות בפרטי המנוי.');
        const [billingResult, creditsResult] = await Promise.all([
          supabase.from('billing_accounts').select('plan,status,provider,current_period_end').eq('user_id',user.id).maybeSingle(),
          supabase.from('credit_accounts').select('balance,lifetime_used,unlimited_credits').eq('user_id',user.id).maybeSingle()
        ]);
        if (billingResult.error) throw billingResult.error;
        if (creditsResult.error) throw creditsResult.error;
        if (active) setSubscriptionInfo({loading:false,plan:billingResult.data?.plan||'free',status:billingResult.data?.status||'inactive',provider:billingResult.data?.provider||null,periodEnd:billingResult.data?.current_period_end||null,credits:creditsResult.data?.balance??0,unlimitedCredits:Boolean(creditsResult.data?.unlimited_credits),used:creditsResult.data?.lifetime_used??0,error:''});
      } catch (error) {
        if (active) setSubscriptionInfo(s=>({...s,loading:false,error:error.message||'לא ניתן לטעון את פרטי המנוי.'}));
      }
    })();
    return () => {active=false;};
  }, [page]);
  const choosePlan = async (plan) => {
    if (plan.id !== 'free') {
      setNotice('בחירת מסלול בתשלום תופעל לאחר חיבור ספק תשלומים.');
      return;
    }
    setNotice('מפעיל את המסלול החינמי...');
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!userData?.user) {
        setNotice('כדי להפעיל את המסלול החינמי צריך להתחבר לחשבון DIMORA.');
        return;
      }
      const { data, error } = await supabase.rpc('activate_free_plan');
      if (error) throw error;
      if (!data?.success) throw new Error('הפעלת המסלול לא הושלמה.');
      go('בית');
      setNotice('המסלול החינמי הופעל בהצלחה! קיבלת 100 קרדיטים.');
    } catch (error) {
      console.error('Free plan activation failed', error);
      setNotice('לא הצלחנו להפעיל את המסלול כרגע. נסה שוב מאוחר יותר.');
    }
  };
  const create = () => { go('מרכז היצירה'); setNotice('כרגע אפשר ליצור מודל מתמונה באמצעות Stable Fast 3D. יצירה מטקסט תתווסף בהמשך.'); };
  const recordCreatedModel = async ({ fileName }) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;
      if (!user) return;
      const projectName = (fileName || 'מודל חדש').replace(/\\.[^.]+$/, '').slice(0, 90) || 'מודל חדש';
      const { data: project, error: projectError } = await supabase.from('user_projects').insert({ user_id: user.id, name: projectName, description: 'נוצר במרכז היצירה מתמונה', status: 'active' }).select('id').single();
      if (projectError) throw projectError;
      const { error: eventError } = await supabase.from('generation_events').insert({ user_id: user.id, project_id: project.id, input_type: 'image', status: 'completed', model_format: 'GLB', credits_used: 0, details: { source: 'creation-center' } });
      if (eventError) throw eventError;
      setNotice('המודל נשמר ברשימת הפרויקטים ונרשם ביומן הפעילות.');
    } catch (error) {
      console.error('Could not save generated model activity', error);
      setNotice('המודל נוצר, אך שמירת הפעילות לחשבון נכשלה. אפשר להמשיך להשתמש במודל.');
    }
  };
  const checkBlenderBridge = async () => {
    setBridgeBusy(true);
    setBridgeStatus('בודק חיבור...');
    try {
      const response = await fetch('http://127.0.0.1:8765/health', { method: 'GET', cache: 'no-store', credentials: 'omit' });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error('Blender לא אישר את החיבור.');
      setBridgeStatus('מחובר');
      setNotice('החיבור ל־Blender הצליח!');
    } catch (error) {
      setBridgeStatus('לא ניתן להתחבר');
      setNotice('לא הצלחנו להגיע ל־Blender. ודא שהגשר פועל ב־Blender ואשר לדפדפן גישה לרשת המקומית אם תתבקש.');
    } finally {
      setBridgeBusy(false);
    }
  };
  const sendObjectToBlender = async (type) => {
    if (!bridgeToken.trim()) {
      setNotice('תחילה הדבק את המפתח המקומי שהעתקת מ־Blender.');
      return;
    }
    setBridgeBusy(true);
    try {
      const response = await fetch('http://127.0.0.1:8765/v1/objects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + bridgeToken.trim() },
        body: JSON.stringify({ type }),
        credentials: 'omit'
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'הפקודה נכשלה');
      setBridgeStatus('מחובר');
      setNotice(type === 'cube' ? 'נשלחה קובייה חדשה ל־Blender!' : 'נשלח כדור חדש ל־Blender!');
    } catch (error) {
      setNotice(error.message === 'Failed to fetch'
        ? 'החיבור נחסם או נותק. בדוק שהגשר פועל ואשר גישה לרשת המקומית בדפדפן.'
        : 'Blender החזיר שגיאה: ' + error.message);
    } finally {
      setBridgeBusy(false);
    }
  };
  return <div className={`app-shell ${desktopMenuOpen ? "" : "desktop-menu-closed"}`}>
    <aside className={`sidebar ${mobileOpen ? 'open' : ''} ${desktopMenuOpen ? '' : 'desktop-hidden'}`}>
      <div className="side-top"><Brand/><button className="icon-btn mobile-close" onClick={closeMenu} aria-label="סגירת תפריט"><X size={18}/></button></div>
      <button className="workspace-switch" onClick={()=>setNotice('ניהול סביבות עבודה יתווסף בהמשך.')}><div className="workspace-avatar"><Box size={17}/></div><div><b>הסטודיו שלי</b><small>תוכנית יוצרים</small></div><ChevronDown size={15}/></button>
      <div className="nav-scroll">
        {nav.map(group => <div className="nav-group" key={group.title}><label>{group.title}</label>{group.items.map(([name, Icon])=><button key={name} onClick={()=>go(name)} className={`nav-item ${page===name?'active':''}`} aria-current={page===name ? 'page' : undefined}><Icon size={17}/><span>{name}</span>{name==='מרכז היצירה'&&<i className="new-dot"/>}</button>)}</div>)}
      </div>
      <div className="side-bottom">
        <div className="upgrade-card"><div className="upgrade-icon"><Crown size={17}/></div><b>פתח אפשרויות חדשות</b><p>כלים מתקדמים ליוצרים שלא עוצרים.</p><button onClick={()=>go('מסלולים')}>גלה את התוכניות <ArrowUpLeft size={14}/></button></div>
        <button className={`nav-item ${page==='מנויים ותשלומים'?'active':''}`} onClick={()=>go('מנויים ותשלומים')}><CreditCard size={17}/>מנויים ותשלומים</button>
        <button className={`nav-item ${page==='הגדרות'?'active':''}`} onClick={()=>go('הגדרות')}><Settings size={17}/>הגדרות</button>
        <div className="profile-row"><div className="profile-avatar">{profileName.trim().charAt(0) || "י"}</div><div><b>{profileName}</b><small>חשבון אישי</small></div><MoreHorizontal size={18}/></div>
      </div>
    </aside>
    {mobileOpen && <div className="scrim" onClick={closeMenu}/>}
    <main className="main-area">
      <header className="topbar">
        <div className="topbar-start"><button className="icon-btn mobile-menu" onClick={toggleMenu} aria-label={mobileOpen || desktopMenuOpen ? "סגירת תפריט" : "פתיחת תפריט"} aria-expanded={window.matchMedia("(max-width: 800px)").matches ? mobileOpen : desktopMenuOpen}>{mobileOpen || desktopMenuOpen ? <X size={16}/> : <Menu size={16}/>}</button><div className="crumb">DIMORA <span>/</span> <b>{page}</b></div></div>
        <div className="topbar-actions"><button className="search-box" onClick={()=>{setSearchOpen(true);setSearchQuery('');}} aria-label="חיפוש בכל DIMORA"><Search size={16}/><span>חיפוש בכל DIMORA</span><kbd>Ctrl + Shift + F</kbd></button>{notificationsEnabled && <div className="notification-wrap"><button className="icon-btn notification" onClick={()=>{setNotificationOpen(open=>!open);setNotifications(items=>items.map(item=>({...item,read:true})));}} aria-label="התראות" aria-expanded={notificationOpen}><Bell size={18}/>{unreadNotifications>0&&<i/>}</button>{notificationOpen&&<div className="notification-panel"><div className="notification-panel-head"><b>התראות</b><span>{notifications.length} הודעות</span></div>{notifications.length===0?<p className="notification-empty">עדיין אין התראות. כשתסתיים יצירת מודל, תופיע כאן הודעה חדשה.</p>:notifications.map(item=><div className="notification-item" key={item.id}><span className="notification-item-icon"><Box size={16}/></span><div><b>{item.title}</b><p>{item.message}</p><small>{item.time}</small></div></div>)}</div>}</div>}<div className="top-avatar">{profileName.trim().charAt(0) || "י"}</div></div>
      </header>
      {page==='הפרויקטים שלי' ? <div className="saved-projects-page">
        <div className="saved-projects-heading">
          <div><div className="eyebrow"><span className="eyebrow-line"/> YOUR WORKSPACE</div><h1>הפרויקטים <span>שלי</span></h1><p>כל המודלים שיצרת נשמרים בחשבון הפרטי שלך.</p></div>
          <button className="primary-btn" onClick={()=>go('מרכז היצירה')}><Plus size={17}/> יצירת מודל חדש</button>
        </div>
        {projectsLoading ? <div className="saved-projects-state">טוען את הפרויקטים השמורים...</div> : projectsError ? <div className="saved-projects-state error">{projectsError}</div> : savedProjects.length === 0 ? <div className="saved-projects-empty"><span><FolderKanban size={25}/></span><h2>עדיין אין לך פרויקטים שמורים</h2><p>אחרי יצירת מודל, קובץ ה־GLB יישמר כאן ותוכל לפתוח או להוריד אותו.</p><button className="primary-btn" onClick={()=>go('מרכז היצירה')}><WandSparkles size={16}/> יצירת המודל הראשון</button></div> : <div className="saved-projects-grid">
          {savedProjects.map(project=><article className="saved-project-card" key={project.id}>
            <div className="saved-project-preview">{project.previewUrl ? <ModelViewer src={project.previewUrl}/> : <div className="saved-project-no-preview"><Box size={30}/><span>{project.asset_url ? 'לא ניתן לטעון תצוגה כרגע' : 'לא נשמר קובץ מודל בפרויקט הזה'}</span></div>}</div>
            <div className="saved-project-details"><div><h2>{project.name}</h2><p>{project.description || 'פרויקט DIMORA AI'}</p><small>{new Date(project.created_at).toLocaleDateString('he-IL')} · {project.status === 'active' ? 'פעיל' : project.status}</small></div>
              {project.downloadUrl ? <a className="saved-project-download" href={project.downloadUrl} target="_blank" rel="noreferrer"><Download size={16}/> הורדת GLB</a> : <span className="saved-project-unavailable">קובץ לא זמין</span>}
            </div>
          </article>)}
        </div>}
      </div> : page==='בית' ? <div className="page-content">
        <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> סביבת היצירה שלך</div><h1>כל רעיון מתחיל <span>בדמיון.</span></h1><p>הופכים מחשבות לעולמות תלת־ממדיים. יוצרים, מעצבים ומנפישים — במקום אחד.</p></div><div className="welcome-actions"><button className="secondary-btn" onClick={()=>setNotice('עדיין אין פעילות להצגה. הפרויקטים שתיצור יופיעו כאן בהמשך.')}><Clock3 size={16}/> הפעילות שלי</button><button className="primary-btn" onClick={()=>go('מרכז היצירה')}><Plus size={17}/> פרויקט חדש</button></div></section>
        <section className="hero-panel">
          <div className="hero-glow glow-one"/><div className="hero-glow glow-two"/>
          <div className="hero-copy"><div className="pill"><Sparkles size={13}/> AI CREATION STUDIO</div><h2>תן לרעיון שלך<br/><span>לקבל צורה.</span></h2><p>כרגע אפשר להתחיל מתמונה ולהפוך אותה למודל תלת־ממדי. יצירה מטקסט ומשילוב של טקסט ותמונה תתווסף בהמשך.</p>
            <div className="prompt-box"><div className="prompt-modes"><button className="mode-active" disabled title="יצירה מתיאור טקסט תתווסף בהמשך"><Type size={14}/> תיאור · בקרוב</button><button onClick={()=>{go('מרכז היצירה');setNotice('בחר תמונה כדי להתחיל ליצור מודל תלת־ממדי.');}}><ImagePlus size={14}/> תמונה</button><button disabled title="העלאת קבצים נוספים תתווסף בהמשך"><Upload size={14}/> קובץ · בקרוב</button></div><textarea disabled placeholder="יצירה מתיאור טקסט תתווסף בהמשך. כדי להתחיל עכשיו, בחר באפשרות תמונה."/><div className="prompt-bottom"><span><Sparkles size={13}/> AI ילווה אותך בתהליך</span><button onClick={create}><WandSparkles size={16}/> התחל ליצור</button></div></div>
          </div>
          <div className="hero-art"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="hero-object"><div className="hero-object-core"/></div><div className="float-tag tag-top"><span className="tag-pulse"/> יצירה חכמה</div><div className="float-tag tag-bottom"><Layers3 size={14}/> מודל תלת־ממדי</div><div className="art-caption">IMAGINE · CREATE · EXPLORE</div></div>
        </section>
        <section className="section-head"><div><h3>מרחב היצירה</h3><p>כל הכלים שלך, מחוברים לחוויית עבודה אחת.</p></div><button className="text-link" onClick={()=>go('מרכז היצירה')}>לכל הכלים <ArrowUpLeft size={15}/></button></section>
        <div className="tool-grid">
          {[
            [Box,'מידול ועריכה','שליטה מדויקת בכל חלק במודל','blue','פתח סביבת מידול'],
            [Clapperboard,'אנימציה','הפח חיים בדמויות ובאובייקטים','purple','פתח סטודיו אנימציה'],
            [Layers3,'סטודיו סצנות','בנה עולמות וסביבות תלת־ממד','cyan','פתח סטודיו סצנות']
          ].map(([Icon,title,desc,color,action])=><button className="tool-card" key={title} onClick={()=>go(title==='מידול ועריכה'?title:title==='אנימציה'?title:'סטודיו סצנות')}><div className={`tool-icon ${color}`}><Icon size={20}/></div><div className="tool-arrow"><ArrowUpLeft size={16}/></div><h4>{title}</h4><p>{desc}</p><span>{action}</span></button>)}
        </div>
        <section className="section-head lower-head"><div><h3>התחלה מהירה</h3><p>בחר נקודת פתיחה לפרויקט הבא שלך.</p></div></section>
        <div className="quick-grid"><button onClick={()=>{go('מרכז היצירה');setNotice('כדי ליצור דמות תלת־ממדית, העלה תמונה ברורה שלה במרכז היצירה.');}}><div className="quick-visual visual-character"><span>✧</span></div><b>דמות תלת־ממדית</b><small>התחלה מתמונה</small></button><button onClick={()=>{go('מרכז היצירה');setNotice('כדי ליצור מודל של מוצר, העלה תמונה ברורה שלו במרכז היצירה.');}}><div className="quick-visual visual-product"><span>◈</span></div><b>עיצוב מוצר</b><small>התחלה מתמונה</small></button><button onClick={()=>{go('מרכז היצירה');setNotice('כדי ליצור מודל של עולם או מבנה, העלה תמונת מקור מתאימה במרכז היצירה.');}}><div className="quick-visual visual-world"><span>✺</span></div><b>עולם פנטזיה</b><small>התחלה מתמונה</small></button></div>
      </div> : page==='מרכז היצירה' ? <CreationCenter onNotice={setNotice} onModelCreated={recordCreatedModel} onViewPlans={()=>go('מסלולים')}/> : page==='מידול ועריכה' ? <div className="studio-page">
        <div className="studio-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> WORKSPACE</div><h1>מידול <span>ועריכה</span></h1><p>סביבת עבודה תלת־ממדית לשליטה בכל פרט.</p></div><div className="mode-select"><span>סביבת עבודה</span><select value={mode} onChange={e=>setMode(e.target.value)}><option>מתחיל</option><option>מקצועי</option><option>קולנועי</option></select></div></div>
        <div className="editor-layout"><div className="viewport-panel"><div className="viewport-toolbar"><div className="view-label"><span className="live-dot"/> תצוגה מקדימה <small>SCENE 01</small></div><div className="view-tools">
                <button title="בחירה" aria-label="בחירה" className={tool==='select'?'tool-active':''} onClick={()=>setTool('select')}><MousePointer2 size={16}/></button>
                <button title="הזזה" aria-label="הזזה" className={tool==='move'?'tool-active':''} onClick={()=>setTool('move')}><Move3D size={16}/></button>
                <button title="סיבוב" aria-label="סיבוב" className={tool==='rotate'?'tool-active':''} onClick={()=>setTool('rotate')}><Rotate3D size={16}/></button>
                <button title="קנה מידה" aria-label="קנה מידה" className={tool==='scale'?'tool-active':''} onClick={()=>setTool('scale')}><Scaling size={16}/></button>
                <i/><button title="תצוגה" onClick={()=>setNotice('מצב התצוגה הנוסף יתווסף בהמשך.')}><Eye size={16}/></button><button title="אפשרויות נוספות" onClick={()=>setNotice('אפשרויות נוספות יתווספו בהמשך.')}><MoreHorizontal size={17}/></button>
              </div></div><div className="viewport-stage"><ThreePreview material={material} tool={tool} objects={sceneObjects} selectedId={selectedObject}/><div className="viewport-hint">{tool==='select' ? 'גרור לסיבוב · גלול לשינוי מרחק' : 'גרור את ידיות הכלי לשינוי המודל'}</div><div className="axis-widget"><span>X</span><span>Y</span><span>Z</span></div></div><div className="viewport-footer"><span><span className="status-dot"/> תצוגה אינטראקטיבית</span><span>Perspective&nbsp; · &nbsp; 60 FPS יעד</span></div></div>
          <aside className="properties-panel"><div className="panel-tabs"><button className={tab==='אובייקטים'?'selected':''} onClick={()=>setTab('אובייקטים')}>אובייקטים</button><button className={tab==='חומרים'?'selected':''} onClick={()=>setTab('חומרים')}>חומרים</button></div>
            {tab==='חומרים'?<><div className="panel-intro"><b>ספריית חומרים</b><span>בחר מראה למודל שלך</span></div><div className="material-list">{materials.map(m=><button key={m.id} onClick={()=>setMaterial(m.id)} className={`material-item ${material===m.id?'chosen':''}`}><span className={`material-swatch ${m.id}`}><i/></span><span className="material-copy"><b>{m.name}</b><small>{m.sub}</small></span>{material===m.id?<Check size={16} className="chosen-check"/>:<span className="material-lock"><LockKeyhole size={13}/></span>}</button>)}</div><div className="material-note"><Sparkles size={15}/><span>החומרים מוצגים בתצוגה מקדימה. עריכה מלאה תתווסף בהמשך.</span></div></>:<><div className="panel-intro"><b>אובייקטים בסצנה</b><span>רכיבי המודל הנוכחי</span></div>{sceneObjects.map(obj=><button key={obj.id} className={`object-row ${selectedObject===obj.id?'object-selected':''}`} onClick={()=>setSelectedObject(obj.id)}><Box size={16}/><span>{obj.name}</span>{selectedObject===obj.id?<Check size={15}/>:<Eye size={15}/>}</button>)}<div className="object-actions"><button onClick={renameObject} disabled={!selectedObject}><PencilLine size={14}/> שינוי שם</button><button onClick={duplicateObject} disabled={!selectedObject}><Copy size={14}/> שכפול</button><button className="delete-action" onClick={deleteObject} disabled={!selectedObject}><Trash2 size={14}/> מחיקה</button></div><div className="add-object-group"><span>הוסף אובייקט</span><div><button onClick={()=>addObject('cube','קובייה')}>+ קובייה</button><button onClick={()=>addObject('sphere','כדור')}>+ כדור</button><button onClick={()=>addObject('cone','חרוט')}>+ חרוט</button></div></div></>}
            <div className="properties-bottom"><section className="bridge-card">
              <div className="bridge-card-top"><div className="bridge-brand"><span className="bridge-brand-icon"><Box size={17}/></span><div><b>Blender Link</b><small>חיבור לתוכנה במחשב</small></div></div><span className={bridgeStatus.startsWith('מחובר') ? 'bridge-state online' : 'bridge-state'}><i/>{bridgeStatus}</span></div>
              <p className="bridge-description">חבר את DIMORA ל־Blender ושלח מודלים בסיסיים ישירות לסצנה שלך.</p>
              <button className="bridge-check" onClick={checkBlenderBridge} disabled={bridgeBusy}><Sparkles size={14}/>{bridgeBusy ? 'בודק חיבור...' : 'בדיקת חיבור'}</button>
              <div className="bridge-divider"><span>אימות מאובטח</span></div>
              <label className="bridge-token-label" htmlFor="bridge-token">המפתח המקומי שלך</label>
              <input id="bridge-token" className="bridge-token-input" type="password" autoComplete="off" value={bridgeToken} onChange={e=>saveBridgeToken(e.target.value)} placeholder="הדבק מפתח שהועתק מ־Blender"/>
              <div className="bridge-actions"><button onClick={()=>sendObjectToBlender('cube')} disabled={bridgeBusy || !bridgeToken.trim()}><Box size={14}/> קובייה</button><button onClick={()=>sendObjectToBlender('sphere')} disabled={bridgeBusy || !bridgeToken.trim()}><span className="bridge-sphere-icon"/> כדור</button></div>
              <small className="bridge-security"><LockKeyhole size={11}/> המפתח נשמר במחשב זה למשך 7 ימים.</small>
            </section><div className="property-title"><SlidersHorizontal size={15}/> מאפייני תצוגה</div><div className="property-line"><span>חומר פעיל</span><b>{activeMaterial.name}</b></div><div className="property-line"><span>מצב עבודה</span><b>{mode}</b></div><button className="outline-wide" onClick={()=>setNotice('שמירת פרויקטים תופעל לאחר חיבור מסד נתונים.')}>שמור פרויקט <Plus size={14}/></button></div>
          </aside></div>
      </div> : page==='ניהול' ? <div className="admin-page">
        <div className="admin-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> ADMIN CONTROL CENTER</div><h1>מערכת <span>ניהול</span></h1><p>מרכז בקרה לניהול DIMORA AI, השירותים והפעילות באתר.</p></div><div className="admin-secure-note"><ShieldCheck size={17}/><span><b>מצב תצוגה ראשוני</b><small>ניהול מאובטח לפי הרשאת מנהל.</small></span></div></div>
        <div className="admin-warning"><ShieldCheck size={17}/><span><b>אזור מנהל מאובטח:</b> העמוד מוצג רק לחשבון שקיבל הרשאת מנהל במסד הנתונים. חלק מכלי הניהול עדיין בשלבי פיתוח.</span></div>
        <div className="admin-stats">
          <article className="admin-stat"><span className="admin-stat-icon users"><UsersRound size={19}/></span><small>משתמשים רשומים</small><b>{registeredUsers === null ? (usersCountError ? 'לא ניתן לטעון' : 'טוען...') : registeredUsers.toLocaleString('he-IL')}</b><em>חשבונות במערכת המשתמשים</em></article>
          <article className="admin-stat"><span className="admin-stat-icon projects"><FolderKanban size={19}/></span><small>פרויקטים</small><b>טרם מחובר</b><em>שמירת פרויקטים תתווסף בהמשך</em></article>
          <article className="admin-stat"><span className="admin-stat-icon engine"><Activity size={19}/></span><small>מנוע יצירת מודלים</small><b>Stable Fast 3D</b><em>תלוי בזמינות השרת ובסינון הרשת</em></article>
          <article className="admin-stat"><span className="admin-stat-icon storage"><Database size={19}/></span><small>אחסון ונתונים</small><b>Supabase מחובר</b><em>מסד הנתונים פעיל</em></article>
        </div>
        <div className="admin-section-title"><div><h2>כלי ניהול</h2><p>קיצורי דרך לאזורי הבקרה המרכזיים.</p></div><span className="admin-preview-chip">גרסה ראשונית</span></div>
        <div className="admin-tools-grid">
          <button className="admin-tool-card" onClick={()=>go('ניהול משתמשים')}><span className="admin-tool-icon"><UsersRound size={20}/></span><b>ניהול משתמשים</b><small>צפייה בחשבונות הרשומים באתר</small><em>פתיחת רשימת משתמשים</em></button>
          <button className="admin-tool-card" onClick={()=>setNotice('ניהול פרויקטים יופעל לאחר חיבור מסד נתונים לשמירת פרויקטים.')}><span className="admin-tool-icon purple"><FolderKanban size={20}/></span><b>ניהול פרויקטים</b><small>צפייה בפרויקטים וטיפול בהם</small><em>בפיתוח</em></button>
          <button className="admin-tool-card" onClick={()=>go('מרכז היצירה')}><span className="admin-tool-icon cyan"><Activity size={20}/></span><b>מנוע המידול</b><small>מעבר למרכז היצירה ובדיקת המנוע</small><em>פתיחת מרכז היצירה</em></button>
          <button className="admin-tool-card" onClick={()=>setNotice('ניהול הודעות מערכת יתווסף עם חיבור שרת הניהול.')}><span className="admin-tool-icon amber"><Megaphone size={20}/></span><b>הודעות מערכת</b><small>הודעות ועדכונים לכל המשתמשים</small><em>בפיתוח</em></button>
          <button className="admin-tool-card" onClick={()=>go('הגדרות')}><span className="admin-tool-icon"><Settings2 size={20}/></span><b>הגדרות האתר</b><small>העדפות הממשק הנוכחיות</small><em>פתיחת הגדרות</em></button>
          <button className="admin-tool-card" onClick={()=>setNotice('יומן פעילות יופעל לאחר חיבור מערכת משתמשים ומסד נתונים.')}><span className="admin-tool-icon purple"><FileText size={20}/></span><b>יומן פעילות</b><small>מעקב אחר פעולות במערכת</small><em>בפיתוח</em></button>
        </div>
        <div className="admin-bottom-card"><div><b>השלב הבא למערכת ניהול מלאה</b><p>חיבור מערכת התחברות, תפקיד מנהל שנבדק בשרת, מסד נתונים ויומן פעולות.</p></div><span><ShieldCheck size={18}/> אבטחה לפני פרסום</span></div>
      </div> : page==='ניהול משתמשים' ? <div className="admin-users-page">
        <div className="admin-users-hero">
          <div><div className="eyebrow"><span className="eyebrow-line"/> DIMORA ADMIN / USERS</div><h1>מרכז <span>המשתמשים</span></h1><p>תמונת מצב מלאה של חשבונות, פרויקטים, יצירות, קרדיטים ומנויים.</p></div>
          <div className="admin-users-hero-actions"><span className="admin-live-pill"><i/> נתונים ממסד הנתונים</span><button className="admin-back-button" onClick={()=>go('ניהול')}>חזרה לניהול</button></div>
        </div>
        <div className="admin-users-stats">
          <article><span className="admin-users-stat-icon"><UsersRound size={19}/></span><small>חשבונות רשומים</small><b>{adminUsers.length}</b><em>כל החשבונות</em></article>
          <article><span className="admin-users-stat-icon violet"><FolderKanban size={19}/></span><small>פרויקטים שנשמרו</small><b>{adminUsers.reduce((n,u)=>n+Number(u.project_count||0),0)}</b><em>בכל החשבונות</em></article>
          <article><span className="admin-users-stat-icon cyan"><WandSparkles size={19}/></span><small>יצירות שבוצעו</small><b>{adminUsers.reduce((n,u)=>n+Number(u.completed_generations||0),0)}</b><em>יצירות שהושלמו</em></article>
          <article><span className="admin-users-stat-icon gold"><Sparkles size={19}/></span><small>קרדיטים שנוצלו</small><b>{adminUsers.reduce((n,u)=>n+Number(u.credits_used||0),0)}</b><em>לפי רישומי המערכת</em></article>
        </div>
        <section className="admin-users-panel">
          <div className="admin-users-panel-head"><div><h2>כל המשתמשים</h2><p>בחר משתמש כדי לפתוח את כרטיס הנתונים המלא שלו.</p></div><label className="admin-users-search"><Search size={16}/><input value={adminUserSearch} onChange={e=>setAdminUserSearch(e.target.value)} placeholder="חיפוש לפי שם או דוא״ל..."/></label><button className="admin-refresh-button" onClick={()=>{setSelectedAdminUserId(null);setAdminRefreshKey(value=>value+1);}}>רענון נתונים</button></div>
          {adminUsersLoading ? <div className="admin-users-empty">טוען את נתוני המשתמשים...</div> : adminUsersError ? <div className="auth-error">{adminUsersError}</div> : adminUsers.filter(u=>(u.display_name+' '+u.email).toLowerCase().includes(adminUserSearch.toLowerCase())).length ? <div className="admin-users-table-wrap"><table className="admin-users-table"><thead><tr><th>משתמש</th><th>תפקיד</th><th>פרויקטים</th><th>יצירות</th><th>קרדיטים נוצלו</th><th>מנוי</th><th>הצטרפות</th><th></th></tr></thead><tbody>{adminUsers.filter(u=>(u.display_name+' '+u.email).toLowerCase().includes(adminUserSearch.toLowerCase())).map(user=><React.Fragment key={user.user_id}><tr className={selectedAdminUserId===user.user_id?'selected':''} onClick={()=>setSelectedAdminUserId(selectedAdminUserId===user.user_id?null:user.user_id)}><td><div className="admin-table-user"><span>{(user.display_name||user.email||'מ').charAt(0).toUpperCase()}</span><div><b>{user.display_name||'ללא שם תצוגה'}</b><small>{user.email}</small></div></div></td><td><span className={user.role==='admin'?'admin-role-pill':'admin-role-pill regular'}>{user.role==='admin'?'מנהל':'משתמש'}</span></td><td>{user.project_count||0}</td><td>{user.completed_generations||0}</td><td>{user.credits_used||0}</td><td><span className={user.subscription_status==='active'?'admin-plan-pill active':'admin-plan-pill'}>{user.plan==='free'?'חינמי':user.plan} · {user.subscription_status==='active'?'פעיל':user.subscription_status==='trialing'?'ניסיון':user.subscription_status==='past_due'?'ממתין לתשלום':'ללא מנוי פעיל'}</span></td><td>{new Date(user.created_at).toLocaleDateString('he-IL')}</td><td><button className="admin-view-user" onClick={e=>{e.stopPropagation();setSelectedAdminUserId(selectedAdminUserId===user.user_id?null:user.user_id);}}>{selectedAdminUserId===user.user_id?'סגירה':'פרטים'}</button></td></tr>
          {selectedAdminUserId===user.user_id&&<tr className="admin-user-detail-row"><td colSpan="8"><div className="admin-user-detail">
            <div className="admin-user-detail-head"><div><span className="admin-detail-avatar">{(user.display_name||user.email||'מ').charAt(0).toUpperCase()}</span><div><h3>{user.display_name||'משתמש ללא שם'}</h3><p>{user.email}</p></div></div><span className="admin-detail-id">ID: {user.user_id}</span></div>
            <div className="admin-detail-metrics"><div><small>קרדיטים שנותרו</small><b>{user.unlimited_credits?'ללא הגבלה':user.credit_balance===null?'לא הוגדר':user.credit_balance}</b></div><div><small>קרדיטים שנוצלו</small><b>{user.credits_used||0}</b></div><div><small>כלל ניסיונות יצירה</small><b>{user.generations_count||0}</b></div><div><small>התחברות אחרונה</small><b>{user.last_sign_in_at?new Date(user.last_sign_in_at).toLocaleString('he-IL'):'טרם התחבר'}</b></div><div><small>תוכנית</small><b>{user.plan||'free'}</b></div><div><small>יצירות החודש</small><b>{user.creations_this_month||0} / {user.creation_limit==null?'ללא הגבלה':user.creation_limit}</b></div><div><small>מצב מנוי</small><b>{user.subscription_status||'לא הוגדר'}</b></div></div>
            <div className="admin-detail-columns"><section><h4>פרויקטים אחרונים</h4>{user.projects?.length?user.projects.map(project=><div className="admin-detail-list-row" key={project.id}><FolderKanban size={15}/><span><b>{project.name}</b><small>{new Date(project.created_at).toLocaleDateString('he-IL')} · {project.status}</small></span></div>):<p className="admin-detail-empty">אין עדיין פרויקטים שמורים לחשבון הזה.</p>}</section><section><h4>פעילות יצירה אחרונה</h4>{user.recent_activity?.length?user.recent_activity.map(event=><div className="admin-detail-list-row" key={event.id}><WandSparkles size={15}/><span><b>{event.input_type==='image'?'יצירה מתמונה':event.input_type==='text'?'יצירה מטקסט':event.input_type}</b><small>{new Date(event.created_at).toLocaleString('he-IL')} · {event.status==='completed'?'הושלם':event.status==='failed'?'נכשל':'בתהליך'} · {event.credits_used} קרדיטים</small></span></div>):<p className="admin-detail-empty">אין עדיין רישומי יצירה. הפעילות תופיע לאחר חיבור תהליך היצירה ליומן.</p>}</section></div>
            <section className="admin-entitlements-panel">
              <div className="admin-entitlements-heading"><div><h4>ניהול הרשאות ומסלול</h4><p>השינויים נשמרים בשרת ומשפיעים על היכולת ליצור מודלים.</p></div><ShieldCheck size={18}/></div>
              <div className="admin-entitlements-fields">
                <label><span>מסלול משתמש</span><select value={user.admin_edit_plan ?? user.plan ?? 'free'} onChange={e=>{
                  const plan=e.target.value;
                  const defaults={free:{credits:100,limit:'5'},pro:{credits:500,limit:'20'},business:{credits:2000,limit:'0'}}[plan];
                  setAdminUsers(items=>items.map(item=>item.user_id===user.user_id?{...item,admin_edit_plan:plan,admin_edit_balance:String(defaults.credits),admin_edit_limit:defaults.limit}:item));
                }}><option value="free">Free</option><option value="pro">Pro</option><option value="business">Pro Business</option></select></label>
                <label className="admin-slider-field"><span>יתרת קרדיטים <b>{Number(user.admin_edit_balance ?? user.credit_balance ?? 0) < 1 ? 'ללא הגבלה' : Number(user.admin_edit_balance ?? user.credit_balance ?? 0).toLocaleString('he-IL')}</b></span><input className="admin-range" type="range" min="0" max="10000" step="1" value={Math.max(0,Math.min(10000,Number(user.admin_edit_balance ?? user.credit_balance ?? 0)))} onChange={e=>setAdminUsers(items=>items.map(item=>item.user_id===user.user_id?{...item,admin_edit_balance:e.target.value,admin_edit_unlimited:Number(e.target.value)<1}:item))}/><input className="admin-number" aria-label="הקלדת יתרת קרדיטים" type="number" min="0" max="1000000" step="1" value={user.admin_edit_balance ?? String(user.credit_balance ?? 0)} onChange={e=>setAdminUsers(items=>items.map(item=>item.user_id===user.user_id?{...item,admin_edit_balance:e.target.value,admin_edit_unlimited:Number(e.target.value)<1}:item))}/><small>בחר 0 או לחץ על „ללא הגבלה” כדי להסיר את התקרה לחלוטין.</small><button type="button" className="admin-unlimited-button" onClick={()=>setAdminUsers(items=>items.map(item=>item.user_id===user.user_id?{...item,admin_edit_balance:'0',admin_edit_unlimited:true}:item))}>ללא הגבלה</button></label>
                <label className="admin-slider-field"><span>מכסת יצירות בחודש <b>{Number(user.admin_edit_limit ?? user.creation_limit ?? 0) < 1 ? 'ללא הגבלה' : Number(user.admin_edit_limit ?? user.creation_limit).toLocaleString('he-IL')}</b></span><input className="admin-range" type="range" min="0" max="1000" step="1" value={Math.max(0,Math.min(1000,Number(user.admin_edit_limit ?? user.creation_limit ?? 0)))} onChange={e=>setAdminUsers(items=>items.map(item=>item.user_id===user.user_id?{...item,admin_edit_limit:e.target.value}:item))}/><input className="admin-number" aria-label="הקלדת מכסת יצירות חודשית" type="number" min="0" max="100000" step="1" value={user.admin_edit_limit ?? String(user.creation_limit ?? 0)} onChange={e=>setAdminUsers(items=>items.map(item=>item.user_id===user.user_id?{...item,admin_edit_limit:e.target.value}:item))}/><small>בחר 0 או לחץ על „ללא הגבלה” כדי להסיר את התקרה לחלוטין.</small><button type="button" className="admin-unlimited-button" onClick={()=>setAdminUsers(items=>items.map(item=>item.user_id===user.user_id?{...item,admin_edit_limit:'0'}:item))}>ללא הגבלה</button></label>
              </div>
              <div className="admin-entitlements-footer"><small>בקרדיטים ובמכסת היצירות, „ללא הגבלה” מסיר את התקרה לחלוטין. בחירת מסלול ממלאת ערכי ברירת מחדל שאפשר לשנות.</small><button disabled={adminSavingUserId===user.user_id} onClick={()=>saveAdminUserEntitlements(user)}>{adminSavingUserId===user.user_id?'שומר...':'שמירת הרשאות'} <Save size={15}/></button></div>
            </section>
            <p className="admin-detail-note">פרטי סיסמה אינם נגישים למנהל. שינוי הרשאות מתבצע רק באמצעות בדיקת מנהל בצד השרת.</p>
          </div></td></tr>}</React.Fragment>)}</tbody></table></div> : <div className="admin-users-empty">לא נמצאו משתמשים שתואמים לחיפוש.</div>}
        </section>
        <div className="admin-users-footnote"><ShieldCheck size={16}/> נתוני חשבונות נשלפים מ־Supabase. פרויקטים, שימוש בקרדיטים ומנויים יתעדכנו ככל שהפעולות באתר יירשמו במערכת.</div>
      </div> : page==='מסלולים' ? <Plans onChoose={choosePlan} /> : page==='מנויים ותשלומים' ? <div className="settings-page">
         <div className="settings-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> ACCOUNT & BILLING</div><h1>מנויים <span>ותשלומים</span></h1><p>כאן אפשר לראות את המסלול, הקרדיטים ופרטי החיוב שלך.</p></div></div>
         {subscriptionInfo.loading ? <div className="settings-card">טוען את פרטי המנוי...</div> : subscriptionInfo.error ? <div className="settings-card"><div className="auth-error">{subscriptionInfo.error}</div></div> : <>
           <div className="settings-grid">
             <section className="settings-card"><div className="settings-card-title"><span className="settings-card-icon"><Crown size={18}/></span><div><h2>המסלול שלי</h2><p>המסלול הפעיל בחשבון DIMORA שלך.</p></div></div>
               <div className="settings-readonly"><span>מסלול נוכחי</span><b>{subscriptionInfo.plan==='free'?'Free · חינמי':subscriptionInfo.plan}</b></div>
               <div className="settings-readonly"><span>מצב המנוי</span><b>{subscriptionInfo.status==='active'?'פעיל':subscriptionInfo.status==='trialing'?'תקופת ניסיון':subscriptionInfo.status==='past_due'?'ממתין לתשלום':subscriptionInfo.status==='canceled'?'בוטל':'לא פעיל'}</b></div>
               {subscriptionInfo.periodEnd && <div className="settings-readonly"><span>תוקף עד</span><b>{new Date(subscriptionInfo.periodEnd).toLocaleDateString('he-IL')}</b></div>}
               <button className="primary-btn" onClick={()=>go('מסלולים')}>צפייה ושדרוג מסלול <ArrowUpLeft size={16}/></button>
             </section>
             <section className="settings-card"><div className="settings-card-title"><span className="settings-card-icon"><Wallet size={18}/></span><div><h2>יתרת קרדיטים</h2><p>הקרדיטים הזמינים לשימוש בחשבון.</p></div></div>
               <div className="billing-credit-total">{subscriptionInfo.unlimitedCredits ? "∞" : (subscriptionInfo.credits??0)}<small>{subscriptionInfo.unlimitedCredits ? "קרדיטים ללא הגבלה" : "קרדיטים זמינים"}</small></div>
               <div className="settings-readonly"><span>קרדיטים שנוצלו לאורך זמן</span><b>{subscriptionInfo.used??0}</b></div>
             </section>
             <section className="settings-card settings-card-wide"><div className="settings-card-title"><span className="settings-card-icon"><ReceiptText size={18}/></span><div><h2>תשלומים וקבלות</h2><p>היסטוריית חיובים ומסמכי תשלום.</p></div></div>
               <div className="billing-empty"><ReceiptText size={22}/><b>אין עדיין תשלומים להצגה</b><span>מערכת סליקה והפקת קבלות עדיין לא חוברה. לא מתבצע חיוב דרך המסך הזה.</span></div>
             </section>
           </div>
         </>}
       </div> : page==='הגדרות' ? <div className="settings-page">
        <div className="settings-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> PERSONAL SPACE</div><h1>הגדרות <span>המשתמש</span></h1><p>התאם את סביבת העבודה שלך ב־DIMORA AI.</p></div><div className="settings-account-badge"><span className="settings-account-avatar">{profileName.trim().charAt(0) || 'י'}</span><div><b>{profileName}</b><small>חשבון DIMORA AI</small></div></div></div>
        <div className="settings-grid">
          <section className="settings-card"><div className="settings-card-title"><span className="settings-card-icon"><UserRound size={18}/></span><div><h2>פרטי משתמש</h2><p>השם שיוצג באזור האישי שלך.</p></div></div>
            <label className="settings-field"><span>שם לתצוגה</span><input value={profileName} maxLength={28} onChange={e=>{setProfileName(e.target.value);setSettingsSaved(false);}} placeholder="איך להציג אותך?"/></label>
            <div className="settings-readonly"><span>סוג חשבון</span><b>חשבון אישי מקומי</b></div>
            <small className="settings-help">החשבון מחובר למערכת המשתמשים של DIMORA AI.</small>
          </section>
          <section className="settings-card"><div className="settings-card-title"><span className="settings-card-icon"><SlidersHorizontal size={18}/></span><div><h2>העדפות סביבת עבודה</h2><p>בחר את מצב העבודה שיופיע בעורך.</p></div></div>
            <label className="settings-field"><span>מצב עבודה מועדף</span><select value={mode} onChange={e=>{setMode(e.target.value);setSettingsSaved(false);}}><option>מתחיל</option><option>מקצועי</option><option>קולנועי</option></select></label>
            <label className="settings-field"><span>העמוד שיוצג בפתיחת האתר</span><select value={startPage} onChange={e=>{setStartPage(e.target.value);setSettingsSaved(false);}}><option value="בית">עמוד הבית</option><option value="מרכז היצירה">מרכז היצירה</option></select></label>
            <div className="settings-readonly"><span>שפת הממשק</span><b>עברית</b></div>
            <div className="settings-readonly"><span>ערכת נושא</span><b>כהה</b></div>
          </section>
          <section className="settings-card settings-card-wide"><div className="settings-card-title"><span className="settings-card-icon"><BellRing size={18}/></span><div><h2>התראות</h2><p>שליטה בהודעות שמופיעות בתוך האתר.</p></div></div>
            <label className="settings-toggle"><span><b>התראות בתוך DIMORA</b><small>הצגת הודעות על פעולות ויצירת מודלים.</small></span><input type="checkbox" checked={notificationsEnabled} onChange={e=>{setNotificationsEnabled(e.target.checked);setSettingsSaved(false);}}/><i/></label>
          </section>
        </div>
        <div className="settings-actions"><span className="settings-save-note">{settingsSaved ? 'ההגדרות נשמרו בדפדפן הזה.' : 'השינויים יישמרו לאחר לחיצה על שמירה.'}</span><div className="settings-action-buttons"><button className="settings-reset-btn" onClick={()=>{if(!window.confirm('לאפס את כל הגדרות המשתמש לברירת המחדל?'))return;setProfileName('היוצר שלי');setMode('מתחיל');setStartPage('בית');setNotificationsEnabled(true);try{localStorage.removeItem('dimora-profile-name');localStorage.removeItem('dimora-editor-mode');localStorage.removeItem('dimora-start-page');localStorage.removeItem('dimora-notifications-enabled');setSettingsSaved(true);}catch{setNotice('לא ניתן לאפס את ההגדרות בדפדפן.');}}}><Trash2 size={15}/> איפוס הגדרות</button><button className="primary-btn" onClick={()=>{try{localStorage.setItem('dimora-profile-name',profileName.trim() || 'היוצר שלי');localStorage.setItem('dimora-notifications-enabled',String(notificationsEnabled));localStorage.setItem('dimora-editor-mode',mode);localStorage.setItem('dimora-start-page',startPage);setProfileName(profileName.trim() || 'היוצר שלי');setSettingsSaved(true);}catch{setNotice('לא ניתן לשמור את ההגדרות בדפדפן.');}}}><Save size={16}/> שמירת הגדרות</button></div></div>
      </div> : <div className="placeholder-page"><div className="placeholder-icon"><Sparkles size={27}/></div><div className="eyebrow"><span className="eyebrow-line"/> DIMORA STUDIO</div><h1>{page}</h1><p>המרחב הזה נמצא בתהליך בנייה. הוא יתחבר בהמשך למערכות היצירה של DIMORA AI.</p><button className="primary-btn" onClick={()=>go('בית')}>חזרה לעמוד הבית <ArrowUpLeft size={16}/></button></div>}
      <footer className="footer"><strong className="footer-brand">DIMORA AI</strong><span>© 2026 DIMORA AI. כל הזכויות שמורות.</span><span className="footer-status"><i/> סביבת פיתוח</span></footer>
    </main>
    {searchOpen && <div className="search-overlay" onMouseDown={event=>{if(event.target===event.currentTarget)setSearchOpen(false);}}><div className="search-dialog" role="dialog" aria-modal="true" aria-label="חיפוש באתר"><div className="search-dialog-input"><Search size={18}/><input autoFocus value={searchQuery} onChange={event=>setSearchQuery(event.target.value)} placeholder="חפש עמוד או כלי ב־DIMORA..."/><button onClick={()=>setSearchOpen(false)} aria-label="סגירה"><X size={17}/></button></div><div className="search-results">{searchItems.length ? searchItems.map(({name,Icon})=><button key={name} onClick={()=>{go(name);setSearchOpen(false);setSearchQuery('');}}><Icon size={17}/><span>{name}</span><ArrowUpLeft size={14}/></button>) : <p>לא נמצאו תוצאות. נסה מילה אחרת.</p>}</div><small>Esc לסגירה · Ctrl + Shift + F לפתיחה</small></div></div>}
    {notice && <div className="toast"><div><Sparkles size={17}/></div><span>{notice}</span><button onClick={()=>setNotice('')}><X size={16}/></button></div>}
  </div>;
}
export default App;
