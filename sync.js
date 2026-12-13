// Optional cloud sync: a profile can sign in with Google, and its progress, settings and cards
// are kept in Firestore at users/{uid}. localStorage stays the source of truth, so the app works fully offline.
//
// When it syncs:
//  - Upload: 1.5 s after any local change (changes in that window go together), and right away
//    when the app is backgrounded. A failed upload retries automatically (5 s, 10 s, 20 s… up to 2 min).
//  - Download: live. While signed in the app listens to the account, so changes made on another
//    device arrive within a second or two. Also on sign-in, on reopening the app and on reconnecting.
//  - Status ("Synced just now", "Offline"…) is shown in Settings → Profile, with a Sync now button.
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
  const { getFirestore, doc, getDoc, setDoc, onSnapshot } = fsMod;

  // One Firebase app per profile, so each profile keeps its own sign-in on a shared device.
  const pid = TN.activeId;
  const app = initializeApp(window.FIREBASE_CONFIG, "tn-" + pid);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const P = TN.profile();

  const sync = {
    user: null,
    state: "idle", // idle | syncing | pending | synced | offline | error
    lastSync: 0,
    lastError: null,
    syncNow: () => syncNow(),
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
  const FIELDS = { favs: [], stats: {}, tripDate: null, sessions: {}, progress: {}, activity: {}, settings: {}, photo: null, flight: null, diet: null, cards: [], checklist: null, plan: [], knownLog: {} };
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
  const GROW = ["stats", "progress", "activity", "sessions", "knownLog"];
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
      knownLog: union("knownLog", (x, y) => Math.max(x, y)),
      sessions: union("sessions", (x, y) => ((y.updatedAt || 0) > (x.updatedAt || 0) ? y : x)),
      at: {},
      updatedAt: Math.max(a.updatedAt || 0, b.updatedAt || 0),
      resetAt,
    };
    for (const k of GROW) out.at[k] = Math.max(at(a, k), at(b, k));
    for (const k of ["favs", "tripDate", "settings", "photo", "flight", "diet", "cards", "checklist", "plan"]) {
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

  // ----- status -----
  const setStatus = (state, extra = {}) => {
    Object.assign(sync, { state }, extra);
    window.dispatchEvent(new CustomEvent("tn:syncstatus", { detail: { pid } }));
  };
  const synced = () => { retryDelay = 0; clearTimeout(retryTimer); setStatus("synced", { lastSync: Date.now(), lastError: null }); };

  let timer = null, retryTimer = null, retryDelay = 0, unsub = null;

  // A failed sync retries on its own, waiting a little longer each time.
  function fail(e) {
    console.warn("Sync failed:", e);
    setStatus(navigator.onLine ? "error" : "offline", { lastError: String(e?.code || e?.message || e) });
    if (!navigator.onLine) return; // the "online" event takes over
    retryDelay = Math.min(retryDelay ? retryDelay * 2 : 5000, 120000);
    clearTimeout(retryTimer);
    retryTimer = setTimeout(syncNow, retryDelay);
  }

  async function push() {
    if (!sync.user) return;
    clearTimeout(timer); timer = null;
    if (!navigator.onLine) { setStatus("offline"); return; }
    setStatus("syncing");
    const d = readLocal();
    await setDoc(ref(), {
      data: JSON.stringify(Object.fromEntries([...Object.keys(FIELDS), "at"].map((k) => [k, d[k]]))),
      updatedAt: d.updatedAt || Date.now(),
      resetAt: d.resetAt || 0,
    });
    synced();
  }

  // Merge a copy from the account into this device. Returns true if the account is missing something.
  function applyRemote(r) {
    const local = readLocal();
    const remote = { ...JSON.parse(r.data || "{}"), updatedAt: r.updatedAt || 0, resetAt: r.resetAt || 0 };
    const merged = merge(local, remote);
    if (!same(merged, local)) { writeLocal(merged); TN.refresh(); }
    return !same(merged, remote);
  }

  async function pullAndMerge() {
    if (!sync.user) return;
    if (!navigator.onLine) { setStatus("offline"); return; }
    setStatus("syncing");
    const snap = await getDoc(ref());
    if (!snap.exists() || applyRemote(snap.data())) await push();
    else synced();
  }
  const syncNow = () => pullAndMerge().catch(fail);

  // Live updates from other devices while the app is open.
  function listen() {
    if (unsub || !sync.user) return;
    unsub = onSnapshot(ref(), (snap) => {
      if (snap.metadata.hasPendingWrites || !snap.exists()) return;
      if (applyRemote(snap.data())) schedulePush();
      else if (!timer) synced();
    }, (e) => { unsub = null; fail(e); });
  }
  function stopListening() { unsub?.(); unsub = null; }

  const schedulePush = () => {
    clearTimeout(timer);
    if (sync.user) setStatus(navigator.onLine ? "pending" : "offline");
    timer = setTimeout(() => push().catch(fail), 1500);
  };
  window.addEventListener("tn:changed", (e) => { if (e.detail.pid === pid) schedulePush(); });
  window.addEventListener("online", () => { listen(); syncNow(); });
  window.addEventListener("offline", () => { if (sync.user) setStatus("offline"); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") { listen(); syncNow(); }
    else if (timer) push().catch(fail); // flush before the app is backgrounded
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
      await syncNow();
      listen();
    } else {
      stopListening();
      clearTimeout(timer); clearTimeout(retryTimer); timer = null;
      sync.user = null;
      setStatus("idle", { lastSync: 0, lastError: null });
      if (P.uid) { delete P.uid; delete P.email; TN.saveProfiles(); }
      TN.syncChanged();
    }
  });
}
