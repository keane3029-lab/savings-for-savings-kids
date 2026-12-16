const authDb = window.supabase.createClient(
  window.SUPABASE_CONFIG.url,
  window.SUPABASE_CONFIG.publishableKey
);

const usernameInput = document.getElementById("auth-username");
const emailInput = document.getElementById("auth-email");
const passwordInput = document.getElementById("auth-password");
const authStatus = document.getElementById("auth-status");
const authSection = document.getElementById("auth-section");
const accountSection = document.getElementById("account-section");
const accountInfo = document.getElementById("account-info");
const signOutBtn = document.getElementById("sign-out");

function readCredentials() {
  return {
    email: emailInput.value.trim(),
    password: passwordInput.value,
    username: usernameInput.value.trim(),
  };
}

document.getElementById("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const { email, password } = readCredentials();
  if (!email || !password) return;

  const { error } = await authDb.auth.signInWithPassword({ email, password });
  authStatus.textContent = error ? error.message : "signed in";
});

document.getElementById("signup-btn").addEventListener("click", async () => {
  const { email, password, username } = readCredentials();
  if (!email || !password) {
    authStatus.textContent = "add a mail and password first";
    return;
  }
  if (username.length < 3) {
    authStatus.textContent = "pick a username, at least 3 characters";
    return;
  }

  const { error } = await authDb.auth.signUp({
    email,
    password,
    options: {
      data: { username },
      emailRedirectTo: window.location.href,
    },
  });

  authStatus.textContent = error
    ? error.message
    : "account made. check your mail to confirm, then log in";
});

signOutBtn.addEventListener("click", async () => {
  await authDb.auth.signOut();
});

authDb.auth.onAuthStateChange((_event, session) => {
  if (session) {
    const username = session.user.user_metadata?.username || "no username";
    accountInfo.textContent = `${username} · ${session.user.email}`;
    authSection.hidden = true;
    accountSection.hidden = false;
  } else {
    authSection.hidden = false;
    accountSection.hidden = true;
    authStatus.textContent = "not signed in";
    passwordInput.value = "";
  }
});
