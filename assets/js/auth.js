import { firebaseConfig } from "./firebase-config.js";

const SESSION_KEY = "walltale_session_v1";
const USERS_KEY = "walltale_demo_users_v1";
const isConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId);
let firebaseAuth = null;
let firebaseFns = null;

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); }
  catch { return null; }
}
function saveSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  window.dispatchEvent(new CustomEvent("walltale:auth-changed", { detail: user }));
}
function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new CustomEvent("walltale:auth-changed", { detail: null }));
}
function readUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); }
  catch { return []; }
}
function writeUsers(users) { localStorage.setItem(USERS_KEY, JSON.stringify(users)); }
async function passwordDigest(email, password, salt) {
  const bytes = new TextEncoder().encode(`${email.toLowerCase()}::${salt}::${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("");
}
function makeSalt() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}
function showMessage(message, type = "info") {
  const target = document.querySelector("[data-auth-message]");
  if (!target) return;
  target.textContent = message;
  target.className = `form-message ${type}`;
  target.hidden = false;
}
function hideMessage() {
  const target = document.querySelector("[data-auth-message]");
  if (target) target.hidden = true;
}
function updateAuthUI(user) {
  const label = document.querySelector("[data-user-label]");
  if (label) label.textContent = user ? `Hello, ${(user.displayName || user.email || "there").split(" ")[0]}` : "Account";
  document.querySelectorAll("[data-signed-out-only]").forEach(el => el.hidden = Boolean(user));
  document.querySelectorAll("[data-signed-in-only]").forEach(el => el.hidden = !user);
  const name = document.querySelector("[data-account-name]");
  const email = document.querySelector("[data-account-email]");
  const provider = document.querySelector("[data-account-provider]");
  if (name) name.textContent = user?.displayName || "Welcome back";
  if (email) email.textContent = user?.email || "";
  if (provider) provider.textContent = user?.provider === "google" ? "Google account" : "Local demo account";
}

async function setupFirebase() {
  if (!isConfigured) return false;
  try {
    const [appSdk, authSdk] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js")
    ]);
    const app = appSdk.initializeApp(firebaseConfig);
    firebaseAuth = authSdk.getAuth(app);
    firebaseFns = authSdk;
    authSdk.onAuthStateChanged(firebaseAuth, user => {
      if (user) {
        saveSession({ uid: user.uid, email: user.email, displayName: user.displayName || user.email, provider: "google" });
      } else {
        const current = readSession();
        if (current?.provider === "google") clearSession();
        else updateAuthUI(current);
      }
    });
    // Complete a Google redirect flow when the account page returns on mobile.
    try { await authSdk.getRedirectResult(firebaseAuth); }
    catch (error) { console.warn("Google redirect sign-in result:", error); }
    return true;
  } catch (error) {
    console.error("Firebase initialization failed:", error);
    showMessage("Firebase could not be initialized. Check the configuration and internet connection.", "error");
    return false;
  }
}

export async function initAuth() {
  const initial = readSession();
  updateAuthUI(initial);
  window.addEventListener("walltale:auth-changed", event => updateAuthUI(event.detail));
  await setupFirebase();

  const loginForm = document.querySelector("[data-login-form]");
  const registerForm = document.querySelector("[data-register-form]");
  if (loginForm) loginForm.addEventListener("submit", async event => {
    event.preventDefault(); hideMessage();
    const email = loginForm.elements.email.value.trim().toLowerCase();
    const password = loginForm.elements.password.value;
    const account = readUsers().find(item => item.email === email);
    if (!account) return showMessage("No local demo account was found for this email. Register first.", "error");
    const digest = await passwordDigest(email, password, account.salt);
    if (digest !== account.passwordHash) return showMessage("The email or password is incorrect.", "error");
    const user = { uid: `demo-${email}`, email, displayName: account.name, provider: "demo" };
    saveSession(user); loginForm.reset();
    showMessage(`Welcome back, ${account.name}. You are signed in on this demo site.`, "success");
  });
  if (registerForm) registerForm.addEventListener("submit", async event => {
    event.preventDefault(); hideMessage();
    const name = registerForm.elements.name.value.trim();
    const email = registerForm.elements.email.value.trim().toLowerCase();
    const password = registerForm.elements.password.value;
    if (name.length < 2) return showMessage("Please enter your name.", "error");
    if (password.length < 8) return showMessage("Choose a password with at least 8 characters.", "error");
    const users = readUsers();
    if (users.some(item => item.email === email)) return showMessage("An account with this email already exists. Please sign in.", "error");
    const salt = makeSalt();
    users.push({ name, email, salt, passwordHash: await passwordDigest(email, password, salt) });
    writeUsers(users);
    saveSession({ uid: `demo-${email}`, email, displayName: name, provider: "demo" });
    registerForm.reset();
    showMessage("Your local demo account has been created. This is not a production account system.", "success");
  });
  document.querySelectorAll("[data-google-login]").forEach(button => button.addEventListener("click", async () => {
    hideMessage();
    if (!isConfigured || !firebaseAuth || !firebaseFns) {
      return showMessage("Google sign-in is ready in the code, but Firebase is not configured yet. Follow the Firebase setup steps in README_TR.md.", "error");
    }
    try {
      const provider = new firebaseFns.GoogleAuthProvider();
      if (window.matchMedia("(max-width: 720px)").matches) {
        await firebaseFns.signInWithRedirect(firebaseAuth, provider);
      } else {
        await firebaseFns.signInWithPopup(firebaseAuth, provider);
      }
    } catch (error) {
      console.error("Google sign-in failed:", error);
      const messages = {
        "auth/unauthorized-domain": "This site domain is not authorized in Firebase Authentication settings.",
        "auth/operation-not-allowed": "Enable Google as a sign-in provider in Firebase Authentication.",
        "auth/popup-blocked": "Your browser blocked the sign-in popup. Allow popups and try again."
      };
      showMessage(messages[error.code] || `Google sign-in failed: ${error.message}`, "error");
    }
  }));
  document.querySelectorAll("[data-logout]").forEach(button => button.addEventListener("click", async () => {
    const current = readSession();
    if (current?.provider === "google" && firebaseAuth && firebaseFns) await firebaseFns.signOut(firebaseAuth);
    clearSession();
    showMessage("You have been signed out.", "success");
  }));
  document.querySelectorAll("[data-auth-tab]").forEach(button => button.addEventListener("click", () => {
    const mode = button.dataset.authTab;
    document.querySelectorAll("[data-auth-tab]").forEach(tab => tab.classList.toggle("active", tab === button));
    document.querySelectorAll("[data-auth-panel]").forEach(panel => panel.hidden = panel.dataset.authPanel !== mode);
    hideMessage();
  }));
  updateAuthUI(readSession());
}
