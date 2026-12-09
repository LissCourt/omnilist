import {
    onAuthStateChanged,
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { auth, db, appId, ADMIN_EMAIL, googleProvider } from './config.js';
import {
    state,
    isAdminUser,
    getAdminIdentity,
    saveAdminIdentityLocal,
    clearAllAlerts,
    showAuthError,
    showToast
} from './state.js';
import { subscribeToUserItems } from './db.js';
import { registerOrUpdateIpSession, getUserSessionsCollectionRef } from './sessions.js';

export function resolveLoginIdentifier(rawInput) {
    const cleaned = rawInput.trim();
    const lower = cleaned.toLowerCase();
    const identity = getAdminIdentity();

    if (identity.username && lower === identity.username.trim().toLowerCase()) {
        return identity.linkedEmail || ADMIN_EMAIL;
    }
    if (identity.accessKey && cleaned === identity.accessKey.trim()) {
        return identity.linkedEmail || ADMIN_EMAIL;
    }
    return cleaned;
}

export async function syncIdentityFromCloud(user) {
    try {
        const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'identity');
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
            const cloudData = snap.data();
            const localData = getAdminIdentity();
            const merged = {
                username: cloudData.username || localData.username,
                accessKey: cloudData.accessKey || localData.accessKey,
                linkedEmail: cloudData.linkedEmail || ADMIN_EMAIL
            };
            saveAdminIdentityLocal(merged);
        }
    } catch (e) {
        console.warn('No se pudo leer perfil de identidad aún:', e);
    }
}

export function translateFirebaseAuthError(err) {
    const code = err?.code || '';
    if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
        return 'Usuario, correo o contraseña incorrectos.';
    }
    if (code.includes('email-already-in-use')) {
        return 'Este correo ya está registrado. Intenta iniciar sesión.';
    }
    if (code.includes('weak-password')) {
        return 'La contraseña debe tener al menos 6 caracteres.';
    }
    if (code.includes('operation-not-allowed')) {
        return 'Habilita Google y Correo/Contraseña en Firebase > Authentication > Sign-in method.';
    }
    if (code.includes('unauthorized-domain')) {
        return 'Agrega tu dominio en Firebase > Authentication > Settings > Dominios autorizados.';
    }
    if (code.includes('popup-closed-by-user')) {
        return 'Cerraste la ventana de Google antes de completar el acceso.';
    }
    return err?.message || 'Error de autenticación.';
}

export function initAuthListener() {
    getRedirectResult(auth).catch((error) => {
        console.error("Error en redirección Google:", error);
        showAuthError(translateFirebaseAuthError(error));
    });

    onAuthStateChanged(auth, async (user) => {
        clearAllAlerts();
        const authScreen = document.getElementById('auth-screen');
        const appContainer = document.getElementById('app-container');

        if (user) {
            state.currentUser = user;
            const adminMode = isAdminUser(user);

            // Registra sesión por IP sin alterar los datos existentes en Firestore
            await registerOrUpdateIpSession(user, true);

            if (adminMode) {
                await syncIdentityFromCloud(user);
            }

            const identity = getAdminIdentity();
            const displayName = adminMode
                ? (identity.username || 'Administradora')
                : (user.displayName || user.email?.split('@')[0] || 'Usuario');

            document.getElementById('user-email-label').textContent = user.email || 'Cuenta activa';
            document.getElementById('user-badge-role').textContent = displayName;
            document.getElementById('admin-username-display').textContent = displayName;

            if (adminMode) {
                document.getElementById('admin-role-badge').classList.remove('hidden');
                document.getElementById('user-role-badge').classList.add('hidden');
                document.getElementById('admin-only-controls').classList.remove('hidden');
            } else {
                document.getElementById('admin-role-badge').classList.add('hidden');
                document.getElementById('user-role-badge').classList.remove('hidden');
                document.getElementById('admin-only-controls').classList.add('hidden');
            }

            if (user.photoURL) {
                document.getElementById('user-avatar').src = user.photoURL;
            } else {
                const initial = displayName.charAt(0).toUpperCase();
                document.getElementById('user-avatar').src = `https://placehold.co/32x32/4f46e5/ffffff?text=${initial}`;
            }

            authScreen.classList.add('hidden');
            appContainer.classList.remove('hidden');
            subscribeToUserItems(user.uid);
        } else {
            state.currentUser = null;
            if (state.unsubscribeSnapshot) {
                state.unsubscribeSnapshot();
                state.unsubscribeSnapshot = null;
            }
            if (state.unsubscribeSessionWatch) {
                state.unsubscribeSessionWatch();
                state.unsubscribeSessionWatch = null;
            }
            state.items = [];
            appContainer.classList.add('hidden');
            authScreen.classList.remove('hidden');
            if (window.lucide) window.lucide.createIcons();
        }
    });
}

