// ============================================================
// KELLY-CARE — SHARED (Auth, Navigation, Utilities)
// ============================================================

// ---- Auth ----
const AUTH_KEY = 'kc_session';

function auth_getUser() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { return null; }
}

function auth_isAuthenticated() { return !!auth_getUser(); }

function auth_login(email, password) {
  const users = db_getUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user || !user.active) return { ok: false, msg: 'E-mail ou senha inválidos.' };
  if (user.password !== password) return { ok: false, msg: 'E-mail ou senha inválidos.' };
  const session = {
    id: user.id, name: user.name, email: user.email,
    phone: user.phone, isSystem: user.isSystem, isMainSystem: user.isMainSystem,
    blocked: user.blocked, photo_url: user.photo_url
  };
  localStorage.setItem(AUTH_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

function auth_logout() {
  localStorage.removeItem(AUTH_KEY);
  window.location.href = 'login.html';
}

function auth_register(name, email, phone, password) {
  const users = db_getUsers();
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
    return { ok: false, msg: 'Este e-mail já está cadastrado.' };
  }
  const newUser = {
    id: generateId(), name, email: email.toLowerCase(), password, phone,
    isSystem: false, isMainSystem: false, blocked: false, active: true,
    photo_url: null, created_at: new Date().toISOString()
  };
  users.push(newUser);
  db_saveUsers(users);
  const session = {
    id: newUser.id, name: newUser.name, email: newUser.email,
    phone: newUser.phone, isSystem: false, isMainSystem: false,
    blocked: false, photo_url: null
  };
  localStorage.setItem(AUTH_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

function auth_refreshSession() {
  const session = auth_getUser();
  if (!session) return;
  const users = db_getUsers();
  const user = users.find(u => u.id === session.id);
  if (!user) return;
  const updated = {
    id: user.id, name: user.name, email: user.email, phone: user.phone,
    isSystem: user.isSystem, isMainSystem: user.isMainSystem,
    blocked: user.blocked, photo_url: user.photo_url
  };
  localStorage.setItem(AUTH_KEY, JSON.stringify(updated));
  return updated;
}

// ---- Guards ----
function requireAuth(redirectTo) {
  if (!auth_isAuthenticated()) {
    const dest = redirectTo || window.location.href.split('/').pop();
    window.location.href = 'login.html?redirect=' + encodeURIComponent(dest);
    return false;
  }
  return true;
}

function requireSystem() {
  const user = auth_getUser();
  if (!user || (!user.isSystem && !user.isMainSystem)) {
    showToast('Acesso negado. Esta área é exclusiva para funcionários.', 'error');
    setTimeout(() => { window.location.href = 'index.html'; }, 1500);
    return false;
  }
  return true;
}

function requireClient() {
  const user = auth_getUser();
  if (!user || user.isSystem || user.isMainSystem) {
    window.location.href = 'index.html';
    return false;
  }
  return true;
}

// ---- Navigation ----
function buildHeader(activePage) {
  const user = auth_getUser();
  const pages = [
    { label: 'Início', href: 'index.html', always: true },
    { label: 'Agendamento', href: 'agendamento.html', always: true },
    { label: 'Meus Agendamentos', href: 'meus-agendamentos.html', needsAuth: true, clientOnly: true },
    { label: 'Gestão', href: 'gestao.html', needsSystem: true }
  ];

  const navItems = pages.filter(p => {
    if (p.always) return true;
    if (p.needsAuth && !user) return false;
    if (p.clientOnly && user && (user.isSystem || user.isMainSystem)) return false;
    if (p.needsSystem && (!user || (!user.isSystem && !user.isMainSystem))) return false;
    return true;
  });

  const navLinks = navItems.map(p =>
    `<a href="${p.href}" class="nav-link${activePage === p.href ? ' active' : ''}">${p.label}</a>`
  ).join('');

  const authHtml = user
    ? `<div class="header-user">
        <div class="user-avatar-sm">${user.photo_url
          ? `<img src="${user.photo_url}" alt="foto">`
          : `<span>${user.name.charAt(0).toUpperCase()}</span>`}</div>
        <span class="user-name-header">${user.name.split(' ')[0]}</span>
        <div class="user-menu-dropdown">
          ${!user.isSystem && !user.isMainSystem ? `<a href="meu-perfil.html">Meu Perfil</a>` : ''}
          ${(user.isSystem || user.isMainSystem) ? `<a href="gestao.html#perfil">Meu Perfil</a>` : ''}
          <button onclick="auth_logout()" class="btn-logout-menu">Sair</button>
        </div>
       </div>`
    : `<a href="login.html" class="btn btn-primary btn-sm">Entrar</a>`;

  return `
    <header class="header" id="main-header">
      <div class="header-inner container">
        <button class="hamburger" id="hamburger-btn" aria-label="Abrir menu" onclick="toggleDrawer()">
          <span></span><span></span><span></span>
        </button>
        <a href="index.html" class="logo">
          <span class="logo-icon">✂️</span>
          <span class="logo-text">Kelly-Care</span>
        </a>
        <nav class="nav-desktop" aria-label="Menu principal">${navLinks}</nav>
        <div class="header-actions">${authHtml}</div>
      </div>
      <div class="drawer" id="mobile-drawer" aria-label="Menu de navegação">
        <div class="drawer-inner">
          <button class="drawer-close" onclick="toggleDrawer()" aria-label="Fechar menu">✕</button>
          <nav>${navLinks}</nav>
          ${user ? `<div class="drawer-user">
            <span>Olá, ${user.name.split(' ')[0]}</span>
            ${!user.isSystem && !user.isMainSystem ? `<a href="meu-perfil.html" class="nav-link">Meu Perfil</a>` : ''}
            ${(user.isSystem || user.isMainSystem) ? `<a href="gestao.html#perfil" class="nav-link">Meu Perfil</a>` : ''}
            <button onclick="auth_logout()" class="btn btn-outline btn-block mt-1">Sair</button>
          </div>` : `<a href="login.html" class="btn btn-primary btn-block mt-2">Entrar</a>`}
        </div>
      </div>
      <div class="drawer-overlay" id="drawer-overlay" onclick="toggleDrawer()"></div>
    </header>`;
}

function toggleDrawer() {
  const drawer = document.getElementById('mobile-drawer');
  const overlay = document.getElementById('drawer-overlay');
  const btn = document.getElementById('hamburger-btn');
  const isOpen = drawer.classList.toggle('open');
  overlay.classList.toggle('show', isOpen);
  btn.setAttribute('aria-expanded', isOpen);
  if (isOpen) {
    document.addEventListener('keydown', closeDrawerOnEsc);
  } else {
    document.removeEventListener('keydown', closeDrawerOnEsc);
  }
}
function closeDrawerOnEsc(e) { if (e.key === 'Escape') toggleDrawer(); }

function renderHeader(activePage) {
  const placeholder = document.getElementById('header-placeholder');
  if (placeholder) placeholder.outerHTML = buildHeader(activePage);
}

// ---- Toast Notifications ----
function showToast(msg, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'alert');
  toast.innerHTML = `<span>${msg}</span><button onclick="this.parentElement.remove()" aria-label="Fechar">✕</button>`;
  container.appendChild(toast);
  setTimeout(() => { toast.classList.add('fade-out'); setTimeout(() => toast.remove(), 400); }, duration);
}

// ---- Modal ----
function openModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); trapFocus(m); }
}
function closeModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); }
}
function trapFocus(el) {
  const focusable = el.querySelectorAll('button,input,select,textarea,[tabindex]:not([tabindex="-1"])');
  if (!focusable.length) return;
  focusable[0].focus();
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal.open').forEach(m => closeModal(m.id));
  }
});

