import { ADMIN_EMAIL, IDENTITY_STORAGE_KEY } from './config.js';

export const state = {
    currentUser: null,
    currentClientIp: 'Detectando...',
    currentSessionId: null,
    unsubscribeSnapshot: null,
    unsubscribeSessionWatch: null,
    items: [],
    isRegisterMode: false,
    activeCategory: 'all',
    activeStatus: 'all',
    activeGenre: 'all',
    searchQuery: '',
    sortBy: 'updated'
};

export function isAdminUser(user = state.currentUser) {
    return Boolean(user && user.email && user.email.toLowerCase() === ADMIN_EMAIL);
}

export function getAdminIdentity() {
    const defaults = {
        username: 'LissCourt',
        accessKey: '',
        linkedEmail: ADMIN_EMAIL
    };
    try {
        const saved = JSON.parse(localStorage.getItem(IDENTITY_STORAGE_KEY) || '{}');
        return {
            username: saved.username || defaults.username,
            accessKey: saved.accessKey || defaults.accessKey,
            linkedEmail: saved.linkedEmail || defaults.linkedEmail
        };
    } catch {
        return defaults;
    }
}

export function saveAdminIdentityLocal(data) {
    localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(data));
}

export function escapeHTML(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

let authErrorTimer = null;

export function hideAuthError() {
    const box = document.getElementById('auth-error-box');
    if (box) box.classList.add('hidden');
    if (authErrorTimer) {
        clearTimeout(authErrorTimer);
        authErrorTimer = null;
    }
}

export function clearAllAlerts() {
    hideAuthError();
    const toastContainer = document.getElementById('toast-container');
    if (toastContainer) toastContainer.innerHTML = '';
}

export function showAuthError(msg) {
    clearAllAlerts();
    const box = document.getElementById('auth-error-box');
    const text = document.getElementById('auth-error-text');
    if (!box || !text) return;
    text.textContent = msg;
    box.classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();

    if (authErrorTimer) clearTimeout(authErrorTimer);
    authErrorTimer = setTimeout(() => {
        hideAuthError();
    }, 5500);
}

export function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    container.innerHTML = '';

    const toast = document.createElement('div');
    const colors = {
        success: 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200',
        error: 'bg-red-950/95 border-red-500/50 text-red-200',
        info: 'bg-zinc-900/95 border-zinc-700 text-zinc-200'
    };
    toast.className = `pointer-events-auto px-4 py-3 rounded-xl border backdrop-blur-md shadow-2xl text-xs font-medium flex items-center justify-between gap-3 animate-fade-in ${colors[type] || colors.info}`;
    toast.innerHTML = `
        <span>${escapeHTML(message)}</span>
        <button type="button" onclick="this.parentElement.remove()" class="opacity-70 hover:opacity-100">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
    `;
    container.appendChild(toast);
    if (window.lucide) window.lucide.createIcons();

    setTimeout(() => {
        if (toast.parentElement) {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }
    }, 3200);
}
