import React from 'react';
import { Check, Crown, Sparkles, ShieldCheck, ArrowUpLeft } from 'lucide-react';

const plans = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    period: 'לתמיד',
    models: '5 יצירות בחודש',
    credits: '100 קרדיטים בחודש',
    commercial: 'שימוש אישי בלבד',
    description: 'להתחיל ליצור ולהכיר את DIMORA AI.',
    features: ['יצירת עד 5 מודלים בחודש', '100 קרדיטים לעריכות', 'הקרדיטים מתאפסים בכל חודש', 'ללא שימוש מסחרי'],
    action: 'המסלול החינמי'
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$1',
    period: 'לחודש',
    models: '20 יצירות בחודש',
    credits: '500 קרדיטים בחודש',
    commercial: 'שימוש מסחרי מותר',
    description: 'ליוצרים שרוצים יותר מקום להתקדם.',
    features: ['יצירת עד 20 מודלים בחודש', '500 קרדיטים לעריכות', 'הקרדיטים מתאפסים בכל חודש', 'שימוש מסחרי מותר'],
    action: 'בחירת Pro'
  },
  {
    id: 'business',
    name: 'Pro Business',
    price: '$3',
    period: 'לחודש',
    models: 'יצירות ללא הגבלה*',
    credits: '2,000 קרדיטים בחודש',
    commercial: 'שימוש מסחרי מותר',
    description: 'לעבודה בהיקף רחב יותר.',
    features: ['יצירת מודלים ללא הגבלה*', '2,000 קרדיטים לעריכות', 'הקרדיטים מתאפסים בכל חודש', 'שימוש מסחרי מותר'],
    action: 'בחירת Pro Business',
    featured: true
  }
];

export default function Plans({ onChoose }) {
  return <div className="plans-page">
    <header className="plans-heading">
      <div><div className="eyebrow"><span className="eyebrow-line"/> DIMORA MEMBERSHIPS</div>
        <h1>בחר את <span>המסלול שלך</span></h1>
        <p>יותר יצירות, יותר קרדיטים ויותר אפשרויות — לפי הצורך שלך.</p>
      </div>
      <div className="plans-heading-mark"><Crown size={21}/><span>תוכניות DIMORA</span></div>
    </header>
    <div className="plans-grid">
      {plans.map(plan => <article className={`plan-card ${plan.featured ? 'plan-featured' : ''}`} key={plan.id}>
        {plan.featured && <div className="plan-popular"><Sparkles size={13}/> בחירה מומלצת</div>}
        <div className="plan-card-top"><span className={`plan-icon plan-icon-${plan.id}`}>{plan.id==='free'?<ShieldCheck size={20}/>:plan.id==='pro'?<Sparkles size={20}/>:<Crown size={20}/>}</span><span className="plan-name">{plan.name}</span></div>
        <div className="plan-price"><strong>{plan.price}</strong><span> / {plan.period}</span></div>
        <p className="plan-description">{plan.description}</p>
        <div className="plan-quota"><b>{plan.models}</b><span>{plan.credits}</span></div>
        <ul className="plan-features">{plan.features.map(feature=><li key={feature}><Check size={15}/>{feature}</li>)}</ul>
        <button className={plan.featured?'plan-action plan-action-primary':'plan-action'} onClick={()=>onChoose(plan)}>{plan.action}<ArrowUpLeft size={15}/></button>
      </article>)}
    </div>
    <p className="plans-footnote">* במסלול Pro Business חלה מדיניות שימוש הוגן ומגבלות קיבולת המערכת. הקרדיטים החודשיים אינם נצברים ומתאפסים בתחילת כל תקופת חיוב. מחירי המנוי מוצגים בדולר. רכישה ותשלום עדיין אינם פעילים באתר.</p>
  </div>;
}
