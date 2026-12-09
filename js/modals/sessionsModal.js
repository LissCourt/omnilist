import { state, clearAllAlerts } from '../state.js';
import { loadSessionsList } from '../sessions.js';

export function getSessionsModalTemplate() {
    return `
    <!-- MODAL: REGISTRO DE SESIONES ACTIVAS POR IP -->
    <div id="sessions-modal" class="hidden fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
        <div class="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-xl p-6 shadow-2xl animate-fade-in space-y-4 my-auto">
            <div class="flex items-center justify-between border-b border-zinc-800 pb-3.5">
                <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
                        <i data-lucide="globe" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <h3 class="text-base font-bold text-white">Registro de Sesiones Activas por IP</h3>
                        <p class="text-[11px] text-zinc-400">Control de direcciones IP, dispositivos y cierre remoto</p>
                    </div>
                </div>
                <button onclick="window.closeSessionsModal()" class="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800">
                    <i data-lucide="x" class="w-4 h-4"></i>
                </button>
            </div>

            <div class="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800 text-xs">
                <div>
                    <span class="text-zinc-400">Tu IP actual: </span>
                    <strong id="modal-current-ip" class="text-sky-400 font-mono">Detectando...</strong>
                </div>
                <button type="button" onclick="window.refreshSessionIpNow()" class="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-medium flex items-center gap-1">
                    <i data-lucide="refresh-cw" class="w-3 h-3"></i> Refrescar IP
                </button>
            </div>

            <div id="sessions-list" class="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                <p class="text-xs text-zinc-500 py-4 text-center">Cargando sesiones...</p>
            </div>
        </div>
    </div>`;
}

export async function openSessionsModal() {
    if (!state.currentUser) return;
    clearAllAlerts();
    document.getElementById('modal-current-ip').textContent = state.currentClientIp;
    document.getElementById('sessions-modal').classList.remove('hidden');
    await loadSessionsList();
    if (window.lucide) window.lucide.createIcons();
}

export function closeSessionsModal() {
    document.getElementById('sessions-modal').classList.add('hidden');
}
