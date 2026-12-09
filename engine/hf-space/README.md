---
title: DIMORA AI 3D Generator
emoji: 🧊
colorFrom: indigo
colorTo: purple
sdk: gradio
sdk_version: 5.29.0
python_version: 3.10
app_file: app.py
pinned: false
---

# DIMORA AI — מנוע תלת־ממד ניסיוני

Space ניסיוני ליצירת מודל תלת־ממדי מתמונה אחת באמצעות TripoSR.

## לפני הפעלה
1. צור Space חדש ב-Hugging Face עם SDK מסוג Gradio.
2. בחר ZeroGPU בהגדרות Hardware של ה-Space, אם האפשרות זמינה בחשבון.
3. העלה לשורש ה-Space את שלושת הקבצים שבתיקייה זו: `README.md`, `app.py`, `requirements.txt`.
4. המתן להתקנת התלויות ולהורדת המודל.

## מגבלות
- זהו אב־טיפוס. הוא עדיין אינו מחובר לאתר DIMORA AI.
- TripoSR משחזר צורה משוערת מתמונה אחת; הוא אינו יודע בוודאות מה נמצא בצדדים שאינם נראים.
- יצירת מודל דורשת GPU. ZeroGPU הוא שירות משותף עם תור ומכסות שימוש, ואינו מבטיח זמינות רציפה.
- אין להכניס מפתחות סודיים לקוד או למאגר.

קוד TripoSR המקורי מפותח על ידי VAST-AI-Research ופורסם ברישיון MIT. המנוע והמשקולות כפופים לתנאי הרישוי שלהם.
