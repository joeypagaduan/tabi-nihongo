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
  const FIELDS = { favs: [], stats: {}, tripDate: null };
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

  // Quiz counts only grow, so take the larger count per item, unless a newer
  // "reset all progress" makes one side's stats stale.
  // Saved phrases and trip date: whichever side changed that field most recently wins.
  function merge(a, b) {
    const at = (x, k) => (x.at && x.at[k]) || 0;
    const resetAt = Math.max(a.resetAt || 0, b.resetAt || 0);
    const fresh = (x) => at(x, "stats") >= resetAt ? x.stats || {} : {};
    const sa = fresh(a), sb = fresh(b), stats = {};
    for (const id of new Set([...Object.keys(sa), ...Object.keys(sb)])) {
      const x = sa[id] || { c: 0, w: 0 }, y = sb[id] || { c: 0, w: 0 };
      stats[id] = { c: Math.max(x.c, y.c), w: Math.max(x.w, y.w) };
    }
    const pick = (k) => (at(b, k) > at(a, k) ? b : a);
    return {
      stats,
      favs: pick("favs").favs || [],
      tripDate: pick("tripDate").tripDate ?? null,
      at: { favs: at(pick("favs"), "favs"), tripDate: at(pick("tripDate"), "tripDate"), stats: Math.max(at(a, "stats"), at(b, "stats")) },
      updatedAt: Math.max(a.updatedAt || 0, b.updatedAt || 0),
      resetAt,
    };
  }

  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const ref = () => doc(db, "users", sync.user.uid);

  async function push() {
    if (!sync.user || !navigator.onLine) return;
    const d = readLocal();
    await setDoc(ref(), {
      data: JSON.stringify({ favs: d.favs, stats: d.stats, tripDate: d.tripDate, at: d.at }),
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
