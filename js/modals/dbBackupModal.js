import { state, isAdminUser, clearAllAlerts, showToast } from '../state.js';
import { loadDbSnapshotsList } from '../adminBackup.js';

export function getDbBackupModalTemplate() {
    return `
    <!-- MODAL: RESPALDO Y RESTAURACIÓN DE BD (SOLO ADMINISTRADORA) -->
    <div id="db-backup-modal" class="hidden fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
        <div class="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-xl p-6 shadow-2xl animate-fade-in space-y-5 my-auto">
            <div class="flex items-center justify-between border-b border-zinc-800 pb-3.5">
                <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center">
                        <i data-lucide="database-backup" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <h3 class="text-base font-bold text-white">Respaldo y Restauración de Base de Datos</h3>
                        <p class="text-[11px] text-zinc-400">Exclusivo del panel de administración · Espacio persistente protegido</p>
                    </div>
                </div>
                <button onclick="window.closeDbBackupModal()" class="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800">
                    <i data-lucide="x" class="w-4 h-4"></i>
                </button>
            </div>

            <!-- Acciones Rápidas de Respaldo -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button type="button" onclick="window.createCloudDbSnapshot()" id="create-snapshot-btn" class="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-all shadow-lg shadow-purple-600/20">
                    <i data-lucide="cloud-upload" class="w-4 h-4"></i>
                    <span>Crear Snapshot en Firebase</span>
                </button>
                <button type="button" onclick="window.exportFullDbJSON()" class="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold border border-zinc-700 transition-all">
                    <i data-lucide="file-json" class="w-4 h-4 text-brand-400"></i>
                    <span>Descargar Respaldo BD (.json)</span>
                </button>
            </div>

            <!-- Restaurar desde Archivo JSON -->
            <div class="p-3.5 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <p class="text-xs font-semibold text-zinc-200">Restaurar desde archivo .json</p>
                    <p class="text-[11px] text-zinc-500">Combina o restaura obras y ajustes desde un respaldo exportado.</p>
                </div>
                <label class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-semibold cursor-pointer shrink-0 transition-colors">
                    <i data-lucide="upload" class="w-3.5 h-3.5"></i>
                    <span>Seleccionar .json</span>
                    <input type="file" accept=".json" onchange="window.restoreDbFromJSONFile(event)" class="hidden">
                </label>
            </div>

            <!-- Lista de Snapshots Guardados en Firestore -->
            <div class="space-y-2">
                <div class="flex items-center justify-between">
                    <h4 class="text-xs font-semibold uppercase tracking-wider text-zinc-400">Snapshots en la nube (Firestore)</h4>
                    <button type="button" onclick="window.loadDbSnapshotsList()" class="text-[11px] text-brand-400 hover:text-brand-300 flex items-center gap-1">
                        <i data-lucide="refresh-cw" class="w-3 h-3"></i> Actualizar
                    </button>
                </div>
                <div id="db-snapshots-list" class="max-h-60 overflow-y-auto space-y-2 pr-1">
                    <p class="text-xs text-zinc-500 py-4 text-center">Cargando respaldos...</p>
                </div>
            </div>
        </div>
    </div>`;
}

export async function openDbBackupModal() {
    if (!state.currentUser || !isAdminUser()) {
        showToast('Acceso restringido al panel de administración.', 'error');
        return;
    }
    clearAllAlerts();
    document.getElementById('db-backup-modal').classList.remove('hidden');
    await loadDbSnapshotsList();
    if (window.lucide) window.lucide.createIcons();
}

export function closeDbBackupModal() {
    document.getElementById('db-backup-modal').classList.add('hidden');
}
