# 🎯 Ko Bancha Crorepati? — The Millionaire Quiz

A **Kaun Banega Crorepati**–style quiz game for the web:

- 💰 Money ladder (Rs. 1,000 → Rs. 1 Crore)
- ⏱️ 30-second timer per question
- 🆘 3 lifelines — 50:50, Audience Poll, Phone a Friend
- 🧮 Score calculator (drops to your last safe level on a wrong answer)
- 🏆 Leaderboard that **saves player names** so everyone can see who played
- 🎉 Confetti, sounds and a polished studio look

It runs **locally** with a tiny Node server, or **free online** on GitHub Pages.

---

## 🚀 Option 1 — Run it on your computer (full shared leaderboard)

1. Install [Node.js](https://nodejs.org) if you don't have it.
2. Open a terminal in this folder and run:

```bash
node server.js
```

3. Open **http://localhost:3000** in your browser.

The leaderboard is shared: anyone opening that URL on your network sees the same scores (stored in `scores.json`).

> Change the port with `PORT=5000 node server.js`.

---

## 🌍 Option 2 — Host it free on GitHub Pages

This works with **no server**: each device keeps its own leaderboard in the browser.

1. Create a new repository on GitHub (e.g. `kbc-quiz`).
2. Upload **everything in this folder** to the repository (all files: `index.html`, `style.css`, `script.js`, `config.js`). You can drag-and-drop them in the GitHub web UI.
3. Go to the repo → **Settings → Pages**.
4. Under **Branch**, choose `main` and the **`/(root)`** folder → **Save**.
5. After a minute, your game is live at:

```
https://YOUR-USERNAME.github.io/kbc-quiz/
```

That's it — share that link with your friends!

> ⚠️ On GitHub Pages the leaderboard is saved **per device** (in each person's browser).
> To make **everyone share one leaderboard**, do Option 3 below.

---

## 🔥 Option 3 — Shared online leaderboard (everyone sees everyone)

Add a free **Firebase Realtime Database** so all visitors share one leaderboard:

1. Go to <https://console.firebase.google.com> and **Add project** (name it anything).
2. In the left menu: **Build → Realtime Database → Create Database**.
3. Pick any region, then choose **Start in test mode**.
4. Copy the database URL — it looks like:

```
https://YOUR-PROJECT-default-rtdb.firebaseio.com/
```

5. Open `config.js` in this folder and edit it to:

```js
window.APP_CONFIG = {
  leaderboard: "firebase",
  firebase: {
    databaseURL: "https://YOUR-PROJECT-default-rtdb.firebaseio.com/"
  }
};
```

6. Save, push the change to GitHub, and **everyone** now shares one live leaderboard. 🎉

> Test-mode rules expire after 30 days. To keep it running, open the database
> → **Rules** tab and set:
> ```json
> { "rules": { ".read": true, ".write": true } }
> ```
> then **Publish**. (Fine for a quiz app; read/write are open by design.)

---

## ✏️ Adding / changing questions

Open `script.js` and edit the `QUESTIONS` array at the top. Each question looks like:

```js
{ q: "Question text?", options: ["A", "B", "C", "D"], answer: 1 },
```

`answer` is the **index** of the correct option (`0 = A`, `1 = B`, `2 = C`, `3 = D`).

To add more questions, also add matching amounts to the `LADDER` array.

---

## 📁 Files

| File | Purpose |
|------|---------|
| `index.html` | Page structure |
| `style.css`  | All styling & animations |
| `script.js`  | Game logic & questions |
| `config.js`  | Leaderboard mode (auto / local / firebase) |
| `server.js`  | Optional local server + shared leaderboard |
| `scores.json`| Created automatically to store scores (local server) |
