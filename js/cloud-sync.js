(() => {
  "use strict";
  const SUPABASE_URL = "https://wqdgppplnmxbcjqvmstk.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_KHR8LXHl7MvVDaox09rjWQ_hVggGPC6";
  const STORAGE_KEY = "smartFinance.v2";
  const META_KEY = "smartFinance.syncMeta.v1";
  const $ = id => document.getElementById(id);
  const client = window.supabase?.createClient
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      })
    : null;
  const dialog = $("cloudDialog");
  const status = $("cloudStatus");
  const accountButton = $("cloudAccount");
  const indicator = $("cloudSyncIndicator");
  let activeUser = null, syncTimer = null, syncing = false, syncAgain = false;

  function localData() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        transactions: Array.isArray(value.transactions) ? value.transactions : [],
        budgets: Array.isArray(value.budgets) ? value.budgets : [],
        recurring: Array.isArray(value.recurring) ? value.recurring : [],
        theme: value.theme === "dark" ? "dark" : "light"
      };
    } catch {
      throw new Error("Your browser data could not be read. Export a JSON backup before continuing.");
    }
  }

  function readMeta() {
    try {
      const meta = JSON.parse(localStorage.getItem(META_KEY) || "{}");
      return {
        transactionIds: Array.isArray(meta.transactionIds) ? meta.transactionIds : [],
        recurringIds: Array.isArray(meta.recurringIds) ? meta.recurringIds : [],
        budgetCategories: Array.isArray(meta.budgetCategories) ? meta.budgetCategories : [],
        deletedTransactionIds: Array.isArray(meta.deletedTransactionIds) ? meta.deletedTransactionIds : [],
        deletedRecurringIds: Array.isArray(meta.deletedRecurringIds) ? meta.deletedRecurringIds : [],
        deletedBudgetCategories: Array.isArray(meta.deletedBudgetCategories) ? meta.deletedBudgetCategories : [],
        lastSyncedAt: typeof meta.lastSyncedAt === "string" ? meta.lastSyncedAt : null
      };
    } catch { return { transactionIds: [], recurringIds: [], budgetCategories: [], deletedTransactionIds: [], deletedRecurringIds: [], deletedBudgetCategories: [] }; }
  }

  const unique = values => [...new Set(values)];
  const ids = values => values.map(item => item?.id).filter(id => typeof id === "string");
  const categories = values => values.map(item => item?.category).filter(value => typeof value === "string");
  function mergeById(remote = [], local = [], deleted = []) {
    const removed = new Set(deleted), merged = new Map();
    [...remote, ...local].forEach(item => {
      if (item && typeof item.id === "string" && !removed.has(item.id)) merged.set(item.id, item);
    });
    return [...merged.values()];
  }

  function mergePayload(remote, local, localMeta) {
    const remoteData = remote?.data || remote || {};
    if (remote && (!Array.isArray(remoteData.transactions) || !Array.isArray(remoteData.budgets) || !Array.isArray(remoteData.recurring))) {
      throw new Error("The cloud backup has an unsupported format. Local data was not changed.");
    }
    const remoteMeta = remote?.syncMeta || {};
    const localTransactionIds = new Set(ids(local.transactions));
    const localRecurringIds = new Set(ids(local.recurring));
    const localBudgetCategories = new Set(categories(local.budgets));
    const deletedTransactions = unique([...(localMeta.deletedTransactionIds || []), ...(remoteMeta.deletedTransactionIds || [])]).filter(id => !localTransactionIds.has(id) || (localMeta.transactionIds || []).includes(id));
    const deletedRecurring = unique([...(localMeta.deletedRecurringIds || []), ...(remoteMeta.deletedRecurringIds || [])]).filter(id => !localRecurringIds.has(id) || (localMeta.recurringIds || []).includes(id));
    const deletedBudgets = unique([...(localMeta.deletedBudgetCategories || []), ...(remoteMeta.deletedBudgetCategories || [])]).filter(category => !localBudgetCategories.has(category) || (localMeta.budgetCategories || []).includes(category));
    const transactions = mergeById(remoteData.transactions || [], local.transactions, deletedTransactions);
    const recurring = mergeById(remoteData.recurring || [], local.recurring, deletedRecurring);
    const removedBudgets = new Set(deletedBudgets), budgets = new Map();
    [...(remoteData.budgets || []), ...local.budgets].forEach(item => {
      if (item && typeof item.category === "string" && !removedBudgets.has(item.category)) budgets.set(item.category, item);
    });
    // A locally present item represents an intentional re-addition.
    const liveTransactionIds = new Set(ids(transactions));
    const liveRecurringIds = new Set(ids(recurring));
    const liveBudgetCategories = new Set(categories([...budgets.values()]));
    return {
      data: {
        transactions, budgets: [...budgets.values()], recurring,
        theme: local.theme || remoteData.theme || "light"
      },
      syncMeta: {
        deletedTransactionIds: deletedTransactions.filter(id => !liveTransactionIds.has(id)),
        deletedRecurringIds: deletedRecurring.filter(id => !liveRecurringIds.has(id)),
        deletedBudgetCategories: deletedBudgets.filter(category => !liveBudgetCategories.has(category))
      }
    };
  }

  function updateIndicator(label, detail) {
    if (indicator) {
      indicator.textContent = label;
      indicator.title = detail || label;
      indicator.dataset.state = label.toLowerCase().replace(/[^a-z]+/g, "-");
    }
  }

  function setSignedIn(user) {
    activeUser = user || null;
    const signedIn = Boolean(activeUser);
    $("cloudEmail").disabled = signedIn;
    $("cloudPassword").hidden = signedIn;
    $("cloudSignIn").hidden = signedIn;
    $("cloudSignUp").hidden = signedIn;
    $("cloudSync").hidden = !signedIn;
    $("cloudSignOut").hidden = !signedIn;
    status.textContent = signedIn
      ? "Signed in as " + activeUser.email + ". Automatic sync is enabled on this device."
      : "Sign in to securely back up and sync your records across devices.";
    if (signedIn) {
      $("cloudEmail").value = activeUser.email || "";
      const lastSyncedAt = readMeta().lastSyncedAt;
      updateIndicator(lastSyncedAt ? "Synced" : "Cloud ready", lastSyncedAt
        ? "Last successful sync: " + new Date(lastSyncedAt).toLocaleString()
        : "Signed in. Changes sync automatically when online.");
    } else updateIndicator("Local only", "Sign in to enable private cloud sync.");
  }

  function saveMeta(meta, data) {
    localStorage.setItem(META_KEY, JSON.stringify({
      transactionIds: ids(data.transactions),
      recurringIds: ids(data.recurring),
      budgetCategories: categories(data.budgets),
      deletedTransactionIds: meta.deletedTransactionIds,
      deletedRecurringIds: meta.deletedRecurringIds,
      deletedBudgetCategories: meta.deletedBudgetCategories,
      lastSyncedAt: meta.lastSyncedAt || null
    }));
  }

  async function sync() {
    if (!client || !activeUser) return;
    if (syncing) { syncAgain = true; return; }
    syncing = true;
    updateIndicator("Syncing", "Synchronizing this device with your private cloud backup.");
    if (status) status.textContent = "Syncing securely…";
    try {
      // getSession() checks persisted browser auth state and refreshes an expired
      // access token when the stored refresh token is still valid. getUser()
      // then verifies the refreshed identity with Supabase Auth.
      let { data: { session }, error: sessionError } = await client.auth.getSession();
      if (sessionError) {
        const refreshed = await client.auth.refreshSession();
        if (refreshed.error) throw new Error("Your cloud session could not be refreshed. Sign in again to resume sync. Your browser records are safe.");
        session = refreshed.data.session;
      }
      if (!session) throw new Error("Your cloud session has ended. Sign in again to resume sync. Your browser records are safe.");
      let { data: { user }, error: userError } = await client.auth.getUser();
      if (userError && session.refresh_token) {
        const refreshed = await client.auth.refreshSession({ refresh_token: session.refresh_token });
        if (!refreshed.error && refreshed.data.session) {
          session = refreshed.data.session;
          const verified = await client.auth.getUser();
          user = verified.data.user;
          userError = verified.error;
        }
      }
      if (userError) {
        if (/invalid|expired|refresh token|session/i.test(userError.message || "")) {
          throw new Error("Your cloud session has ended. Sign in again to resume sync. Your browser records are safe.");
        }
        throw userError;
      }
      if (!user || user.id !== activeUser.id) throw new Error("Your cloud account changed. Sign in again to resume sync. Your browser records are safe.");
      const [{ data: remoteRow, error: readError }] = await Promise.all([
        client.from("finance_backups").select("payload, updated_at").eq("user_id", user.id).maybeSingle()
      ]);
      if (readError) throw readError;

      const local = localData();
      const meta = readMeta();
      const baselineTransactions = new Set(meta.transactionIds);
      const baselineRecurring = new Set(meta.recurringIds);
      const baselineBudgets = new Set(meta.budgetCategories);
      const currentTransactions = new Set(ids(local.transactions));
      const currentRecurring = new Set(ids(local.recurring));
      const currentBudgets = new Set(categories(local.budgets));
      meta.deletedTransactionIds = unique([...meta.deletedTransactionIds, ...[...baselineTransactions].filter(id => !currentTransactions.has(id))]);
      meta.deletedRecurringIds = unique([...meta.deletedRecurringIds, ...[...baselineRecurring].filter(id => !currentRecurring.has(id))]);
      meta.deletedBudgetCategories = unique([...meta.deletedBudgetCategories, ...[...baselineBudgets].filter(category => !currentBudgets.has(category))]);

      const merged = mergePayload(remoteRow?.payload, local, meta);
      const payload = { app: "Smart Finance", version: 2, data: merged.data, syncMeta: merged.syncMeta };
      const { error: writeError } = await client.from("finance_backups").upsert({
        user_id: user.id, payload, updated_at: new Date().toISOString()
      }, { onConflict: "user_id" });
      if (writeError) throw writeError;

      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged.data));
      saveMeta(merged.syncMeta, merged.data);
      window.dispatchEvent(new CustomEvent("smartfinance:cloud-updated", { detail: merged.data }));
      meta.lastSyncedAt = new Date().toISOString();
      saveMeta(merged.syncMeta, merged.data);
      localStorage.setItem(META_KEY, JSON.stringify({
        ...JSON.parse(localStorage.getItem(META_KEY) || "{}"),
        lastSyncedAt: meta.lastSyncedAt
      }));
      updateIndicator("Synced", "Last successful sync: " + new Date(meta.lastSyncedAt).toLocaleString());
      if (status) status.textContent = "Sync complete at " + new Date(meta.lastSyncedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + ". " + merged.data.transactions.length + " transaction(s), " +
        merged.data.budgets.length + " budget(s), and " + merged.data.recurring.length + " recurring schedule(s) are backed up.";
      return merged.data;
    } catch (error) {
      updateIndicator("Sync paused", error.message || "Cloud sync failed. Your local data is safe.");
      if (status) status.textContent = (error.message || "Cloud sync failed.") + " Your browser records remain available; reconnect and retry.";
      throw error;
    } finally {
      syncing = false;
      if (syncAgain) { syncAgain = false; scheduleSync(800); }
    }
  }

  function scheduleSync(delay = 1400) {
    if (!activeUser || !navigator.onLine) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => sync().catch(() => {}), delay);
  }

  async function withStatus(action) {
    try { await action(); }
    catch (error) { if (status) status.textContent = error.message || "Something went wrong. Please try again."; }
  }

  if (!client) {
    accountButton.disabled = true;
    accountButton.title = "Cloud client unavailable";
    updateIndicator("Local only", "Cloud client unavailable.");
    return;
  }

  accountButton.addEventListener("click", async () => {
    let user = null;
    try {
      const { data: { session }, error } = await client.auth.getSession();
      if (error) throw error;
      user = session?.user || null;
      if (user) {
        const verified = await client.auth.getUser();
        if (verified.error) {
          const refreshed = await client.auth.refreshSession();
          if (refreshed.error) user = null;
          else user = refreshed.data.session?.user || null;
        } else user = verified.data.user;
      }
      setSignedIn(user);
      if (!user) {
        status.textContent = "Your cloud session needs attention. Sign in again; your browser records remain available.";
        updateIndicator("Session expired", "Sign in again to reconnect cloud sync. Local records are safe.");
      }
    } catch (error) {
      setSignedIn(null);
      status.textContent = "Could not check your cloud session. Check your connection and try again. Your browser records remain available.";
      updateIndicator("Connection issue", error.message || "Unable to check session.");
    }
    dialog.showModal();
  });
  $("cloudClose").addEventListener("click", () => dialog.close());

  $("cloudSignUp").addEventListener("click", () => withStatus(async () => {
    const email = $("cloudEmail").value.trim(), password = $("cloudPassword").value;
    if (!email || password.length < 8) throw new Error("Enter a valid email and a password with at least 8 characters.");
    const { data, error } = await client.auth.signUp({ email, password });
    if (error) throw error;
    if (data.session) {
      setSignedIn(data.user);
      await sync();
      dialog.close();
      location.reload();
    } else status.textContent = "Account created. Check your email to confirm your address, then return here to sign in.";
  }));

  $("cloudSignIn").addEventListener("click", () => withStatus(async () => {
    const email = $("cloudEmail").value.trim(), password = $("cloudPassword").value;
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setSignedIn(data.user);
    await sync();
    dialog.close();
    location.reload();
  }));

  $("cloudSync").addEventListener("click", () => withStatus(async () => {
    await sync();
    dialog.close();
    location.reload();
  }));

  $("cloudSignOut").addEventListener("click", () => withStatus(async () => {
    const { error } = await client.auth.signOut();
    if (error) throw error;
    setSignedIn(null);
    $("cloudPassword").value = "";
  }));

  window.addEventListener("smartfinance:data-changed", () => scheduleSync());
  window.addEventListener("online", () => scheduleSync(300));
  window.addEventListener("focus", () => scheduleSync(500));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) scheduleSync(500); });
  window.addEventListener("storage", event => {
    if (event.key === STORAGE_KEY || event.key === META_KEY) scheduleSync(700);
  });
  setInterval(() => { if (!document.hidden) scheduleSync(0); }, 60000);

  client.auth.onAuthStateChange((event, session) => {
    setSignedIn(session?.user || null);
    if (session?.user && ["INITIAL_SESSION", "SIGNED_IN", "TOKEN_REFRESHED"].includes(event)) {
      setTimeout(() => scheduleSync(900), 0);
    }
  });
})();