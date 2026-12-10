import { CATEGORY_META } from '../config.js';
import { state, clearAllAlerts, showToast } from '../state.js';

export function getItemModalTemplate() {
    return `
    <!-- MODAL: AÑADIR / EDITAR OBRA -->
    <div id="item-modal" class="hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
        <div class="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl my-auto animate-fade-in">
            <!-- Cabecera Modal -->
            <div class="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
                <h2 id="modal-title" class="text-lg font-bold text-white">Añadir Nueva Obra</h2>
                <button onclick="window.closeItemModal()" class="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>

            <!-- Formulario -->
            <form id="item-form" onsubmit="window.saveItem(event)" class="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
                <input type="hidden" id="item-id">

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <!-- Vista Previa de Portada -->
                    <div class="sm:col-span-1 flex flex-col items-center">
                        <div class="w-36 h-52 sm:w-full sm:h-60 rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden relative group">
                            <img id="cover-preview" src="https://placehold.co/300x450/18181b/52525b?text=Sin+Portada" alt="Portada" class="w-full h-full object-cover">
                            <label class="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-xs text-white font-medium p-2 text-center">
                                <i data-lucide="image-plus" class="w-6 h-6 mb-1.5 text-brand-400"></i>
                                Subir imagen local
                                <input type="file" accept="image/*" onchange="window.handleCoverFileUpload(event)" class="hidden">
                            </label>
                        </div>
                        <span class="text-[11px] text-zinc-500 mt-2 text-center">Pega un enlace o sube archivo</span>
                    </div>

                    <!-- Campos Principales -->
                    <div class="sm:col-span-2 space-y-3.5">
                        <div>
                            <div class="flex items-center justify-between gap-2 mb-1">
                                <label class="block text-xs font-medium text-zinc-400">Título de la obra *</label>
                                <button type="button" id="lookup-metadata-btn" onclick="window.lookupItemMetadata()"
                                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-600/20 hover:bg-brand-600/35 border border-brand-500/30 text-brand-300 text-[11px] font-semibold transition-colors">
                                    <i data-lucide="sparkles" class="w-3 h-3"></i>
                                    <span>Buscar ficha</span>
                                </button>
                            </div>
                            <input type="text" id="field-title" required placeholder="Ej. Solo Leveling, El Imperio Final, Dark..."
                                class="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500">
                        </div>

                        <div>
                            <label id="label-author" class="block text-xs font-medium text-zinc-400 mb-1">Autor / Estudio / Creador</label>
                            <input type="text" id="field-author" placeholder="Ej. Chugong, Brandon Sanderson, Eiichiro Oda..."
                                class="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500">
                        </div>

                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label class="block text-xs font-medium text-zinc-400 mb-1">Formato / Categoría *</label>
                                <select id="field-category" onchange="window.updateUnitLabels()" class="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500">
                                    <option value="manga">Manga</option>
                                    <option value="manhwa">Manhwa</option>
                                    <option value="manhua">Manhua</option>
                                    <option value="novela_ligera">Novela Ligera</option>
                                    <option value="libro">Libro</option>
                                    <option value="anime">Anime</option>
                                    <option value="serie">Serie</option>
                                    <option value="pelicula">Película</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-zinc-400 mb-1">Estado *</label>
                                <select id="field-status" class="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500">
                                    <option value="active">Leyendo</option>
                                    <option value="plan">Pendiente</option>
                                    <option value="completed">Completado</option>
                                    <option value="paused">En Pausa</option>
                                    <option value="dropped">Abandonado</option>
                                </select>
                            </div>
                        </div>

                        <!-- Géneros -->
                        <div>
                            <label class="block text-xs font-medium text-zinc-400 mb-1">Géneros (separados por coma)</label>
                            <input type="text" id="field-genres" placeholder="Ej. Fantasía, Acción, Romance, Ciencia Ficción..."
                                class="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500">
                            <div class="flex flex-wrap gap-1 mt-1.5">
                                <button type="button" onclick="window.appendGenreTag('Fantasía')" class="px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-300">+ Fantasía</button>
                                <button type="button" onclick="window.appendGenreTag('Romance')" class="px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-300">+ Romance</button>
                                <button type="button" onclick="window.appendGenreTag('Acción')" class="px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-300">+ Acción</button>
                                <button type="button" onclick="window.appendGenreTag('Drama')" class="px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-300">+ Drama</button>
                                <button type="button" onclick="window.appendGenreTag('Ciencia Ficción')" class="px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-300">+ Sci-Fi</button>
                                <button type="button" onclick="window.appendGenreTag('Misterio')" class="px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-300">+ Misterio</button>
                                <button type="button" onclick="window.appendGenreTag('Isekai')" class="px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-300">+ Isekai</button>
                            </div>
                        </div>

                        <!-- Progreso y Puntuación -->
                        <div class="grid grid-cols-3 gap-3">
                            <div>
                                <label id="label-current" class="block text-xs font-medium text-zinc-400 mb-1">Cap. Actual</label>
                                <input type="number" id="field-current" min="0" value="0"
                                    class="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500">
                            </div>
                            <div>
                                <label id="label-total" class="block text-xs font-medium text-zinc-400 mb-1">Total Caps.</label>
                                <input type="number" id="field-total" min="0" placeholder="0 = ?"
                                    class="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500">
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-zinc-400 mb-1">Nota (1-10)</label>
                                <input type="number" id="field-rating" min="0" max="10" step="0.5" placeholder="-"
                                    class="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500">
                            </div>
                        </div>

                        <div>
                            <label class="block text-xs font-medium text-zinc-400 mb-1">URL de imagen de portada</label>
                            <input type="url" id="field-cover" oninput="window.previewCoverUrl(this.value)" placeholder="https://ejemplo.com/portada.jpg"
                                class="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-brand-500">
                        </div>
                    </div>
                </div>

                <!-- Sección de Saga / Colección / Volúmenes -->
                <div class="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800/90 space-y-3">
                    <div class="flex items-center justify-between">
                        <span class="text-xs font-semibold text-brand-400 flex items-center gap-1.5">
                            <i data-lucide="books" class="w-4 h-4"></i>
                            Saga / Colección / Conteo de Volúmenes (Opcional)
                        </span>
                        <span class="text-[11px] text-zinc-500">Agrupa libros o temporadas relacionadas</span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-[11px] font-medium text-zinc-400 mb-1">Nombre de la Saga o Serie</label>
                            <input type="text" id="field-saga-name" placeholder="Ej. Nacidos de la Bruma, Harry Potter..."
                                class="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-brand-500">
                        </div>
                        <div>
                            <label class="block text-[11px] font-medium text-zinc-400 mb-1">Tipo de colección</label>
                            <select id="field-saga-type" class="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-brand-500">
                                <option value="">Obra única / Independiente</option>
                                <option value="Bilogía">Bilogía (2 libros/vols)</option>
                                <option value="Trilogía">Trilogía (3 libros/vols)</option>
                                <option value="Tetralogía">Tetralogía (4 libros/vols)</option>
                                <option value="Pentalogía">Pentalogía (5 libros/vols)</option>
                                <option value="Saga">Saga / Serie extensa</option>
                            </select>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-[11px] font-medium text-zinc-400 mb-1">N° de Libro / Volumen actual</label>
                            <input type="number" id="field-vol-number" min="1" step="0.5" placeholder="Ej. 1"
                                class="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-brand-500">
                        </div>
                        <div>
                            <label class="block text-[11px] font-medium text-zinc-400 mb-1">Total de Libros / Volúmenes</label>
                            <input type="number" id="field-vol-total" min="1" placeholder="Ej. 3"
                                class="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-brand-500">
                        </div>
                    </div>
                </div>

                <!-- Sinopsis y Notas -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-medium text-zinc-400 mb-1">Sinopsis / Descripción</label>
                        <textarea id="field-synopsis" rows="3" placeholder="Escribe un resumen de la trama..."
                            class="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500 resize-none"></textarea>
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-zinc-400 mb-1">Notas personales / Dónde lo dejaste</label>
                        <textarea id="field-notes" rows="3" placeholder="Ej. Cap 142 en página 15, arco del torneo..."
                            class="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-brand-500 resize-none"></textarea>
                    </div>
                </div>

                <!-- Botones Guardar -->
                <div class="pt-3 border-t border-zinc-800 flex items-center justify-end gap-3">
                    <button type="button" onclick="window.closeItemModal()" class="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-medium text-zinc-300 transition-colors">
                        Cancelar
                    </button>
                    <button type="submit" id="save-item-btn" class="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-sm font-semibold text-white shadow-lg shadow-brand-600/20 transition-all">
                        Guardar Obra
                    </button>
                </div>
            </form>
        </div>
    </div>`;
}

