import { doc, setDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { db, appId, ADMIN_EMAIL } from '../config.js';
import {
    state,
    getAdminIdentity,
    saveAdminIdentityLocal,
    clearAllAlerts,
    showToast
} from '../state.js';

export function getIdentityModalTemplate() {
    return `
    <!-- MODAL: CONFIGURACIÓN DE USUARIO Y LLAVE (SOLO ADMINISTRADORA) -->
    <div id="identity-modal" class="hidden fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-md p-6 shadow-2xl animate-fade-in space-y-4">
            <div class="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div class="flex items-center gap-2">
                    <div class="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
                        <i data-lucide="key-round" class="w-4 h-4"></i>
                    </div>
                    <h3 class="text-base font-bold text-white">Usuario y Llave de Acceso</h3>
                </div>
                <button onclick="window.closeIdentityModal()" class="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800">
                    <i data-lucide="x" class="w-4 h-4"></i>
                </button>
            </div>

            <form id="identity-form" onsubmit="window.saveIdentityConfig(event)" class="space-y-4">
                <div>
                    <label class="block text-xs font-medium text-zinc-400 mb-1">Nombre de usuario (Alias para ingresar)</label>
                    <input type="text" id="config-username" placeholder="Ej. LissCourt"
                        class="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500">
                    <p class="text-[11px] text-zinc-500 mt-1">Podrás escribir este usuario en lugar de tu correo al iniciar sesión.</p>
                </div>

                <div>
                    <label class="block text-xs font-medium text-zinc-400 mb-1">Llave maestra de acceso rápido (Opcional)</label>
                    <input type="text" id="config-access-key" placeholder="Ej. OMNI-LISS-2026"
                        class="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500">
                    <p class="text-[11px] text-zinc-500 mt-1">También puedes ingresar escribiendo esta llave como identificador.</p>
                </div>

                <div>
                    <label class="block text-xs font-medium text-zinc-400 mb-1">Correo vinculado al usuario / llave</label>
                    <input type="email" id="config-linked-email" required placeholder="ing.isbeliscorrea@gmail.com"
                        class="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500">
                </div>

                <div class="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
                    <button type="button" onclick="window.closeIdentityModal()" class="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-300">
                        Cancelar
                    </button>
                    <button type="submit" class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-xs font-semibold text-white">
                        Guardar credenciales
                    </button>
                </div>
            </form>
        </div>
    </div>`;
}

export function openIdentityModal() {
    clearAllAlerts();
    const identity = getAdminIdentity();
    document.getElementById('config-username').value = identity.username || '';
    document.getElementById('config-access-key').value = identity.accessKey || '';
    document.getElementById('config-linked-email').value = identity.linkedEmail || ADMIN_EMAIL;
    document.getElementById('identity-modal').classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
}

export function closeIdentityModal() {
    document.getElementById('identity-modal').classList.add('hidden');
}

export async function saveIdentityConfig(e) {
    e.preventDefault();
    clearAllAlerts();
    const username = document.getElementById('config-username').value.trim();
    const accessKey = document.getElementById('config-access-key').value.trim();
    const linkedEmail = document.getElementById('config-linked-email').value.trim().toLowerCase();

    const updated = {
        username: username || 'LissCourt',
        accessKey,
        linkedEmail: linkedEmail || ADMIN_EMAIL
    };

    saveAdminIdentityLocal(updated);
    document.getElementById('admin-username-display').textContent = updated.username;
    document.getElementById('user-badge-role').textContent = updated.username;

    if (state.currentUser) {
        try {
            const profileRef = doc(db, 'artifacts', appId, 'users', state.currentUser.uid, 'settings', 'identity');
            await setDoc(profileRef, updated, { merge: true });
        } catch (err) {
            console.error(err);
        }
    }

    closeIdentityModal();
    showToast('Usuario y llave de acceso guardados correctamente', 'success');
}
