// This file contains the ENTIRE client-side "auth" logic for this demo app:
// pick up tokens Nimbus hands back after login, store them, ask this app's own
// backend who they belong to, and render accordingly. There is no password
// form, no register form, no token-signing anywhere in this file — that's all
// Nimbus's job.

const state = { nimbusUrl: null };

function getStoredTokens() {
  return {
    accessToken: localStorage.getItem('accessToken'),
    refreshToken: localStorage.getItem('refreshToken')
  };
}

function storeTokens(accessToken, refreshToken) {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
}

function clearTokens() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}

function showState(name) {
  ['loading', 'logged-out', 'logged-in'].forEach((s) => {
    document.getElementById(`state-${s}`).hidden = s !== name;
  });
}

function renderNav(loggedIn) {
  const nav = document.getElementById('nav-actions');
  nav.innerHTML = '';
  if (!loggedIn) return;

  const btn = document.createElement('button');
  btn.textContent = 'Log out';
  btn.className = 'btn btn-ghost';
  btn.addEventListener('click', handleLogout);
  nav.appendChild(btn);
}

function handleLogout() {
  // Logging out of Acme Widgets just forgets this app's local copy of the
  // tokens — it does NOT sign the user out of Nimbus itself or any other app
  // that trusts it. That's deliberate: signing out of one app in an SSO setup
  // shouldn't sign you out of every app.
  clearTokens();
  renderNav(false);
  showState('logged-out');
}

function wireLoggedOutButtons() {
  const here = window.location.origin + '/';

  document.getElementById('btn-login').addEventListener('click', () => {
    window.location.href = `${state.nimbusUrl}/app?redirect=${encodeURIComponent(here)}`;
  });

  document.getElementById('btn-register').addEventListener('click', () => {
    window.location.href = `${state.nimbusUrl}/app?view=register&redirect=${encodeURIComponent(here)}`;
  });
}

async function fetchCurrentUser(accessToken) {
  const res = await fetch('/api/me', {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) throw new Error('Not authenticated');
  const { user } = await res.json();
  return user;
}

async function init() {
  // Learn where Nimbus is from this app's own backend config, rather than
  // hardcoding a URL in the frontend.
  const configRes = await fetch('/api/config');
  const config = await configRes.json();
  state.nimbusUrl = config.nimbusUrl;

  // If we just got redirected back from Nimbus after logging in, tokens will
  // be sitting in the query string — grab them and clean up the URL.
  const params = new URLSearchParams(window.location.search);
  if (params.get('accessToken') && params.get('refreshToken')) {
    storeTokens(params.get('accessToken'), params.get('refreshToken'));
    window.history.replaceState({}, '', window.location.pathname);
  }

  wireLoggedOutButtons();

  const { accessToken } = getStoredTokens();
  if (!accessToken) {
    renderNav(false);
    showState('logged-out');
    return;
  }

  try {
    const user = await fetchCurrentUser(accessToken);
    document.getElementById('user-name').textContent = user.name;
    document.getElementById('user-email').textContent = user.email;
    document.getElementById('user-role').textContent = user.role;
    renderNav(true);
    showState('logged-in');
  } catch {
    // Token missing/expired/invalid — treat as logged out. (A production app
    // would try /api/auth/refresh against Nimbus here before giving up.)
    clearTokens();
    renderNav(false);
    showState('logged-out');
  }
}

init();
