const secretDb = window.supabase.createClient(
  window.SUPABASE_CONFIG.url,
  window.SUPABASE_CONFIG.publishableKey
);

async function checkAccess() {
  const { data } = await secretDb.auth.getSession();
  const signedIn = Boolean(data.session);
  document.getElementById("secret-content").hidden = !signedIn;
  document.getElementById("locked").hidden = signedIn;
}

checkAccess();
