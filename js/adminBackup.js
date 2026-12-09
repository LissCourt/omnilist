import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    setDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import {
    db,
    appId,
    APP_VERSION,
    DB_PERSISTENT_NAMESPACE,
    ADMIN_EMAIL,
    firebaseConfig
} from './config.js';
import {
    state,
    isAdminUser,
    getAdminIdentity,
    saveAdminIdentityLocal,
    escapeHTML,
    showToast
} from './state.js';
import { getUserCollectionRef } from './db.js';
import { getUserSessionsCollectionRef } from './sessions.js';

export function getAdminBackupsCollectionRef(uid) {
    return collection(db, 'artifacts', appId, 'users', uid, 'db_backups');
}

export async function buildFullDbBackupPayload(uid) {
    const itemsSnap = await getDocs(getUserCollectionRef(uid));
    const dbItems = itemsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    const sessionsSnap = await getDocs(getUserSessionsCollectionRef(uid));
    const dbSessions = sessionsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    let identityConfig = getAdminIdentity();
    try {
        const idSnap = await getDoc(doc(db, 'artifacts', appId, 'users', uid, 'settings', 'identity'));
        if (idSnap.exists()) {
            identityConfig = { ...identityConfig, ...idSnap.data() };
        }
    } catch (_) {}

    return {
        app: 'OmniList',
        type: 'full_db_backup',
        version: APP_VERSION,
        namespace: DB_PERSISTENT_NAMESPACE,
        projectId: firebaseConfig.projectId,
        createdAt: Date.now(),
        createdAtISO: new Date().toISOString(),
        adminEmail: state.currentUser.email,
        counts: {
            items: dbItems.length,
            sessions: dbSessions.length
        },
        data: {
            items: dbItems,
            identity: identityConfig,
            sessions: dbSessions
        }
    };
}

export async function createCloudDbSnapshot() {
    if (!state.currentUser || !isAdminUser()) return;
    const btn = document.getElementById('create-snapshot-btn');
    if (btn) btn.disabled = true;
    try {
        const payload = await buildFullDbBackupPayload(state.currentUser.uid);
        await addDoc(getAdminBackupsCollectionRef(state.currentUser.uid), payload);
        await loadDbSnapshotsList();
        showToast(`Snapshot creado (${payload.counts.items} obras respaldadas)`, 'success');
    } catch (err) {
        console.error(err);
        showToast('No se pudo crear el snapshot en Firestore', 'error');
    } finally {
        if (btn) btn.disabled = false;
    }
}

