# DePS Compass – phone app

The Compass staff portal as an app you can install on a phone (iPhone or Android).

* Same login as Compass (email + Compass password). Sign in once per phone.
* Same data: everything is read from and saved to the Compass Google Sheets through the Compass Apps Script.
* This repository only holds the app's screens. No school data or passwords are stored here.

## Install on a phone
* **iPhone:** open the link in Safari → Share → **Add to Home Screen**.
* **Android:** open the link in Chrome → menu ⋮ → **Install app**.

## Files
* `index.html` – the whole app (screens and logic)
* `config.js` – the Compass Apps Script address the app talks to
* `sw.js` – keeps the app files on the phone so it opens fast
* `manifest.webmanifest`, `icons/` – app name, colours and icon
* `server/app_api.gs` – the "API door" added to the Compass Apps Script project