export function appendGenreTag(tag) {
    const input = document.getElementById('field-genres');
    const current = input.value
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
    if (!current.some(g => g.toLowerCase() === tag.toLowerCase())) {
        current.push(tag);
        input.value = current.join(', ');
    }
}

export function openAddModal() {
    clearAllAlerts();
    document.getElementById('modal-title').textContent = 'Añadir Nueva Obra';
    document.getElementById('item-form').reset();
    document.getElementById('item-id').value = '';
    document.getElementById('cover-preview').src = 'https://placehold.co/300x450/18181b/52525b?text=Sin+Portada';
    if (state.activeCategory !== 'all') {
        document.getElementById('field-category').value = state.activeCategory;
    }
    updateUnitLabels();
    document.getElementById('item-modal').classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
}

export function openEditModal(id, event) {
    if (event) event.stopPropagation();
    clearAllAlerts();
    const item = state.items.find(i => i.id === id);
    if (!item) return;

    document.getElementById('modal-title').textContent = 'Editar Obra';
    document.getElementById('item-id').value = item.id;
    document.getElementById('field-title').value = item.title || '';
    document.getElementById('field-author').value = item.author || '';
    document.getElementById('field-category').value = item.category || 'manga';
    updateUnitLabels();

    document.getElementById('field-status').value = item.status || 'plan';
    document.getElementById('field-genres').value = Array.isArray(item.genres) ? item.genres.join(', ') : '';
    document.getElementById('field-current').value = item.currentProgress || 0;
    document.getElementById('field-total').value = item.totalProgress || '';
    document.getElementById('field-rating').value = item.rating || '';
    document.getElementById('field-cover').value = item.coverUrl || '';
    document.getElementById('field-saga-name').value = item.sagaName || '';
    document.getElementById('field-saga-type').value = item.sagaType || '';
    document.getElementById('field-vol-number').value = item.volumeNumber || '';
    document.getElementById('field-vol-total').value = item.totalVolumes || '';
    document.getElementById('field-synopsis').value = item.synopsis || '';
    document.getElementById('field-notes').value = item.notes || '';

    previewCoverUrl(item.coverUrl);
    document.getElementById('item-modal').classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
}

