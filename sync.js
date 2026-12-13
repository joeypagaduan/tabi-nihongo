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
  const { getFirestore, doc, getDoc, setDoc, onSnapshot, updateDoc, deleteDoc, arrayUnion, arrayRemove, deleteField } = fsMod;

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
  const FIELDS = { favs: [], stats: {}, tripDate: null, sessions: {}, progress: {}, activity: {}, settings: {}, photo: null, flight: null, diet: null, cards: [], checklist: null, plan: [], knownLog: {}, hotels: [], team: null, sayLog: {}, sayStats: {}, talk: {}, warmup: null };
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
  const GROW = ["stats", "progress", "activity", "sessions", "knownLog", "sayLog", "sayStats", "talk"];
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
      sayLog: union("sayLog", (x, y) => ({ n: Math.max(x.n || 0, y.n || 0), ok: Math.max(x.ok || 0, y.ok || 0), sh: Math.max(x.sh || 0, y.sh || 0) })),
      sayStats: union("sayStats", (x, y) => ({ c: Math.max(x.c || 0, y.c || 0), w: Math.max(x.w || 0, y.w || 0) })),
      talk: union("talk", (x, y) => ({ best: Math.max(x.best || 0, y.best || 0), plays: Math.max(x.plays || 0, y.plays || 0) })),
      sessions: union("sessions", (x, y) => ((y.updatedAt || 0) > (x.updatedAt || 0) ? y : x)),
      at: {},
      updatedAt: Math.max(a.updatedAt || 0, b.updatedAt || 0),
      resetAt,
    };
    for (const k of GROW) out.at[k] = Math.max(at(a, k), at(b, k));
    for (const k of ["favs", "tripDate", "settings", "photo", "flight", "diet", "cards", "checklist", "plan", "hotels", "team", "warmup"]) {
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
    if (!same(merged, local)) { writeLocal(merged); TN.refresh(); watchTeam(); }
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

  // ----- Practice buddies -----
  // A small shared doc at teams/{code}: { members: [uid…], people: { uid: summary }, createdAt }.
  // Each person writes only their own summary (name, streak, today's answers, goal…), never their progress.
  // The code is kept in the profile's synced "team" field, so your other devices follow along.
  const team = { data: null, error: null };
  TN.team = team;
  const teamCode = () => TN.pstore.get("team", null)?.code || null;
  const teamRef = (code) => doc(db, "teams", code);
  let unsubTeam = null, watching = null, lastPublished = "", pubTimer = null;
  const teamChanged = () => window.dispatchEvent(new CustomEvent("tn:team", { detail: { pid } }));

  function watchTeam() {
    const code = sync.user ? teamCode() : null;
    if (code === watching) return;
    unsubTeam?.(); unsubTeam = null; watching = code; team.data = null; lastPublished = "";
    if (!code) { teamChanged(); return; }
    unsubTeam = onSnapshot(teamRef(code), (snap) => {
      const d = snap.exists() ? snap.data() : null;
      if (!d || !(d.members || []).includes(sync.user?.uid)) { // the team was deleted, or you left on another device
        team.data = null; unsubTeam?.(); unsubTeam = null; watching = null;
        if (teamCode() === code) TN.pstore.set("team", null);
        teamChanged(); return;
      }
      team.data = d; team.error = null; teamChanged();
      publishSoon(0);
    }, (e) => { team.error = String(e?.code || e); teamChanged(); });
  }
  function publishSoon(ms = 3000) {
    clearTimeout(pubTimer);
    pubTimer = setTimeout(() => publish().catch((e) => console.warn("Buddy update failed:", e)), ms);
  }
  async function publish() {
    const code = teamCode(), uid = sync.user?.uid;
    if (!code || !uid || !team.data || !navigator.onLine) return;
    const mine = TN.mySummary();
    const key = JSON.stringify({ ...mine, at: 0 });
    const theirs = team.data.people?.[uid];
    if (key === lastPublished && theirs) return;
    if (theirs && JSON.stringify({ ...theirs, at: 0 }) === key) { lastPublished = key; return; }
    await updateDoc(teamRef(code), { ["people." + uid]: mine });
    lastPublished = key;
  }
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I
  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
  const normCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  sync.team = {
    get code() { return teamCode(); },
    async create() {
      const uid = sync.user.uid, code = newCode();
      await setDoc(teamRef(code), { members: [uid], people: { [uid]: TN.mySummary() }, createdAt: Date.now() });
      TN.pstore.set("team", { code }); watchTeam();
      return code;
    },
    async join(raw) {
      const code = normCode(raw);
      if (code.length !== 6) throw new Error("A buddy code has 6 letters and numbers.");
      try {
        await updateDoc(teamRef(code), { members: arrayUnion(sync.user.uid), ["people." + sync.user.uid]: TN.mySummary() });
      } catch (e) {
        // With the security rules, a code that doesn't exist is also refused as permission-denied.
        if (e?.code === "not-found" || e?.code === "permission-denied") throw new Error("Couldn't join that code. Check it and try again. (A team can have up to 6 people.)");
        throw e;
      }
      TN.pstore.set("team", { code }); watchTeam();
      return code;
    },
    async leave() {
      const code = teamCode(), uid = sync.user.uid;
      if (!code) return;
      const others = (team.data?.members || []).filter((m) => m !== uid);
      unsubTeam?.(); unsubTeam = null; watching = null; team.data = null;
      TN.pstore.set("team", null);
      try {
        if (others.length) await updateDoc(teamRef(code), { members: arrayRemove(uid), ["people." + uid]: deleteField() });
        else await deleteDoc(teamRef(code));
      } finally { teamChanged(); }
    },
  };
  window.addEventListener("tn:changed", (e) => { if (e.detail.pid === pid && teamCode()) publishSoon(); });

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
    if (document.visibilityState === "visible") { listen(); syncNow(); if (teamCode()) publishSoon(500); }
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
      watchTeam();
    } else {
      stopListening();
      unsubTeam?.(); unsubTeam = null; watching = null; team.data = null; teamChanged();
      clearTimeout(timer); clearTimeout(retryTimer); timer = null;
      sync.user = null;
      setStatus("idle", { lastSync: 0, lastError: null });
      if (P.uid) { delete P.uid; delete P.email; TN.saveProfiles(); }
      TN.syncChanged();
    }
  });
}
