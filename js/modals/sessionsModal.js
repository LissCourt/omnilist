import {
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    deleteDoc,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { auth, db, appId, APP_VERSION, SESSION_ID_STORAGE_KEY } from './config.js';
import { state, escapeHTML, showToast } from './state.js';

const IP_CACHE_STORAGE_KEY = 'omnilist_cached_ip_v005';
const IP_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutos de caché en sessionStorage

export function getUserSessionsCollectionRef(uid) {
    return collection(db, 'artifacts', appId, 'users', uid, 'sessions');
}

function getCachedIpAddress() {
    try {
        const raw = sessionStorage.getItem(IP_CACHE_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed?.ip || !parsed?.cachedAt) return null;
        if ((Date.now() - Number(parsed.cachedAt)) > IP_CACHE_TTL_MS) {
            sessionStorage.removeItem(IP_CACHE_STORAGE_KEY);
            return null;
        }
        return String(parsed.ip).trim();
    } catch (_) {
        return null;
    }
}

function setCachedIpAddress(ip) {
    if (!ip || ip === 'IP no detectada') return;
    try {
        sessionStorage.setItem(IP_CACHE_STORAGE_KEY, JSON.stringify({
            ip: String(ip).trim(),
            cachedAt: Date.now()
        }));
    } catch (_) {}
}

export async function fetchPublicIpAddress(forceRefresh = false) {
    if (!forceRefresh) {
        const cached = getCachedIpAddress();
        if (cached) return cached;
    }

    const endpoints = [
        'https://api.ipify.org?format=json',
        'https://api64.ipify.org?format=json'
    ];
    for (const url of endpoints) {
        try {
            const res = await fetch(url, { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                if (data && data.ip) {
                    const ip = String(data.ip).trim();
                    setCachedIpAddress(ip);
                    return ip;
                }
            }
        } catch (_) {
            // Intentar con endpoint secundario
        }
    }
    return 'IP no detectada';
}

export function getOrCreateSessionId() {
    let sid = localStorage.getItem(SESSION_ID_STORAGE_KEY);
    if (!sid) {
        sid = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
        localStorage.setItem(SESSION_ID_STORAGE_KEY, sid);
    }
    return sid;
}

export function parseClientEnvironment() {
    const ua = navigator.userAgent || 'Desconocido';
    let os = 'Sistema desconocido';
    if (/Windows NT/i.test(ua)) os = 'Windows';
    else if (/Android/i.test(ua)) os = 'Android';
    else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
    else if (/Mac OS X/i.test(ua)) os = 'macOS';
    else if (/Linux/i.test(ua)) os = 'Linux';

    let browser = 'Navegador';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';

    const isMobile = /Mobi|Android|iPhone|iPad/i.test(ua);
    return {
        os,
        browser,
        deviceType: isMobile ? 'Móvil / Tablet' : 'Escritorio',
        userAgent: ua.slice(0, 180)
    };
}

function updateIpLabels() {
    const ipLabel = document.getElementById('current-ip-label');
    if (ipLabel) ipLabel.textContent = `IP: ${state.currentClientIp}`;
    const modalIpLabel = document.getElementById('modal-current-ip');
    if (modalIpLabel) modalIpLabel.textContent = state.currentClientIp;
}

export async function registerOrUpdateIpSession(user, forceRefreshIp = false) {
    if (!user) return;
    state.currentSessionId = getOrCreateSessionId();

    if (forceRefreshIp || state.currentClientIp === 'Detectando...') {
        state.currentClientIp = await fetchPublicIpAddress(forceRefreshIp);
    }

    updateIpLabels();
    const env = parseClientEnvironment();

    try {
        const sessionDocRef = doc(getUserSessionsCollectionRef(user.uid), state.currentSessionId);
        const existingSnap = await getDoc(sessionDocRef);
        const now = Date.now();

        const payload = {
            sessionId: state.currentSessionId,
            uid: user.uid,
            email: user.email || '',
            ip: state.currentClientIp,
            os: env.os,
            browser: env.browser,
            deviceType: env.deviceType,
            userAgent: env.userAgent,
            appVersion: APP_VERSION,
            active: true,
            lastSeenAt: now,
            ...(existingSnap.exists() ? {} : { createdAt: now })
        };

        await setDoc(sessionDocRef, payload, { merge: true });
        watchCurrentSessionRevocation(user.uid, state.currentSessionId);
    } catch (err) {
        console.warn('No se pudo registrar la sesión por IP en Firestore:', err);
    }
}

export function watchCurrentSessionRevocation(uid, sessionId) {
    if (state.unsubscribeSessionWatch) {
        state.unsubscribeSessionWatch();
        state.unsubscribeSessionWatch = null;
    }
    const sessionDocRef = doc(getUserSessionsCollectionRef(uid), sessionId);
    state.unsubscribeSessionWatch = onSnapshot(sessionDocRef, async (snap) => {
        if (snap.exists() && snap.data()?.active === false && state.currentUser) {
            cleanupLocalSessionState();
            await signOut(auth);
            showToast('Esta sesión fue cerrada remotamente.', 'info');
        }
    }, () => {});
}

export function cleanupLocalSessionState() {
    if (state.unsubscribeSnapshot) {
        state.unsubscribeSnapshot();
        state.unsubscribeSnapshot = null;
    }
    if (state.unsubscribeSessionWatch) {
        state.unsubscribeSessionWatch();
        state.unsubscribeSessionWatch = null;
    }
    localStorage.removeItem(SESSION_ID_STORAGE_KEY);
    sessionStorage.removeItem(IP_CACHE_STORAGE_KEY);
    state.currentSessionId = null;
    state.currentClientIp = 'Detectando...';
}

export async function refreshSessionIpNow() {
    if (!state.currentUser) return;
    await registerOrUpdateIpSession(state.currentUser, true);
    await loadSessionsList();
    showToast(`IP actualizada: ${state.currentClientIp}`, 'info');
}

export async function loadSessionsList() {
    if (!state.currentUser) return;
    const listEl = document.getElementById('sessions-list');
    if (!listEl) return;
    listEl.innerHTML = `<p class="text-xs text-zinc-500 py-4 text-center">Consultando sesiones...</p>`;

    try {
        const snap = await getDocs(getUserSessionsCollectionRef(state.currentUser.uid));
        const sessions = snap.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.lastSeenAt || 0) - (a.lastSeenAt || 0));

        if (!sessions.length) {
            listEl.innerHTML = `<p class="text-xs text-zinc-500 py-4 text-center">No hay sesiones registradas aún.</p>`;
            return;
        }

        listEl.innerHTML = sessions.map(s => {
            const isCurrent = s.id === state.currentSessionId;
            const isActive = s.active !== false;
            const dateStr = s.lastSeenAt
                ? new Date(s.lastSeenAt).toLocaleString('es-VE', { dateStyle: 'medium', timeStyle: 'short' })
                : 'Sin fecha';

            return `
            <div class="p-3.5 rounded-2xl bg-zinc-950/80 border ${isCurrent ? 'border-sky-500/40' : 'border-zinc-800'} flex items-center justify-between gap-3">
                <div class="min-w-0 space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="font-mono text-xs font-bold text-sky-300">${escapeHTML(s.ip || 'IP desconocida')}</span>
                        ${isCurrent ? `<span class="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-300 text-[10px] font-semibold">Sesión actual</span>` : ''}
                        <span class="px-2 py-0.5 rounded-md text-[10px] font-medium ${isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}">
                            ${isActive ? 'Activa' : 'Cerrada'}
                        </span>
                    </div>
                    <p class="text-xs text-zinc-300 truncate">
                        ${escapeHTML(s.browser || 'Navegador')} · ${escapeHTML(s.os || 'SO')} (${escapeHTML(s.deviceType || 'Dispositivo')})
                    </p>
                    <p class="text-[10px] text-zinc-500">Última actividad: ${escapeHTML(dateStr)}</p>
                </div>

                <div class="flex items-center gap-1.5 shrink-0">
                    ${!isCurrent && isActive ? `
                    <button type="button" onclick="window.revokeRemoteSession('${s.id}')" title="Cerrar sesión remota" class="px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-[11px] font-semibold transition-colors">
                        Cerrar
                    </button>` : ''}
                    ${!isCurrent ? `
                    <button type="button" onclick="window.deleteSessionRecord('${s.id}')" title="Eliminar registro" class="p-1.5 rounded-xl text-zinc-500 hover:text-red-400 hover:bg-zinc-900 transition-colors">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>` : ''}
                </div>
            </div>`;
        }).join('');
        if (window.lucide) window.lucide.createIcons();
    } catch (err) {
        console.error(err);
        listEl.innerHTML = `<p class="text-xs text-red-400 py-4 text-center">Error al cargar el historial de sesiones.</p>`;
    }
}

export async function revokeRemoteSession(sessionId) {
    if (!state.currentUser || sessionId === state.currentSessionId) return;
    try {
        await setDoc(doc(getUserSessionsCollectionRef(state.currentUser.uid), sessionId), {
            active: false,
            revokedAt: Date.now()
        }, { merge: true });
        await loadSessionsList();
        showToast('Sesión remota marcada como cerrada', 'success');
    } catch (err) {
        showToast('No se pudo cerrar la sesión remota', 'error');
    }
}

export async function deleteSessionRecord(sessionId) {
    if (!state.currentUser || sessionId === state.currentSessionId) return;
    try {
        await deleteDoc(doc(getUserSessionsCollectionRef(state.currentUser.uid), sessionId));
        await loadSessionsList();
        showToast('Registro de sesión eliminado', 'info');
    } catch (err) {
        showToast('No se pudo eliminar el registro', 'error');
    }
}