export async function exportFullDbJSON() {
    if (!state.currentUser || !isAdminUser()) return;
    try {
        const payload = await buildFullDbBackupPayload(state.currentUser.uid);
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        a.href = url;
        a.download = `omnilist-bd-v${APP_VERSION}-${stamp}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Respaldo completo de BD descargado (.json)', 'success');
    } catch (err) {
        console.error(err);
        showToast('Error al exportar la base de datos', 'error');
    }
}

export async function loadDbSnapshotsList() {
    if (!state.currentUser || !isAdminUser()) return;
    const listEl = document.getElementById('db-snapshots-list');
    if (!listEl) return;
    listEl.innerHTML = `<p class="text-xs text-zinc-500 py-3 text-center">Cargando snapshots...</p>`;

    try {
        const snap = await getDocs(getAdminBackupsCollectionRef(state.currentUser.uid));
        const backups = snap.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        if (!backups.length) {
            listEl.innerHTML = `<p class="text-xs text-zinc-500 py-3 text-center">Aún no has creado snapshots en Firebase.</p>`;
            return;
        }

        listEl.innerHTML = backups.map(bk => {
            const dt = bk.createdAt
                ? new Date(bk.createdAt).toLocaleString('es-VE', { dateStyle: 'medium', timeStyle: 'short' })
                : 'Fecha desconocida';
            const count = bk.counts?.items ?? bk.data?.items?.length ?? 0;

            return `
            <div class="p-3 rounded-2xl bg-zinc-950/90 border border-zinc-800 flex items-center justify-between gap-3">
                <div class="min-w-0">
                    <p class="text-xs font-semibold text-zinc-100 truncate">${escapeHTML(dt)}</p>
                    <p class="text-[11px] text-zinc-400">
                        ${count} obras · v${escapeHTML(bk.version || APP_VERSION)}
                    </p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    <button type="button" onclick="window.restoreCloudSnapshot('${bk.id}')" class="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold transition-colors">
                        Restaurar
                    </button>
                    <button type="button" onclick="window.deleteCloudSnapshot('${bk.id}')" title="Borrar snapshot" class="p-1.5 rounded-xl text-zinc-500 hover:text-red-400 hover:bg-zinc-900 transition-colors">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
            </div>`;
        }).join('');
        if (window.lucide) window.lucide.createIcons();
    } catch (err) {
        console.error(err);
        listEl.innerHTML = `<p class="text-xs text-red-400 py-3 text-center">Error al consultar snapshots.</p>`;
    }
}

export async function applyDbBackupData(backupData) {
    if (!state.currentUser || !isAdminUser()) return;
    const uid = state.currentUser.uid;
    const targetItems = Array.isArray(backupData?.data?.items)
        ? backupData.data.items
        : (Array.isArray(backupData?.stories) ? backupData.stories : []);

    const colRef = getUserCollectionRef(uid);
    let restoredCount = 0;

    for (const raw of targetItems) {
        if (!raw || !raw.title) continue;
        const cleanDoc = {
            title: String(raw.title),
            author: raw.author ? String(raw.author) : '',
            category: raw.category || 'manga',
            status: raw.status || 'plan',
            genres: Array.isArray(raw.genres) ? raw.genres : [],
            sagaName: raw.sagaName || '',
            sagaType: raw.sagaType || '',
            volumeNumber: raw.volumeNumber ?? null,
            totalVolumes: raw.totalVolumes ?? null,
            currentProgress: Number(raw.currentProgress) || 0,
            totalProgress: Number(raw.totalProgress) || 0,
            rating: Number(raw.rating) || 0,
            coverUrl: raw.coverUrl || '',
            synopsis: raw.synopsis || '',
            notes: raw.notes || '',
            createdAt: Number(raw.createdAt) || Date.now(),
            updatedAt: Date.now()
        };

        if (raw.id) {
            await setDoc(doc(colRef, String(raw.id)), cleanDoc, { merge: true });
        } else {
            await addDoc(colRef, cleanDoc);
        }
        restoredCount++;
    }

    if (backupData?.data?.identity) {
        const mergedId = {
            ...getAdminIdentity(),
            ...backupData.data.identity,
            linkedEmail: ADMIN_EMAIL
        };
        saveAdminIdentityLocal(mergedId);
        await setDoc(doc(db, 'artifacts', appId, 'users', uid, 'settings', 'identity'), mergedId, { merge: true });
    }

    showToast(`Base de datos restaurada (${restoredCount} obras sincronizadas)`, 'success');
}

export function restoreCloudSnapshot(backupId) {
    if (!state.currentUser || !isAdminUser()) return;
    const modal = document.getElementById('confirm-modal');
    document.getElementById('confirm-title').textContent = '¿Restaurar este snapshot?';
    document.getElementById('confirm-text').textContent = 'Se restaurarán las obras y ajustes del snapshot seleccionado en tu base de datos.';
    const btn = document.getElementById('confirm-delete-btn');
    btn.className = 'px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white';
    btn.textContent = 'Sí, restaurar';

    btn.onclick = async () => {
        try {
            const snap = await getDoc(doc(getAdminBackupsCollectionRef(state.currentUser.uid), backupId));
            if (!snap.exists()) {
                showToast('Snapshot no encontrado', 'error');
                return;
            }
            await applyDbBackupData(snap.data());
            window.closeConfirmModal();
        } catch (err) {
            console.error(err);
            showToast('Error al restaurar snapshot', 'error');
        } finally {
            btn.className = 'px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-semibold text-white';
        }
    };
    modal.classList.remove('hidden');
}

export async function deleteCloudSnapshot(backupId) {
    if (!state.currentUser || !isAdminUser()) return;
    try {
        await deleteDoc(doc(getAdminBackupsCollectionRef(state.currentUser.uid), backupId));
        await loadDbSnapshotsList();
        showToast('Snapshot eliminado', 'info');
    } catch (err) {
        showToast('No se pudo eliminar el snapshot', 'error');
    }
}

export function restoreDbFromJSONFile(event) {
    const file = event.target.files[0];
    if (!file || !state.currentUser || !isAdminUser()) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const parsed = JSON.parse(e.target.result);
            await applyDbBackupData(parsed);
        } catch (err) {
            console.error(err);
            showToast('Archivo de respaldo de BD no válido', 'error');
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}
