import {
    collection,
    doc,
    addDoc,
    updateDoc,
    deleteDoc,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { db, appId, APP_VERSION, CATEGORY_META } from './config.js';
import { state, clearAllAlerts, showToast } from './state.js';
import { renderAll } from './render.js';

export function getUserCollectionRef(uid) {
    return collection(db, 'artifacts', appId, 'users', uid, 'items');
}

export function subscribeToUserItems(uid) {
    if (state.unsubscribeSnapshot) state.unsubscribeSnapshot();
    clearAllAlerts();
    const colRef = getUserCollectionRef(uid);

    state.unsubscribeSnapshot = onSnapshot(colRef, (snapshot) => {
        state.items = snapshot.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
        }));
        renderAll();
    }, (error) => {
        console.error("Error leyendo Firestore:", error);
        showToast('Verifica las reglas de Firestore en tu consola de Firebase.', 'error');
    });
}

export async function saveItem(e) {
    e.preventDefault();
    if (!state.currentUser) return;
    clearAllAlerts();

    const btn = document.getElementById('save-item-btn');
    btn.disabled = true;
    btn.textContent = 'Guardando...';

    const id = document.getElementById('item-id').value;
    const title = document.getElementById('field-title').value.trim();
    const author = document.getElementById('field-author').value.trim();
    const category = document.getElementById('field-category').value;
    const status = document.getElementById('field-status').value;
    const rawGenres = document.getElementById('field-genres').value;
    const genres = rawGenres
        .split(',')
        .map(g => g.trim())
        .filter(Boolean)
        .map(g => g.charAt(0).toUpperCase() + g.slice(1));

    const currentProgress = Number(document.getElementById('field-current').value) || 0;
    const totalProgress = Number(document.getElementById('field-total').value) || 0;
    const rating = Number(document.getElementById('field-rating').value) || 0;
    const coverUrl = document.getElementById('field-cover').value.trim();
    const synopsis = document.getElementById('field-synopsis').value.trim();
    const notes = document.getElementById('field-notes').value.trim();

    const sagaName = document.getElementById('field-saga-name').value.trim();
    const sagaType = document.getElementById('field-saga-type').value;
    const volNumberRaw = document.getElementById('field-vol-number').value;
    const volTotalRaw = document.getElementById('field-vol-total').value;
    const volumeNumber = volNumberRaw ? Number(volNumberRaw) : null;
    const totalVolumes = volTotalRaw ? Number(volTotalRaw) : null;

    const payload = {
        title,
        author,
        category,
        status,
        genres,
        sagaName,
        sagaType,
        volumeNumber,
        totalVolumes,
        currentProgress,
        totalProgress,
        rating,
        coverUrl,
        synopsis,
        notes,
        updatedAt: Date.now()
    };

    try {
        const colRef = getUserCollectionRef(state.currentUser.uid);
        if (id) {
            const docRef = doc(colRef, id);
            await updateDoc(docRef, payload);
            showToast('Obra actualizada correctamente', 'success');
        } else {
            payload.createdAt = Date.now();
            await addDoc(colRef, payload);
            showToast('Obra añadida a tu catálogo', 'success');
        }
        window.closeItemModal();
    } catch (error) {
        console.error("Error guardando:", error);
        showToast('Error al guardar en la base de datos', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Guardar Obra';
    }
}

export async function incrementProgress(id, event) {
    if (event) event.stopPropagation();
    if (!state.currentUser) return;
    clearAllAlerts();

    const item = state.items.find(i => i.id === id);
    if (!item) return;

    const nextVal = (Number(item.currentProgress) || 0) + 1;
    const updates = {
        currentProgress: nextVal,
        updatedAt: Date.now()
    };

    if (item.totalProgress > 0 && nextVal >= item.totalProgress) {
        updates.status = 'completed';
        updates.currentProgress = item.totalProgress;
    }

    try {
        const docRef = doc(getUserCollectionRef(state.currentUser.uid), id);
        await updateDoc(docRef, updates);
        showToast(`Progreso actualizado: ${updates.currentProgress} ${CATEGORY_META[item.category]?.unit || ''}`, 'success');
    } catch (error) {
        showToast('No se pudo actualizar el progreso', 'error');
    }
}

export async function deleteItemById(id) {
    if (!state.currentUser) return;
    await deleteDoc(doc(getUserCollectionRef(state.currentUser.uid), id));
}

export function exportDataJSON() {
    if (!state.currentUser) return;
    if (!state.items.length) {
        showToast('Tu catálogo está vacío, no hay historias para exportar.', 'info');
        return;
    }

    const cleanStories = state.items.map(item => ({
        title: item.title || '',
        author: item.author || '',
        category: item.category || 'manga',
        status: item.status || 'plan',
        genres: Array.isArray(item.genres) ? item.genres : [],
        sagaName: item.sagaName || '',
        sagaType: item.sagaType || '',
        volumeNumber: item.volumeNumber ?? null,
        totalVolumes: item.totalVolumes ?? null,
        currentProgress: Number(item.currentProgress) || 0,
        totalProgress: Number(item.totalProgress) || 0,
        rating: Number(item.rating) || 0,
        coverUrl: item.coverUrl || '',
        synopsis: item.synopsis || '',
        notes: item.notes || ''
    }));

    const payload = {
        app: 'OmniList',
        version: APP_VERSION,
        exportedAt: new Date().toISOString(),
        owner: state.currentUser.email,
        totalStories: cleanStories.length,
        stories: cleanStories
    };

    const dataStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `omnilist-historias-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Respaldo descargado (${cleanStories.length} historias)`, 'success');
}

export function importDataJSON(event) {
    const file = event.target.files[0];
    if (!file || !state.currentUser) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const parsed = JSON.parse(e.target.result);
            const importedList = Array.isArray(parsed)
                ? parsed
                : (Array.isArray(parsed.stories) ? parsed.stories : null);

            if (!importedList) {
                throw new Error('Formato inválido');
            }

            const colRef = getUserCollectionRef(state.currentUser.uid);
            let count = 0;

            for (const rawItem of importedList) {
                if (!rawItem.title) continue;
                await addDoc(colRef, {
                    title: String(rawItem.title),
                    author: rawItem.author ? String(rawItem.author) : '',
                    category: rawItem.category || 'manga',
                    status: rawItem.status || 'plan',
                    genres: Array.isArray(rawItem.genres) ? rawItem.genres : [],
                    sagaName: rawItem.sagaName || '',
                    sagaType: rawItem.sagaType || '',
                    volumeNumber: rawItem.volumeNumber ?? null,
                    totalVolumes: rawItem.totalVolumes ?? null,
                    currentProgress: Number(rawItem.currentProgress) || 0,
                    totalProgress: Number(rawItem.totalProgress) || 0,
                    rating: Number(rawItem.rating) || 0,
                    coverUrl: rawItem.coverUrl || '',
                    synopsis: rawItem.synopsis || '',
                    notes: rawItem.notes || '',
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                });
                count++;
            }
            showToast(`Se importaron ${count} historias correctamente`, 'success');
        } catch (err) {
            console.error(err);
            showToast('Error: El archivo no contiene datos válidos de historias.', 'error');
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}
