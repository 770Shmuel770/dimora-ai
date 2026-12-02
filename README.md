# DIMORA AI — GitHub Pages edition

## פרסום דרך GitHub בלי להתקין Node.js במחשב
1. צור repository חדש ב-GitHub, למשל `dimora-ai`.
2. העלה את כל הקבצים והתיקיות מתוך התיקייה הזו (כולל `.github`).
3. ודא ששם הענף הראשי הוא `main`.
4. ב-GitHub פתח Settings → Pages.
5. תחת Build and deployment בחר `GitHub Actions`.
6. פתח Actions והמתן לסיום התהליך `Deploy DIMORA AI to GitHub Pages`.
7. אחרי הצלחה, כתובת האתר תופיע ב-Settings → Pages וגם בריצת ה-Action.

## פיתוח מקומי (אופציונלי)
נדרש Node.js 20 ומעלה:
```bash
npm install
npm run dev
```

## חשוב
- אין צורך להתקין Node.js כדי ש-GitHub יבנה ויפרסם את האתר בענן.
- GitHub Pages מארח את צד-הלקוח בלבד. יצירת מודלים ב-AI, חשבונות, אחסון פרויקטים ומסד נתונים דורשים שירותי backend/API נוספים.
- אין להעלות מפתחות API או סיסמאות לקוד ציבורי.
