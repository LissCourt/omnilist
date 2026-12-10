import { showToast } from '../state.js';

function stripHtml(html) {
    if (!html) return '';
    return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

async function searchJikan(query, type) {
    const endpointType = type === 'anime' ? 'anime' : 'manga';
    const url = `https://api.jikan.moe/v4/${endpointType}?q=${encodeURIComponent(query)}&limit=1&sfw=true`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Error consultando Jikan');
    const json = await res.json();
    const item = json?.data?.[0];
    if (!item) return null;

    const authors = Array.isArray(item.authors)
        ? item.authors.map(a => a.name).filter(Boolean).join(', ')
        : (Array.isArray(item.studios) ? item.studios.map(s => s.name).filter(Boolean).join(', ') : '');

    const genres = [
        ...(Array.isArray(item.genres) ? item.genres.map(g => g.name) : []),
        ...(Array.isArray(item.themes) ? item.themes.map(t => t.name) : [])
    ].filter(Boolean);

    const coverUrl = item.images?.jpg?.large_image_url
        || item.images?.jpg?.image_url
        || item.images?.webp?.image_url
        || '';

    const totalProgress = endpointType === 'anime'
        ? (item.episodes || '')
        : (item.chapters || '');

    return {
        title: item.title_english || item.title || query,
        author: authors,
        genres: Array.from(new Set(genres)).slice(0, 5),
        totalProgress,
        coverUrl,
        synopsis: item.synopsis ? String(item.synopsis).replace(/\[Written by MAL Rewrite\]/gi, '').trim() : ''
    };
}

async function searchGoogleBooks(query) {
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=1`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Error consultando Google Books');
    const json = await res.json();
    const info = json?.items?.[0]?.volumeInfo;
    if (!info) return null;

    const thumb = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '';
    const secureThumb = thumb.replace(/^http:\/\//i, 'https://');

    return {
        title: info.title || query,
        author: Array.isArray(info.authors) ? info.authors.join(', ') : '',
        genres: Array.isArray(info.categories) ? info.categories.slice(0, 4) : [],
        totalProgress: info.pageCount || '',
        coverUrl: secureThumb,
        synopsis: info.description || ''
    };
}

async function searchTVMaze(query) {
    const url = `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(query)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const show = await res.json();
    if (!show || !show.name) return null;

    const coverUrl = show.image?.original || show.image?.medium || '';
    const secureCover = coverUrl.replace(/^http:\/\//i, 'https://');

    return {
        title: show.name,
        author: show.network?.name || show.webChannel?.name || '',
        genres: Array.isArray(show.genres) ? show.genres.slice(0, 5) : [],
        totalProgress: '',
        coverUrl: secureCover,
        synopsis: stripHtml(show.summary || '')
    };
}

export async function lookupItemMetadata() {
    const titleInput = document.getElementById('field-title');
    const categorySelect = document.getElementById('field-category');
    const btn = document.getElementById('lookup-metadata-btn');

    const query = titleInput?.value?.trim() || '';
    if (!query) {
        showToast('Escribe primero el título de la obra para buscar su ficha.', 'info');
        titleInput?.focus();
        return;
    }

    const category = categorySelect?.value || 'manga';
    const originalHtml = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class="w-3.5 h-3.5 border-2 border-brand-300 border-t-transparent rounded-full animate-spin"></span> Buscando...`;
    }

    try {
        let result = null;
        if (category === 'anime' || category === 'manga' || category === 'manhwa' || category === 'manhua') {
            result = await searchJikan(query, category);
        } else if (category === 'libro' || category === 'novela_ligera') {
            result = await searchGoogleBooks(query);
        } else {
            result = await searchTVMaze(query);
        }

        if (!result) {
            showToast('No se encontraron resultados automáticos para ese título.', 'info');
            return;
        }

        if (result.author && !document.getElementById('field-author').value.trim()) {
            document.getElementById('field-author').value = result.author;
        }
        if (Array.isArray(result.genres) && result.genres.length > 0 && !document.getElementById('field-genres').value.trim()) {
            document.getElementById('field-genres').value = result.genres.join(', ');
        }
        if (result.totalProgress && !document.getElementById('field-total').value) {
            document.getElementById('field-total').value = result.totalProgress;
        }
        if (result.coverUrl && !document.getElementById('field-cover').value.trim()) {
            document.getElementById('field-cover').value = result.coverUrl;
            window.previewCoverUrl(result.coverUrl);
        }
        if (result.synopsis && !document.getElementById('field-synopsis').value.trim()) {
            document.getElementById('field-synopsis').value = result.synopsis;
        }

        showToast('Ficha autocompletada (puedes ajustar cualquier campo)', 'success');
    } catch (err) {
        console.warn('Error en búsqueda de metadatos:', err);
        showToast('No se pudo consultar la API externa en este momento.', 'error');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = originalHtml || 'Buscar ficha';
            if (window.lucide) window.lucide.createIcons();
        }
    }
}
