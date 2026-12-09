import { CATEGORY_META, STATUS_STYLES, getStatusLabel } from './config.js';
import { state, escapeHTML } from './state.js';

export function updateGenreDropdown() {
    const select = document.getElementById('genre-filter');
    if (!select) return;

    const genreSet = new Set();
    state.items.forEach(item => {
        if (Array.isArray(item.genres)) {
            item.genres.forEach(g => genreSet.add(g));
        }
    });

    const sortedGenres = Array.from(genreSet).sort((a, b) => a.localeCompare(b));
    const currentVal = state.activeGenre;

    select.innerHTML = `<option value="all">Todos los géneros (${sortedGenres.length})</option>` +
        sortedGenres.map(g => `<option value="${escapeHTML(g)}">${escapeHTML(g)}</option>`).join('');

    if (sortedGenres.includes(currentVal)) {
        select.value = currentVal;
    } else {
        state.activeGenre = 'all';
        select.value = 'all';
    }
}

export function renderAll() {
    document.getElementById('loading-state').classList.add('hidden');
    updateGenreDropdown();

    // 1. Estadísticas globales
    document.getElementById('stat-total').textContent = state.items.length;
    document.getElementById('stat-active').textContent = state.items.filter(i => i.status === 'active').length;
    document.getElementById('stat-completed').textContent = state.items.filter(i => i.status === 'completed').length;
    document.getElementById('stat-planned').textContent = state.items.filter(i => i.status === 'plan').length;

    // 2. Filtrar lista
    let filtered = state.items.filter(item => {
        const matchCat = state.activeCategory === 'all' || item.category === state.activeCategory;
        const matchStatus = state.activeStatus === 'all' || item.status === state.activeStatus;
        const matchGenre = state.activeGenre === 'all' || (Array.isArray(item.genres) && item.genres.includes(state.activeGenre));

        const q = state.searchQuery.toLowerCase();
        const matchQuery = !q ||
            (item.title && item.title.toLowerCase().includes(q)) ||
            (item.author && item.author.toLowerCase().includes(q)) ||
            (item.sagaName && item.sagaName.toLowerCase().includes(q)) ||
            (Array.isArray(item.genres) && item.genres.some(g => g.toLowerCase().includes(q))) ||
            (item.synopsis && item.synopsis.toLowerCase().includes(q)) ||
            (item.notes && item.notes.toLowerCase().includes(q));

        return matchCat && matchStatus && matchGenre && matchQuery;
    });

    // 3. Ordenar
    filtered.sort((a, b) => {
        if (state.sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
        if (state.sortBy === 'saga') {
            const sagaA = a.sagaName || 'zzzz';
            const sagaB = b.sagaName || 'zzzz';
            if (sagaA !== sagaB) return sagaA.localeCompare(sagaB);
            return (a.volumeNumber || 0) - (b.volumeNumber || 0);
        }
        if (state.sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
        if (state.sortBy === 'progress') {
            const pA = a.totalProgress > 0 ? (a.currentProgress / a.totalProgress) : 0;
            const pB = b.totalProgress > 0 ? (b.currentProgress / b.totalProgress) : 0;
            return pB - pA;
        }
        return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

    // 4. Renderizar tarjetas
    const grid = document.getElementById('items-grid');
    const emptyState = document.getElementById('empty-state');

    if (filtered.length === 0) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        if (window.lucide) window.lucide.createIcons();
        return;
    }

    emptyState.classList.add('hidden');
    grid.innerHTML = filtered.map(item => {
        const cat = CATEGORY_META[item.category] || CATEGORY_META.manga;
        const statusLabel = getStatusLabel(item.status, item.category);
        const statusStyle = STATUS_STYLES[item.status] || STATUS_STYLES.plan;
        const curr = Number(item.currentProgress) || 0;
        const tot = Number(item.totalProgress) || 0;
        const pct = tot > 0 ? Math.min(100, Math.round((curr / tot) * 100)) : (curr > 0 ? 100 : 0);
        const fallbackImg = `https://placehold.co/300x450/18181b/71717a?text=${encodeURIComponent(item.title.slice(0, 18))}`;
        const cover = item.coverUrl || fallbackImg;

        let sagaBadgeHtml = '';
        if (item.sagaName || item.volumeNumber) {
            const volPart = item.volumeNumber
                ? (item.totalVolumes ? `Vol. ${item.volumeNumber}/${item.totalVolumes}` : `Vol. ${item.volumeNumber}`)
                : '';
            const sagaTitlePart = item.sagaName ? escapeHTML(item.sagaName) : (item.sagaType || 'Colección');
            sagaBadgeHtml = `
                <div class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-500/15 border border-brand-500/25 text-brand-300 text-[10px] font-medium mb-1.5 max-w-full">
                    <i data-lucide="layers" class="w-3 h-3 shrink-0"></i>
                    <span class="truncate">${sagaTitlePart}${volPart ? ` · ${volPart}` : ''}</span>
                </div>
            `;
        }

        const genresList = Array.isArray(item.genres) ? item.genres : [];
        const genresHtml = genresList.length > 0
            ? `<div class="flex flex-wrap gap-1 mb-2.5">
                ${genresList.slice(0, 3).map(g => `
                    <span onclick="event.stopPropagation(); window.setGenreFilter('${escapeHTML(g)}')" class="px-1.5 py-0.5 rounded bg-zinc-800/90 hover:bg-brand-500/20 hover:text-brand-300 text-[10px] text-zinc-400 cursor-pointer transition-colors">
                        ${escapeHTML(g)}
                    </span>
                `).join('')}
                ${genresList.length > 3 ? `<span class="text-[10px] text-zinc-500 self-center">+${genresList.length - 3}</span>` : ''}
               </div>`
            : '';

        return `
        <article onclick="window.openDetailModal('${item.id}')" class="group bg-zinc-900/80 hover:bg-zinc-900 border border-zinc-800/80 hover:border-zinc-700 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 cursor-pointer shadow-lg hover:shadow-xl">
            <div class="flex p-3.5 gap-3.5">
                <!-- Portada Miniatura -->
                <div class="w-24 h-36 rounded-xl bg-zinc-950 overflow-hidden shrink-0 relative border border-zinc-800/80">
                    <img src="${cover}" onerror="this.src='${fallbackImg}'" alt="${escapeHTML(item.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
                    ${item.rating > 0 ? `
                    <div class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/80 backdrop-blur-md text-[10px] font-bold text-amber-400 flex items-center gap-0.5">
                        <i data-lucide="star" class="w-2.5 h-2.5 fill-amber-400"></i>
                        ${item.rating}
                    </div>` : ''}
                </div>

                <!-- Información -->
                <div class="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                        <div class="flex items-center justify-between gap-1 mb-1">
                            <span class="px-2 py-0.5 rounded-md text-[10px] font-semibold border ${cat.color}">
                                ${cat.label}
                            </span>
                            <span class="px-2 py-0.5 rounded-md text-[10px] font-medium border ${statusStyle}">
                                ${statusLabel}
                            </span>
                        </div>
                        <h3 class="font-bold text-sm text-zinc-100 line-clamp-2 group-hover:text-brand-400 transition-colors" title="${escapeHTML(item.title)}">
                            ${escapeHTML(item.title)}
                        </h3>
                        ${item.author ? `
                        <p class="text-[11px] text-zinc-400 truncate mt-0.5 flex items-center gap-1">
                            <i data-lucide="pen-tool" class="w-3 h-3 text-zinc-500 shrink-0"></i>
                            <span>${escapeHTML(item.author)}</span>
                        </p>` : ''}
                        <div class="mt-1">${sagaBadgeHtml}</div>
                    </div>

                    <!-- Barra de Progreso -->
                    <div class="mt-2">
                        <div class="flex items-center justify-between text-[11px] mb-1">
                            <span class="text-zinc-400 font-medium">${cat.unit}</span>
                            <span class="text-zinc-200 font-semibold">${curr} <span class="text-zinc-500">/ ${tot > 0 ? tot : '?'}</span></span>
                        </div>
                        <div class="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                            <div class="h-full bg-gradient-to-r from-brand-500 to-purple-500 rounded-full transition-all duration-300" style="width: ${pct}%"></div>
                        </div>
                    </div>
                </div>
            </div>

            ${genresHtml ? `<div class="px-3.5">${genresHtml}</div>` : ''}

            <!-- Pie de Tarjeta -->
            <div class="mt-auto px-3.5 py-2.5 bg-zinc-950/60 border-t border-zinc-800/60 flex items-center justify-between gap-2">
                <p class="text-[11px] text-zinc-500 truncate flex-1">
                    ${item.notes ? escapeHTML(item.notes) : (item.synopsis ? escapeHTML(item.synopsis) : 'Sin notas adicionales')}
                </p>
                <div class="flex items-center gap-1 shrink-0">
                    <button onclick="window.incrementProgress('${item.id}', event)" title="Sumar +1 ${cat.unit}"
                        class="px-2.5 py-1 rounded-lg bg-brand-600/20 hover:bg-brand-600 text-brand-400 hover:text-white text-xs font-bold transition-colors">
                        +1
                    </button>
                    <button onclick="window.openEditModal('${item.id}', event)" title="Editar"
                        class="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors">
                        <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
            </div>
        </article>
        `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
}

export function setCategory(cat) {
    state.activeCategory = cat;
    document.querySelectorAll('.cat-tab').forEach(btn => {
        if (btn.dataset.cat === cat) {
            btn.className = 'cat-tab active px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all bg-brand-600 text-white shadow-md shadow-brand-600/20';
        } else {
            btn.className = 'cat-tab px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800';
        }
    });
    renderAll();
}

export function setStatusFilter(status) {
    state.activeStatus = status;
    document.querySelectorAll('.status-pill').forEach(btn => {
        if (btn.dataset.status === status) {
            btn.className = 'status-pill active px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-800 text-white';
        } else {
            btn.className = 'status-pill px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900';
        }
    });
    renderAll();
}

export function setGenreFilter(genre) {
    state.activeGenre = genre;
    const select = document.getElementById('genre-filter');
    if (select) select.value = genre;
    renderAll();
}

export function handleSearch(val) {
    state.searchQuery = val;
    const dInput = document.getElementById('search-input-desktop');
    const mInput = document.getElementById('search-input-mobile');
    if (dInput) dInput.value = val;
    if (mInput) mInput.value = val;
    renderAll();
}

export function setSort(val) {
    state.sortBy = val;
    renderAll();
}

export function resetFilters() {
    setCategory('all');
    setStatusFilter('all');
    setGenreFilter('all');
    handleSearch('');
}