// ---- Utilities ----
function formatPrice(val) {
  return 'R$ ' + Number(val).toFixed(2).replace('.', ',');
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function formatDuration(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

function statusLabel(status) {
  const map = {
    pending: 'Pendente', scheduled: 'Agendado', concluded: 'Concluído',
    cancelled: 'Cancelado', slot_unavailable: 'Não agendado'
  };
  return map[status] || status;
}

function statusClass(status) {
  const map = {
    pending: 'status-pending', scheduled: 'status-scheduled',
    concluded: 'status-concluded', cancelled: 'status-cancelled',
    slot_unavailable: 'status-unavailable'
  };
  return map[status] || '';
}

function truncate(str, len) {
  if (!str || str.length <= len) return str || '';
  return str.substring(0, len).trimEnd() + '…';
}

function getAttendantName(id) {
  if (!id) return 'A definir';
  const users = db_getUsers();
  const u = users.find(u => u.id === id);
  return u ? u.name : '—';
}

function getServiceName(id) {
  const services = db_getServices();
  const s = services.find(s => s.id === id);
  return s ? s.name : '—';
}

function renderStars(rating, interactive = false, name = 'rating') {
  if (interactive) {
    return [5,4,3,2,1].map(i =>
      `<input type="radio" id="star${i}" name="${name}" value="${i}" class="star-input">
       <label for="star${i}" title="${i} estrela${i>1?'s':''}" aria-label="${i} estrela${i>1?'s':''}">★</label>`
    ).join('');
  }
  return Array.from({length: 5}, (_, i) =>
    `<span class="star ${i < rating ? 'filled' : ''}">★</span>`
  ).join('');
}

function checkPopupAvaliacao() {
  const user = auth_getUser();
  if (!user || user.isSystem || user.isMainSystem) return;
  const shown = sessionStorage.getItem('popup_avaliacao_shown');
  if (shown) return;

  const apts = db_getAppointments().filter(a => a.user_id === user.id && a.status === 'concluded');
  const reviews = db_getReviews();
  const unreviewed = apts.filter(a => !reviews.find(r => r.appointment_id === a.id));
  if (unreviewed.length === 0) return;

  sessionStorage.setItem('popup_avaliacao_shown', '1');
  const services = db_getServices();
  const list = unreviewed.map(a => {
    const s = services.find(sv => sv.id === a.service_id);
    return `<li>${s ? s.name : '—'} — ${formatDate(a.date)}</li>`;
  }).join('');

  const modal = document.createElement('div');
  modal.className = 'modal open';
  modal.id = 'popup-avaliacao';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Pedido de avaliação');
  modal.innerHTML = `
    <div class="modal-box">
      <h2>Obrigado pela sua visita! 💖</h2>
      <p>Que tal avaliar os serviços que você realizou? Sua opinião é muito importante para nós.</p>
      <ul class="popup-list">${list}</ul>
      <div class="modal-actions">
        <a href="meus-agendamentos.html" class="btn btn-primary">Avaliar agora</a>
        <button class="btn btn-outline" onclick="closeModal('popup-avaliacao')">Mais tarde</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  trapFocus(modal);
}

// ---- Booking Draft (sessionStorage) ----
function saveDraft(data) { sessionStorage.setItem('booking_draft', JSON.stringify(data)); }
function loadDraft() { try { return JSON.parse(sessionStorage.getItem('booking_draft')); } catch { return null; } }
function clearDraft() { sessionStorage.removeItem('booking_draft'); }
