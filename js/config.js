import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

export const APP_VERSION = '0.0.5';
export const ADMIN_EMAIL = 'ing.isbeliscorrea@gmail.com';
export const IDENTITY_STORAGE_KEY = 'omnilist_admin_identity_v1';
export const SESSION_ID_STORAGE_KEY = 'omnilist_current_session_id_v005';

// Espacio persistente fijo: protege lo guardado en Firebase ante actualizaciones en GitHub
export const DB_PERSISTENT_NAMESPACE = 'omnilist-universal-app';
export const appId = DB_PERSISTENT_NAMESPACE;

export const firebaseConfig = {
    apiKey: "AIzaSyAfKNwsILItozGLKqy69ATM6NoF5q71K0s",
    authDomain: "omnilist-lc.firebaseapp.com",
    projectId: "omnilist-lc",
    storageBucket: "omnilist-lc.firebasestorage.app",
    messagingSenderId: "341489077794",
    appId: "1:341489077794:web:b72b8d05df7f42d560447b"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const CATEGORY_META = {
    manga: { label: 'Manga', unit: 'Caps.', authorLabel: 'Mangaka / Autor', isReading: true, color: 'bg-rose-500/15 text-rose-400 border-rose-500/30', icon: 'book-open' },
    manhwa: { label: 'Manhwa', unit: 'Caps.', authorLabel: 'Autor / Artista', isReading: true, color: 'bg-teal-500/15 text-teal-400 border-teal-500/30', icon: 'book-open' },
    manhua: { label: 'Manhua', unit: 'Caps.', authorLabel: 'Autor / Artista', isReading: true, color: 'bg-orange-500/15 text-orange-400 border-orange-500/30', icon: 'scroll' },
    novela_ligera: { label: 'Novela Ligera', unit: 'Caps.', authorLabel: 'Autor / Ilustrador', isReading: true, color: 'bg-purple-500/15 text-purple-400 border-purple-500/30', icon: 'book' },
    libro: { label: 'Libro', unit: 'Págs.', authorLabel: 'Autor / Escritor', isReading: true, color: 'bg-amber-500/15 text-amber-400 border-amber-500/30', icon: 'bookmark' },
    anime: { label: 'Anime', unit: 'Epis.', authorLabel: 'Estudio / Director', isReading: false, color: 'bg-sky-500/15 text-sky-400 border-sky-500/30', icon: 'tv' },
    serie: { label: 'Serie', unit: 'Epis.', authorLabel: 'Creador / Cadena', isReading: false, color: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30', icon: 'clapperboard' },
    pelicula: { label: 'Película', unit: 'Min.', authorLabel: 'Director / Estudio', isReading: false, color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', icon: 'film' }
};

export const STATUS_STYLES = {
    active: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    plan: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    completed: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    paused: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20',
    dropped: 'text-red-400 bg-red-500/10 border-red-500/20'
};

export function getStatusLabel(statusKey, categoryKey = 'manga') {
    if (statusKey === 'active') {
        const isReading = CATEGORY_META[categoryKey]?.isReading ?? true;
        return isReading ? 'Leyendo' : 'Viendo';
    }
    const staticMap = {
        plan: 'Pendiente',
        completed: 'Completado',
        paused: 'En Pausa',
        dropped: 'Abandonado'
    };
    return staticMap[statusKey] || 'Pendiente';
}
