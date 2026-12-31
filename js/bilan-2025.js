'use strict';
(async () => {
    const $ = id => document.getElementById(id);
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const fmt = n => new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(n);
    const sum = books => books.reduce((total,b)=>total+b.pages,0);
    const date = value => new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'));
    const monthName = value => new Intl.DateTimeFormat('fr-FR',{month:'long',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'));
    const cover = b => '<span class="cover-wrap"><span class="cover-fallback" aria-hidden="true">♧</span><img src="'+esc(b.cover)+'" alt="Couverture de '+esc(b.title)+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.hidden=true;this.style.display=\'none\'"></span>';
    try {
        const response = await fetch('data/books-2025.json');
        if(!response.ok) throw Error('Fichier introuvable');
        const {books} = await response.json();
        if(!Array.isArray(books)||!books.length) throw Error('Aucune lecture enregistrée');
        books.sort((a,b)=>a.endDate.localeCompare(b.endDate));
        const favorites = books.filter(b=>b.favorite);
        const stats = [[books.length,'Livres terminés'],[fmt(sum(books)),'Pages lues'],[fmt(books.reduce((n,b)=>n+b.rating,0)/books.length)+'/5','Note moyenne'],[favorites.length+' ♡','Coups de cœur']];
        $('archive-stats').innerHTML = stats.map(([n,label])=>`<div class="hero-stat"><strong>${esc(n)}</strong><span>${esc(label)}</span></div>`).join('');
        $('archive-favorites').innerHTML = favorites.map(b=>`<article class="fav">${cover(b)}<div class="fav-content"><span class="heart" aria-label="Coup de cœur">🩷</span><h3>${esc(b.title)}</h3><div class="author">${esc(b.author)}</div><small>${fmt(b.rating)}/5 · ${b.pages} pages · ${date(b.endDate)}</small></div></article>`).join('');
        const groups = new Map();
        for(const b of books){const key=b.endDate.slice(0,7);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(b);}
        $('archive-months').innerHTML = [...groups.values()].map(items=>{
            const month=monthName(items[0].endDate);
            return `<article class="month"><header class="month-header"><h3>${esc(month.charAt(0).toUpperCase()+month.slice(1))}</h3><small>${items.length} livre${items.length>1?'s':''} · ${fmt(sum(items))} p.</small></header>${items.map(b=>`<div class="book">${cover(b)}<div class="book-main"><div class="book-title">${esc(b.title)}</div><div class="book-meta">${esc(b.author)} · ${b.pages} pages · ${esc(b.format)}</div><div class="book-meta">Terminé le ${date(b.endDate)}</div></div><div class="book-rating">${fmt(b.rating)}/5${b.favorite?' ♡':''}<small aria-hidden="true">${'★'.repeat(Math.floor(b.rating))}${b.rating%1?'½':''}</small></div></div>`).join('')}</article>`;
        }).join('');
        await window.initReadingBingo2025(books);
    } catch (error) {
        console.error(error);
        $('archive-error').textContent = 'Impossible de charger le bilan 2025. Ouvre la page depuis PhpStorm ou GitHub Pages.';
    }
})();
