const USERS_STORAGE_KEY = "contractManagementUsers";
const SESSION_STORAGE_KEY = "contractManagementSession";

function getUsers() {
  const storedUsers = localStorage.getItem(USERS_STORAGE_KEY);

  if (!storedUsers) {
    return [];
  }

  try {
    const parsedUsers = JSON.parse(storedUsers);
    return Array.isArray(parsedUsers) ? parsedUsers : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

function getSession() {
  const storedSession = localStorage.getItem(SESSION_STORAGE_KEY);

  if (!storedSession) {
    return null;
  }

  try {
    const parsedSession = JSON.parse(storedSession);
    return parsedSession?.userId ? parsedSession : null;
  } catch {
    return null;
  }
}

function getCurrentUser() {
  const session = getSession();

  if (!session) {
    return null;
  }

  return getUsers().find((user) => user.id === session.userId) ?? null;
}

function setCurrentUser(user) {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ userId: user.id }));
}

function clearCurrentUser() {
  localStorage.removeItem(SESSION_STORAGE_KEY);
}

function logoutUser(targetUrl = "login.html") {
  clearCurrentUser();
  window.location.replace(targetUrl);
}

function normalizeUsername(username) {
  return String(username).trim().toLowerCase();
}

function createUser({ name, username, password }) {
  const safeName = String(name || "").trim();
  const safeUsername = normalizeUsername(username);
  const safePassword = String(password || "").trim();

  if (!safeName || !safeUsername || !safePassword) {
    throw new Error("Preencha nome, usuário e senha.");
  }

  const users = getUsers();
  if (users.some((user) => user.username === safeUsername)) {
    throw new Error("Esse nome de usuário já existe.");
  }

  const user = {
    id: `user-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    name: safeName,
    displayName: safeName,
    username: safeUsername,
    password: safePassword,
    createdAt: new Date().toISOString()
  };

  users.unshift(user);
  saveUsers(users);
  setCurrentUser(user);
  return user;
}

function authenticateUser(username, password) {
  const safeUsername = normalizeUsername(username);
  const safePassword = String(password || "").trim();
  const user = getUsers().find((item) => item.username === safeUsername && item.password === safePassword);

  if (!user) {
    return null;
  }

  setCurrentUser(user);
  return user;
}

function ensureAuthenticated(redirectTarget = "login.html") {
  const user = getCurrentUser();

  if (!user) {
    window.location.replace(redirectTarget);
    return null;
  }

  return user;
}