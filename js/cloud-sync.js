(() => {
  "use strict";
  const SUPABASE_URL = "https://wqdgppplnmxbcjqvmstk.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_KHR8LXHl7MvVDaox09rjWQ_hVggGPC6";
  const STORAGE_KEY = "smartFinance.v2";
  const $ = id => document.getElementById(id);
  const client = window.supabase?.createClient
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
    : null;
  const dialog = $("cloudDialog");
  const status = $("cloudStatus");
  const accountButton = $("cloudAccount");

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

  function mergeById(remote = [], local = []) {
    const merged = new Map();
    [...remote, ...local].forEach(item => {
      if (item && typeof item.id === "string") merged.set(item.id, item);
    });
    return [...merged.values()];
  }

  function mergePayload(remote, local) {
    if (!remote || typeof remote !== "object") return local;
    const remoteData = remote.data || remote;
    if (!Array.isArray(remoteData.transactions) || !Array.isArray(remoteData.budgets) || !Array.isArray(remoteData.recurring)) {
      throw new Error("The cloud backup has an unsupported format. Local data was not changed.");
    }
    const budgets = new Map();
    [...remoteData.budgets, ...local.budgets].forEach(item => {
      if (item && typeof item.category === "string") budgets.set(item.category, item);
    });
    return {
      transactions: mergeById(remoteData.transactions, local.transactions),
      budgets: [...budgets.values()],
      recurring: mergeById(remoteData.recurring, local.recurring),
      theme: local.theme || remoteData.theme || "light"
    };
  }

  function setSignedIn(user) {
    const signedIn = Boolean(user);
    $("cloudEmail").disabled = signedIn;
    $("cloudPassword").hidden = signedIn;
    $("cloudSignIn").hidden = signedIn;
    $("cloudSignUp").hidden = signedIn;
    $("cloudSync").hidden = !signedIn;
    $("cloudSignOut").hidden = !signedIn;
    status.textContent = signedIn
      ? "Signed in as " + user.email + ". Your cloud backup is protected by account-level row security."
      : "Sign in to securely back up and sync your records across devices.";
    if (signedIn) $("cloudEmail").value = user.email || "";
  }

  async function sync() {
    if (!client) throw new Error("Cloud services could not initialize. Refresh and try again.");
    status.textContent = "Syncing securely…";
    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError || !user) throw new Error("Please sign in before syncing.");
    const { data: remoteRow, error: readError } = await client
      .from("finance_backups").select("payload, updated_at").eq("user_id", user.id).maybeSingle();
    if (readError) throw readError;

    const local = localData();
    const merged = mergePayload(remoteRow?.payload, local);
    const payload = { app: "Smart Finance", version: 2, data: merged };
    const { error: writeError } = await client.from("finance_backups").upsert({
      user_id: user.id,
      payload,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });
    if (writeError) throw writeError;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    status.textContent = "Sync complete. " + merged.transactions.length + " transaction(s), " +
      merged.budgets.length + " budget(s), and " + merged.recurring.length + " recurring schedule(s) are backed up.";
    return merged;
  }

  async function withStatus(action) {
    try {
      await action();
    } catch (error) {
      status.textContent = error.message || "Something went wrong. Please try again.";
    }
  }

  if (!client) {
    accountButton.disabled = true;
    accountButton.title = "Cloud client unavailable";
    return;
  }

  accountButton.addEventListener("click", async () => {
    const { data: { user } } = await client.auth.getUser();
    setSignedIn(user);
    dialog.showModal();
  });
  $("cloudClose").addEventListener("click", () => dialog.close());

  $("cloudSignUp").addEventListener("click", () => withStatus(async () => {
    const email = $("cloudEmail").value.trim();
    const password = $("cloudPassword").value;
    if (!email || password.length < 8) throw new Error("Enter a valid email and a password with at least 8 characters.");
    const { data, error } = await client.auth.signUp({ email, password });
    if (error) throw error;
    if (data.session) {
      setSignedIn(data.user);
      await sync();
    } else {
      status.textContent = "Account created. Check your email to confirm your address, then return here to sign in.";
    }
  }));

  $("cloudSignIn").addEventListener("click", () => withStatus(async () => {
    const email = $("cloudEmail").value.trim();
    const password = $("cloudPassword").value;
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setSignedIn(data.user);
    const merged = await sync();
    document.body.classList.toggle("dark", merged.theme === "dark");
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

  client.auth.onAuthStateChange((_event, session) => setSignedIn(session?.user || null));
})();