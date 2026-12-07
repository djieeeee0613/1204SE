const API_BASE = "";
const SHIPPING_FEE = 150;

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatPrice(value) {
  return `NT$ ${Number(value).toLocaleString()}`;
}

async function apiGet(path) {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error(`API 錯誤 (${res.status})`);
  return res.json();
}

async function apiSend(method, path, data) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = typeof body.detail === "string" ? body.detail : `API 錯誤 (${res.status})`;
    throw new Error(detail);
  }
  return body;
}

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function getCurrentUser() {
  return readStorage("aero_user", null);
}

function isAdmin() {
  const user = getCurrentUser();
  return Boolean(user && user.role === "admin");
}

function renderUserPanel() {
  const container = document.getElementById("user-panel");
  const user = getCurrentUser();

  if (user) {
    container.innerHTML = `
      <span>登入中：<strong>${escapeHtml(user.display_name)}</strong> (${escapeHtml(user.role)})</span>
      <button type="button" id="btn-logout">登出</button>
    `;
    document.getElementById("btn-logout").addEventListener("click", () => {
      writeStorage("aero_user", null);
      renderUserPanel();
      renderRoute();
    });
    return;
  }

  container.innerHTML = `
    <input type="text" id="login-user" placeholder="帳號" autocomplete="username" />
    <input type="password" id="login-pass" placeholder="密碼" autocomplete="current-password" />
    <button type="button" id="btn-login">登入</button>
    <span id="login-msg" class="login-msg"></span>
  `;
  document.getElementById("btn-login").addEventListener("click", handleLogin);
  document.getElementById("login-pass").addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleLogin();
  });
}

async function handleLogin() {
  const username = document.getElementById("login-user").value.trim();
  const password = document.getElementById("login-pass").value;
  const msg = document.getElementById("login-msg");
  msg.textContent = "";

  try {
    const user = await apiSend("POST", "/api/auth/login", { username, password });
    writeStorage("aero_user", user);
    renderUserPanel();
    renderRoute();
  } catch (err) {
    msg.textContent = err.message;
  }
}
