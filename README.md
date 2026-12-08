# מרוץ ראש 🏎️

משחק מירוץ בדפדפן שנשלט בתנועות ראש דרך מצלמת הרשת (זיהוי פנים MediaPipe, מקומי בדפדפן בלבד), עם גיבוי מקלדת.

## הרצה מקומית
המצלמה דורשת https או localhost, לכן אי אפשר לפתוח את הקובץ בלחיצה כפולה.
```
cd head-race
python -m http.server 8000
```
ואז לפתוח http://localhost:8000

## העלאה ל-GitHub והפעלה כאתר (GitHub Pages)
1. נכנסים ל-github.com ונרשמים או מתחברים.
2. לוחצים על + בפינה העליונה, ואז New repository.
3. שם: head-race, סוג: Public, לוחצים Create repository.
4. בדף שנפתח לוחצים uploading an existing file.
5. גוררים את כל הקבצים מהתיקייה (index.html, style.css, main.js, camera.js, game.js, README.md) ולוחצים Commit changes.
6. Settings, ואז Pages. תחת Branch בוחרים main ו-/(root), ולוחצים Save.
7. אחרי דקה או שתיים האתר זמין בכתובת https://שם-המשתמש.github.io/head-race/

### אותו דבר עם git
```
git init
git add .
git commit -m "מרוץ ראש"
git branch -M main
git remote add origin https://github.com/שם-המשתמש/head-race.git
git push -u origin main
```

## שליטה
- שלב 1 בדיקת מצלמה, שלב 2 כיול (שבו ישר), שלב 3 מוכנים לנסוע. אפשר לדלג ולשחק עם מקלדת.
- הטיית ראש לצדדים מנווטת, הרחקת הראש מהמצלמה בולמת.
- אם הכיוון הפוך, מסמנים "היפוך כיוון". אפשר לשנות רגישות ושיטת היגוי בתפריט.

## הגדרות
בראש game.js: אורך ההקפה (lap), מהירות מקסימלית (max), ו-oncoming:false לביטול הרכבים ממול, ו-slow:false לביטול הרכבים לעקיפה.

## ניקוד
נקודה על כל 5 יחידות נסיעה, 25- על כל ירידה לשוליים, 100- על כל התנגשות, ו-20+ על כל עקיפה נקייה. הרכבים ממול והרכבים לעקיפה מופיעים לסירוגין ולעולם לא יחד, כך שתמיד יש נתיב פנוי לעקיפה.
