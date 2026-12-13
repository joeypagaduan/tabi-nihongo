// Optional cloud sync: a profile can sign in with Google, and its progress
// (quiz stats, saved phrases, trip date) is kept in Firestore at users/{uid}.
// localStorage stays the source of truth, so the app works fully offline.
// Does nothing unless firebase-config.js sets window.FIREBASE_CONFIG.

const SDK = "https://www.gstatic.com/firebasejs/13.5.0";
const TN = window.TN;

if (window.FIREBASE_CONFIG && TN) init().catch((e) => console.warn("Sync unavailable:", e));

async function init() {
  const [{ initializeApp }, authMod, fsMod] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);
  const { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } = authMod;
  const { getFirestore, doc, getDoc, setDoc } = fsMod;

  // One Firebase app per profile, so each profile keeps its own sign-in on a shared device.
  const pid = TN.activeId;
  const app = initializeApp(window.FIREBASE_CONFIG, "tn-" + pid);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const P = TN.profile();

  const sync = {
    user: null,
    async signIn() {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(auth, provider);
    },
    async signOut() {
      await signOut(auth);
    },
  };
  TN.sync = sync;
  TN.syncChanged();

  // ----- local <-> remote -----
  // A profile's synced state. `at` holds when each field last changed.
  const FIELDS = { favs: [], stats: {}, tripDate: null, sessions: {}, progress: {}, activity: {}, settings: {}, photo: null, flight: null, diet: null, cards: [] };
  const readLocal = () => {
    const d = { at: {}, updatedAt: TN.pstore.get("updatedAt", 0), resetAt: TN.pstore.get("resetAt", 0) };
    for (const k in FIELDS) { d[k] = TN.pstore.get(k, FIELDS[k]); d.at[k] = TN.pstore.get("at:" + k, 0); }
    return d;
  };

  const writeLocal = (d) => {
    // Write directly so it doesn't count as a new local change.
    const put = (k, v) => TN.store.set(`p:${pid}:${k}`, v);
    for (const k in FIELDS) { put(k, d[k]); put("at:" + k, d.at[k]); }
    put("updatedAt", d.updatedAt); put("resetAt", d.resetAt);
  };

  // Merge two copies of a profile:
  //  - stats, progress, activity only grow, so take the larger value per entry
  //    (unless a newer "reset progress" makes a side's copy stale);
  //  - sessions: the most recently updated copy of each session wins;
  //  - saved phrases, trip date, settings and photo: whichever side changed that field last wins.
  const GROW = ["stats", "progress", "activity", "sessions"];
  function merge(a, b) {
    const at = (x, k) => (x.at && x.at[k]) || 0;
    const resetAt = Math.max(a.resetAt || 0, b.resetAt || 0);
    const fresh = (x, k) => (at(x, k) >= resetAt ? x[k] || {} : {});
    const union = (k, pick) => {
      const xa = fresh(a, k), xb = fresh(b, k), out = {};
      for (const id of new Set([...Object.keys(xa), ...Object.keys(xb)])) out[id] = xa[id] && xb[id] ? pick(xa[id], xb[id]) : xa[id] || xb[id];
      return out;
    };
    const out = {
      stats: union("stats", (x, y) => {
        // Counts only grow; the review schedule comes from whichever device updated it last.
        const o = { c: Math.max(x.c, y.c), w: Math.max(x.w, y.w) };
        const s = (y.t || 0) > (x.t || 0) ? y : x;
        if (s.due) Object.assign(o, { b: s.b, due: s.due, t: s.t });
        return o;
      }),
      progress: union("progress", (x, y) => ({
        best: Math.max(x.best || 0, y.best || 0), plays: Math.max(x.plays || 0, y.plays || 0),
        passed: !!(x.passed || y.passed), lastAt: Math.max(x.lastAt || 0, y.lastAt || 0),
      })),
      activity: union("activity", (x, y) => Math.max(x, y)),
      sessions: union("sessions", (x, y) => ((y.updatedAt || 0) > (x.updatedAt || 0) ? y : x)),
      at: {},
      updatedAt: Math.max(a.updatedAt || 0, b.updatedAt || 0),
      resetAt,
    };
    for (const k of GROW) out.at[k] = Math.max(at(a, k), at(b, k));
    for (const k of ["favs", "tripDate", "settings", "photo", "flight", "diet", "cards"]) {
      const src = at(b, k) > at(a, k) ? b : a;
      out[k] = src[k] ?? FIELDS[k];
      out.at[k] = at(src, k);
    }
    return out;
  }

  // Key-order-independent comparison
  const stable = (v) => Array.isArray(v) ? `[${v.map(stable).join(",")}]`
    : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + stable(v[k])).join(",")}}`
    : JSON.stringify(v ?? null);
  const same = (x, y) => stable(x) === stable(y);
  const ref = () => doc(db, "users", sync.user.uid);

  async function push() {
    if (!sync.user || !navigator.onLine) return;
    const d = readLocal();
    await setDoc(ref(), {
      data: JSON.stringify(Object.fromEntries([...Object.keys(FIELDS), "at"].map((k) => [k, d[k]]))),
      updatedAt: d.updatedAt || Date.now(),
      resetAt: d.resetAt || 0,
    });
  }

  async function pullAndMerge() {
    if (!sync.user || !navigator.onLine) return;
    const snap = await getDoc(ref());
    const local = readLocal();
    if (!snap.exists()) { await push(); return; }
    const r = snap.data();
    const remote = { ...JSON.parse(r.data || "{}"), updatedAt: r.updatedAt || 0, resetAt: r.resetAt || 0 };
    const merged = merge(local, remote);
    if (!same(merged, local)) { writeLocal(merged); TN.refresh(); }
    if (!same(merged, remote)) await push();
  }

  let timer = null;
  const schedulePush = () => { clearTimeout(timer); timer = setTimeout(() => push().catch(console.warn), 1500); };
  window.addEventListener("tn:changed", (e) => { if (e.detail.pid === pid) schedulePush(); });
  window.addEventListener("online", () => pullAndMerge().catch(console.warn));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") pullAndMerge().catch(console.warn);
    else if (timer) { clearTimeout(timer); push().catch(console.warn); } // flush before the app is backgrounded
  });

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      const other = TN.profiles.find((x) => x.uid === user.uid && x.id !== pid);
      if (other) {
        await signOut(auth);
        alert(`That Google account is already linked to "${other.name}" on this device. Switch to ${other.name} instead.`);
        return;
      }
      sync.user = user;
      P.uid = user.uid;
      P.email = user.email;
      if (P.name === "Me" && user.displayName) P.name = user.displayName.split(" ")[0];
      TN.saveProfiles();
      TN.syncChanged();
      pullAndMerge().catch(console.warn);
    } else {
      sync.user = null;
      if (P.uid) { delete P.uid; delete P.email; TN.saveProfiles(); }
      TN.syncChanged();
    }
  });
}