export function toggleAuthMode() {
    clearAllAlerts();
    state.isRegisterMode = !state.isRegisterMode;
    document.getElementById('auth-subtitle').textContent = state.isRegisterMode
        ? 'Crea tu cuenta gratuita para guardar tus listas'
        : 'Inicia sesión para sincronizar tu biblioteca en la nube';
    document.getElementById('auth-identifier-label').textContent = state.isRegisterMode
        ? 'Correo electrónico *'
        : 'Correo electrónico, usuario o llave';
    document.getElementById('auth-email').placeholder = state.isRegisterMode
        ? 'tu-correo@gmail.com'
        : 'Ej. usuario@correo.com o LissCourt';
    document.getElementById('auth-submit-btn').textContent = state.isRegisterMode
        ? 'Crear Cuenta'
        : 'Iniciar Sesión';
    document.getElementById('auth-toggle-btn').textContent = state.isRegisterMode
        ? '¿Ya tienes cuenta? Inicia sesión'
        : '¿No tienes cuenta? Regístrate aquí';
}

export async function handleEmailAuth(e) {
    e.preventDefault();
    clearAllAlerts();
    const rawIdentifier = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const btn = document.getElementById('auth-submit-btn');

    const email = state.isRegisterMode ? rawIdentifier.trim() : resolveLoginIdentifier(rawIdentifier);

    if (!email.includes('@')) {
        showAuthError('Usuario o llave no reconocidos. Ingresa un correo válido.');
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Verificando...';

    try {
        if (state.isRegisterMode) {
            await createUserWithEmailAndPassword(auth, email, password);
            showToast('¡Cuenta creada con éxito!', 'success');
        } else {
            await signInWithEmailAndPassword(auth, email, password);
            showToast('¡Bienvenido/a a OmniList!', 'success');
        }
    } catch (error) {
        console.error(error);
        showAuthError(translateFirebaseAuthError(error));
    } finally {
        btn.disabled = false;
        btn.textContent = state.isRegisterMode ? 'Crear Cuenta' : 'Iniciar Sesión';
    }
}

export async function loginWithGoogle() {
    clearAllAlerts();
    try {
        await signInWithPopup(auth, googleProvider);
        showToast('Sesión iniciada con Google', 'success');
    } catch (error) {
        console.error(error);
        if (error.code === 'auth/popup-blocked' || error.code === 'auth/cancelled-popup-request') {
            showToast('Redirigiendo a Google...', 'info');
            await signInWithRedirect(auth, googleProvider);
            return;
        }
        showAuthError(translateFirebaseAuthError(error));
    }
}

export async function handleLogout() {
    clearAllAlerts();
    try {
        if (state.currentUser && state.currentSessionId) {
            await setDoc(doc(getUserSessionsCollectionRef(state.currentUser.uid), state.currentSessionId), {
                active: false,
                loggedOutAt: Date.now()
            }, { merge: true });
        }
        await signOut(auth);
        showToast('Sesión cerrada', 'info');
    } catch (error) {
        showToast('Error al cerrar sesión', 'error');
    }
}
