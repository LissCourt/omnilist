import { hideAuthError } from './state.js';
import {
    initAuthListener,
    toggleAuthMode,
    handleEmailAuth,
    loginWithGoogle,
    handleLogout
} from './auth.js';
import {
    saveItem,
    incrementProgress,
    exportDataJSON,
    importDataJSON
} from './db.js';
import {
    createCloudDbSnapshot,
    exportFullDbJSON,
    loadDbSnapshotsList,
    restoreCloudSnapshot,
    deleteCloudSnapshot,
    restoreDbFromJSONFile
} from './adminBackup.js';
import {
    refreshSessionIpNow,
    loadSessionsList,
    revokeRemoteSession,
    deleteSessionRecord
} from './sessions.js';
import {
    setCategory,
    setStatusFilter,
    setGenreFilter,
    handleSearch,
    setSort,
    resetFilters
} from './render.js';
import { lookupItemMetadata } from './metadata.js';
import {
    getItemModalTemplate,
    appendGenreTag,
    openAddModal,
    openEditModal,
    closeItemModal,
    updateUnitLabels,
    previewCoverUrl,
    handleCoverFileUpload
} from './modals/itemModal.js';
import {
    getDetailAndConfirmModalsTemplate,
    openDetailModal,
    closeDetailModal,
    closeConfirmModal,
    confirmDelete
} from './modals/detailModal.js';
import {
    getIdentityModalTemplate,
    openIdentityModal,
    closeIdentityModal,
    saveIdentityConfig
} from './modals/identityModal.js';
import {
    getDbBackupModalTemplate,
    openDbBackupModal,
    closeDbBackupModal
} from './modals/dbBackupModal.js';
import {
    getSessionsModalTemplate,
    openSessionsModal,
    closeSessionsModal
} from './modals/sessionsModal.js';

// Inyectar todos los modales modulares en #modals-root oca
function mountModals() {
    const modalsRoot = document.getElementById('modals-root');
    if (!modalsRoot) return;
    modalsRoot.innerHTML = [
        getItemModalTemplate(),
        getDetailAndConfirmModalsTemplate(),
        getIdentityModalTemplate(),
        getDbBackupModalTemplate(),
        getSessionsModalTemplate()
    ].join('\n');
}

// Exponer funciones al ámbito global (handlers inline en HTML)
Object.assign(window, {
    hideAuthError,
    toggleAuthMode,
    handleEmailAuth,
    loginWithGoogle,
    handleLogout,

    saveItem,
    incrementProgress,
    exportDataJSON,
    importDataJSON,

    createCloudDbSnapshot,
    exportFullDbJSON,
    loadDbSnapshotsList,
    restoreCloudSnapshot,
    deleteCloudSnapshot,
    restoreDbFromJSONFile,

    refreshSessionIpNow,
    loadSessionsList,
    revokeRemoteSession,
    deleteSessionRecord,

    setCategory,
    setStatusFilter,
    setGenreFilter,
    handleSearch,
    setSort,
    resetFilters,

    lookupItemMetadata,

    appendGenreTag,
    openAddModal,
    openEditModal,
    closeItemModal,
    updateUnitLabels,
    previewCoverUrl,
    handleCoverFileUpload,

    openDetailModal,
    closeDetailModal,
    closeConfirmModal,
    confirmDelete,

    openIdentityModal,
    closeIdentityModal,
    saveIdentityConfig,

    openDbBackupModal,
    closeDbBackupModal,

    openSessionsModal,
    closeSessionsModal,

    toggleAdminMenu() {
        const dropdown = document.getElementById('admin-dropdown');
        dropdown.classList.toggle('hidden');
        if (window.lucide) window.lucide.createIcons();
    }
});

// Cerrar dropdown de usuario al hacer clic fuera
document.addEventListener('click', (e) => {
    const wrapper = document.getElementById('admin-menu-wrapper');
    const dropdown = document.getElementById('admin-dropdown');
    if (wrapper && dropdown && !wrapper.contains(e.target)) {
        dropdown.classList.add('hidden');
    }
});

// Inicialización de la aplicación v0.0.5
mountModals();
initAuthListener();
if (window.lucide) window.lucide.createIcons();