export function closeItemModal() {
    document.getElementById('item-modal').classList.add('hidden');
}

export function updateUnitLabels() {
    const catKey = document.getElementById('field-category').value;
    const meta = CATEGORY_META[catKey] || CATEGORY_META.manga;
    document.getElementById('label-current').textContent = `${meta.unit} Actual`;
    document.getElementById('label-total').textContent = `Total ${meta.unit}`;
    document.getElementById('label-author').textContent = meta.authorLabel;

    const statusSelect = document.getElementById('field-status');
    if (statusSelect && statusSelect.options.length > 0) {
        statusSelect.options[0].textContent = meta.isReading ? 'Leyendo' : 'Viendo';
    }
}

export function previewCoverUrl(url) {
    const img = document.getElementById('cover-preview');
    if (url && url.trim() !== '') {
        img.src = url.trim();
        img.onerror = () => {
            img.src = 'https://placehold.co/300x450/18181b/52525b?text=Enlace+Roto';
        };
    } else {
        img.src = 'https://placehold.co/300x450/18181b/52525b?text=Sin+Portada';
    }
}

export function handleCoverFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 360;
            const scale = MAX_WIDTH / img.width;
            canvas.width = MAX_WIDTH;
            canvas.height = img.height * scale;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.78);
            document.getElementById('field-cover').value = compressedDataUrl;
            document.getElementById('cover-preview').src = compressedDataUrl;
            showToast('Portada cargada y optimizada', 'success');
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}
