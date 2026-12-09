import { CATEGORY_META, getStatusLabel } from '../config.js';
import { state, escapeHTML, clearAllAlerts, showToast } from '../state.js';
import { deleteItemById } from '../db.js';

export function getDetailAndConfirmModalsTemplate() {
    return `
    <!-- MODAL: DETALLE DE OBRA Y VOLÚMENES RELACIONADOS -->
    <div id="detail-modal" class="hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
        <div class="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl my-auto animate-fade-in">
            <div id="detail-content"></div>
        </div>
    </div>

    <!-- MODAL: CONFIRMACIÓN DE ELIMINACIÓN / ACCIÓN -->
    <div id="confirm-modal" class="hidden fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-fade-in">
            <div class="w-12 h-12 rounded-full bg-red-500/15 text-red-400 flex items-center justify-center mb-4">
                <i data-lucide="alert-triangle" class="w-6 h-6"></i>
            </div>
            <h3 id="confirm-title" class="text-lg font-bold text-white">¿Eliminar esta obra?</h3>
            <p id="confirm-text" class="text-sm text-zinc-400 mt-1 mb-6">Esta acción eliminará el registro de tu base de datos en la nube.</p>
            <div class="flex items-center justify-end gap-3">
                <button onclick="window.closeConfirmModal()" class="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-medium text-zinc-300">
                    Cancelar
                </button>
                <button id="confirm-delete-btn" class="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-semibold text-white">
                    Sí, confirmar
                </button>
            </div>
        </div>
    </div>`;
}

