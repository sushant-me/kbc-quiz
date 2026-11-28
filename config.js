/* ============================================================
   Leaderboard configuration
   ============================================================
   How should player names & scores be stored?

   "auto"     (default) — uses the local Node server if it is
               running, otherwise saves in this browser only.
               This is the right choice for GitHub Pages with
               no backend (each device keeps its own scores).

   "local"    — always save scores in this browser only.

   "firebase" — shared online leaderboard: everyone who visits
               sees everyone else's scores. Paste your Firebase
               Realtime Database URL below (see README for how
               to create one — it's free and takes 2 minutes).
   ============================================================ */
window.APP_CONFIG = {
  leaderboard: "auto",

  firebase: {
    // Example: "https://your-project-default-rtdb.firebaseio.com/"
    databaseURL: ""
  }
};
