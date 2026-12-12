# SmartCare – Smart Hospital Appointment Scheduler
Healthcare Made Simple. Appointments Made Smart.

Built with only HTML5, CSS3 and Vanilla JavaScript. Data is saved in browser LocalStorage.

## Run in VS Code
1. Unzip and open the `smartcare` folder in VS Code (File > Open Folder).
2. Install the "Live Server" extension (by Ritwick Dey).
3. Right-click `index.html` > "Open with Live Server".
   (Or just double-click `index.html` to open it in a browser.)

## Demo logins
- Admin: admin@smartcare.com / admin123
- Patient: register a new account on the Register page.

## Files
- index, departments, doctors, register, login, book, dashboard, queue, contact, admin (.html)
- css/style.css – all styling (responsive)
- js/app.js – shared data, LocalStorage, ID/token generation, smart queue logic, header/footer
- js/pages.js – page-specific features and form validation

## Smart queue
Order: Critical > Serious > Elderly/Pregnant > Follow-up > Normal, then booking time.
Token format: DEPT-001 (e.g. CAR-003). Est. wait = patients ahead × 15 min.
Admin > Queue Control > "Call Next Token" moves the queue forward.