export function openDetailModal(id) {
    clearAllAlerts();
    const item = state.items.find(i => i.id === id);
    if (!item) return;

    const cat = CATEGORY_META[item.category] || CATEGORY_META.manga;
    const statusLabel = getStatusLabel(item.status, item.category);
    const fallbackImg = `https://placehold.co/300x450/18181b/71717a?text=${encodeURIComponent(item.title.slice(0, 18))}`;
    const cover = item.coverUrl || fallbackImg;

    let relatedBooksHtml = '';
    if (item.sagaName) {
        const siblings = state.items
            .filter(other => other.sagaName && other.sagaName.toLowerCase() === item.sagaName.toLowerCase())
            .sort((a, b) => (a.volumeNumber || 0) - (b.volumeNumber || 0));

        if (siblings.length > 0) {
            relatedBooksHtml = `
                <div class="p-3.5 rounded-2xl bg-brand-950/30 border border-brand-500/20">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-bold text-brand-300 flex items-center gap-1.5">
                            <i data-lucide="layers" class="w-4 h-4"></i>
                            ${escapeHTML(item.sagaName)} ${item.sagaType ? `(${escapeHTML(item.sagaType)})` : ''}
                        </span>
                        <span class="text-[11px] text-zinc-400">
                            ${siblings.length}${item.totalVolumes ? ` de ${item.totalVolumes}` : ''} registrados
                        </span>
                    </div>
                    <div class="space-y-1.5">
                        ${siblings.map(sib => `
                            <div onclick="window.openDetailModal('${sib.id}')" class="flex items-center justify-between px-3 py-1.5 rounded-xl text-xs cursor-pointer transition-colors ${sib.id === item.id ? 'bg-brand-600/25 border border-brand-500/40 text-white font-semibold' : 'bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300'}">
                                <span class="truncate">
                                    ${sib.volumeNumber ? `<strong class="text-brand-400">#${sib.volumeNumber}</strong> · ` : ''}${escapeHTML(sib.title)}
                                </span>
                                <span class="text-[10px] text-zinc-400 shrink-0 ml-2">${getStatusLabel(sib.status, sib.category)}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
    }

    const genresList = Array.isArray(item.genres) ? item.genres : [];

    const html = `
        <div class="relative">
            <div class="h-32 bg-gradient-to-r from-brand-900/50 via-purple-900/40 to-zinc-900"></div>
            <button onclick="window.closeDetailModal()" class="absolute top-4 right-4 p-2 rounded-xl bg-black/50 text-zinc-300 hover:text-white backdrop-blur-md">
                <i data-lucide="x" class="w-5 h-5"></i>
            </button>
            <div class="px-6 pb-6 -mt-16 flex flex-col sm:flex-row gap-5">
                <img src="${cover}" onerror="this.src='${fallbackImg}'" class="w-32 h-48 rounded-2xl object-cover border-4 border-zinc-900 shadow-xl shrink-0 mx-auto sm:mx-0 bg-zinc-950">
                <div class="flex-1 pt-2 sm:pt-16 text-center sm:text-left">
                    <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
                        <span class="px-2.5 py-0.5 rounded-lg text-xs font-semibold border ${cat.color}">${cat.label}</span>
                        <span class="px-2.5 py-0.5 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-300">${statusLabel}</span>
                        ${item.rating > 0 ? `<span class="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-400">★ ${item.rating}/10</span>` : ''}
                    </div>
                    <h2 class="text-xl sm:text-2xl font-bold text-white">${escapeHTML(item.title)}</h2>
                    ${item.author ? `<p class="text-xs text-zinc-300 mt-1 flex items-center justify-center sm:justify-start gap-1.5"><i data-lucide="pen-tool" class="w-3.5 h-3.5 text-brand-400"></i> ${escapeHTML(item.author)}</p>` : ''}
                    <p class="text-xs text-zinc-400 mt-1">
                        Progreso: <strong class="text-zinc-200">${item.currentProgress || 0}</strong> de <strong class="text-zinc-200">${item.totalProgress || '?'}</strong> ${cat.unit}
                    </p>
                </div>
            </div>

            <div class="px-6 pb-6 space-y-4">
                ${genresList.length > 0 ? `
                <div class="flex flex-wrap gap-1.5">
                    ${genresList.map(g => `
                        <span onclick="window.closeDetailModal(); window.setGenreFilter('${escapeHTML(g)}')" class="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-brand-600/30 hover:text-brand-300 text-xs text-zinc-300 cursor-pointer transition-colors">
                            #${escapeHTML(g)}
                        </span>
                    `).join('')}
                </div>` : ''}

                ${relatedBooksHtml}

                <div>
                    <h4 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Sinopsis</h4>
                    <p class="text-sm text-zinc-300 leading-relaxed whitespace-pre-line bg-zinc-950/60 p-3.5 rounded-2xl border border-zinc-800/80">
                        ${item.synopsis ? escapeHTML(item.synopsis) : '<span class="text-zinc-500 italic">No has añadido una sinopsis para esta obra.</span>'}
                    </p>
                </div>

                <div>
                    <h4 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">Notas Personales / Marcador</h4>
                    <p class="text-sm text-brand-200 leading-relaxed whitespace-pre-line bg-brand-950/20 p-3.5 rounded-2xl border border-brand-500/20">
                        ${item.notes ? escapeHTML(item.notes) : '<span class="text-zinc-500 italic">Sin notas guardadas.</span>'}
                    </p>
                </div>

                <div class="pt-3 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                    <button onclick="window.confirmDelete('${item.id}', '${escapeHTML(item.title).replace(/'/g, "\'")}', event)" class="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold flex items-center gap-1.5 transition-colors">
                        <i data-lucide="trash-2" class="w-4 h-4"></i> Eliminar
                    </button>
                    <div class="flex items-center gap-2">
                        <button onclick="window.incrementProgress('${item.id}', event); window.closeDetailModal();" class="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-colors">
                            +1 ${cat.unit}
                        </button>
                        <button onclick="window.closeDetailModal(); window.openEditModal('${item.id}');" class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors">
                            <i data-lucide="pencil" class="w-3.5 h-3.5"></i> Editar Obra
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.getElementById('detail-content').innerHTML = html;
    document.getElementById('detail-modal').classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
}

export function closeDetailModal() {
    document.getElementById('detail-modal').classList.add('hidden');
}

export function closeConfirmModal() {
    document.getElementById('confirm-modal').classList.add('hidden');
}

export function confirmDelete(id, title, event) {
    if (event) event.stopPropagation();
    clearAllAlerts();
    const modal = document.getElementById('confirm-modal');
    document.getElementById('confirm-title').textContent = '¿Eliminar esta obra?';
    document.getElementById('confirm-text').textContent = `Se eliminará "${title}" de forma permanente.`;
    const confirmBtn = document.getElementById('confirm-delete-btn');
    confirmBtn.className = 'px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-semibold text-white';
    confirmBtn.textContent = 'Sí, eliminar';

    confirmBtn.onclick = async () => {
        clearAllAlerts();
        try {
            await deleteItemById(id);
            closeConfirmModal();
            closeDetailModal();
            showToast('Obra eliminada', 'info');
        } catch (err) {
            showToast('Error al eliminar', 'error');
        }
    };
    modal.classList.remove('hidden');
}
