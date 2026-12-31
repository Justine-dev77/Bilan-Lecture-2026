'use strict';

// Charge le JSON depuis le dossier du site (compatible GitHub Pages).
async function init() {
    const response = await fetch('./data/books.json');
    if (!response.ok) throw new Error('Impossible de charger les données du bilan.');
    const data = await response.json();

    const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    const abbr = ['Jan.', 'Fév.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
    // Les données du bilan sont dans data/books.json.
    const {books, current} = data;
    const bookInfo = Object.fromEntries([...books, ...current].map(book => [book.title, book]));
    const finished = books.filter(b => b.rating !== null), dnfs = books.filter(b => b.rating === null),
        favs = finished.filter(b => b.favorite);
    const sum = list => list.reduce((s, b) => s + b.pages, 0),
        avg = list => list.length ? list.reduce((s, b) => s + b.rating, 0) / list.length : 0;
    const fmt = (n, d = 0) => n.toLocaleString('fr-FR', {maximumFractionDigits: d, minimumFractionDigits: 0});
    const $ = id => document.getElementById(id);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
    const coverHtml = title => {
        const info = bookInfo[title];
        return `<span class="cover-wrap"><span class="cover-fallback" aria-hidden="true">♧</span>${info ? '<img src="' + esc(info.cover) + '" alt="Couverture de ' + esc(title) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.hidden=true;this.style.display=\'none\'">' : ''}</span>`
    };
    const stat = (number, label) => `<div class="hero-stat"><strong>${number}</strong><span>${label}</span></div>`;
    $('hero-stats').innerHTML = [stat(finished.length, 'Livres terminés'), stat(fmt(sum(books)), 'Pages comptabilisées'), stat(fmt(avg(finished), 2) + '/5', 'Note moyenne'), stat(favs.length + ' ♡', 'Coups de cœur')].join('');
    const paper = finished.filter(b => b.format !== 'Ebook').length, ebooks = finished.length - paper;
    const mini = (label, value, detail) => `<article class="mini"><p class="label">${label}</p><strong>${value}</strong><small>${detail}</small></article>`;
    $('secondary').innerHTML = [
        mini('Livres papier', paper, ['Broché', 'Relié', 'Poche'].map(format => {
            const n = finished.filter(b => b.format === format).length;
            return n + ' ' + format.toLowerCase() + (n === 1 ? '' : 's')
        }).join(' · ')),
        mini('Ebooks', ebooks, fmt(ebooks / finished.length * 100, 1) + ' % des livres terminés'),
        mini('Pages des livres terminés', fmt(sum(finished)), 'Hors DNF'),
        mini('Abandon (DNF)', dnfs.length, fmt(sum(dnfs)) + ' pages lues'),
        mini('Livres par mois', fmt(finished.length / 12, 2), 'Moyenne annuelle'),
        mini('Pages par livre', fmt(sum(finished) / finished.length), 'Moyenne des livres terminés'),
        mini('Pages par jour', fmt(sum(books) / 365, 1), 'Réparties sur 365 jours'),
        mini('Lectures en cours', current.length, 'Non comptabilisées')].join('');
    let mode = 'books';
    const monthData = months.map((name, i) => ({
        name,
        books: finished.filter(b => b.month === i + 1).length,
        pages: sum(books.filter(b => b.month === i + 1))
    }));
    const busiest = monthData.reduce((best, m) =>
        m.books > best.books ||
        (m.books === best.books && m.pages > best.pages)
            ? m : best
    );

    const busiestMonths = monthData
        .filter(m => m.books === busiest.books)
        .sort((a, b) => b.pages - a.pages);
    const bestRated = months.map((name, i) => ({
        name,
        items: finished.filter(b => b.month === i + 1)
    })).filter(m => m.items.length).sort((a, b) => avg(b.items) - avg(a.items))[0];

    function drawChart() {
        const max = Math.max(...monthData.map(m => m[mode]));
        const sel = $('month-filter').value;
        $('chart').innerHTML = monthData.map((m, i) => `<button class="bar-btn ${m[mode] === max ? 'record' : ''} ${sel === String(i + 1) ? 'selected' : ''}" data-month="${i + 1}" aria-label="${m.name} : ${fmt(m[mode])} ${mode === 'books' ? (m.books === 1 ? 'livre' : 'livres') : 'pages'} — filtrer les lectures"><span class="value">${fmt(m[mode])}</span><span class="bar" style="height:${m[mode] / max * 75}%"></span><span>${abbr[i]}</span></button>`).join('');
        $('chart-note').textContent = mode === 'books' ? (busiestMonths.length > 1 ? busiestMonths.map(m => m.name).join(' et ') + ' : ' + busiest.books + ' livres terminés chacun. ' + busiest.name + ' arrive en tête en nombre de pages.' : busiest.name + ' : le mois le plus productif, avec ' + busiest.books + ' livres terminés.') + ' Sélectionne un mois pour voir ses lectures.' : (dnfs.length === 1 ? months[dnfs[0].month - 1] + ' inclut les ' + fmt(dnfs[0].pages) + ' pages du DNF. ' : dnfs.length ? fmt(sum(dnfs)) + ' pages de DNF incluses. ' : '') + 'Sélectionne un mois pour voir ses lectures.';
        $('mode-books').classList.toggle('active', mode === 'books');
        $('mode-books').setAttribute('aria-pressed', mode === 'books');
        $('mode-pages').classList.toggle('active', mode === 'pages');
        $('mode-pages').setAttribute('aria-pressed', mode === 'pages');
        $('chart').querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
            $('month-filter').value = $('month-filter').value === btn.dataset.month ? '' : btn.dataset.month;
            render();
            document.getElementById('lectures').scrollIntoView()
        }));
    }

    $('mode-books').addEventListener('click', () => {
        mode = 'books';
        drawChart()
    });
    $('mode-pages').addEventListener('click', () => {
        mode = 'pages';
        drawChart()
    });
    const ratings = [5, 4.5, 4, 3.5, 3, 2];
    const counts = ratings.map(r => finished.filter(b => b.rating === r).length);
    $('rating-avg').textContent = fmt(avg(finished), 2) + ' / 5';
    $('ratings').innerHTML = ratings.map((r, i) => `<div class="rating-row"><span>${fmt(r, 1)}/5</span><div class="rating-track"><div class="rating-fill" style="width:${counts[i] / Math.max(...counts) * 100}%"></div></div><span>${counts[i]}</span></div>`).join('');
    $('insight').innerHTML = `<b>${fmt(finished.filter(b => b.rating >= 4).length / finished.length * 100, 1)} %</b> de mes lectures ont obtenu au moins 4/5.`;
    $('fav-count').textContent = favs.length + ' livres · 5/5';
    $('favorites').innerHTML = favs.map(b => `<article class="fav">${coverHtml(b.title)}<div class="fav-content"><span class="heart" aria-label="Coup de cœur">🩷</span><h3>${esc(b.title)}</h3><div class="author">${esc(bookInfo[b.title]?.author || '')}</div><small>${months[b.month - 1]} · ${b.pages} pages</small></div></article>`).join('');
    $('month-filter').insertAdjacentHTML('beforeend', months.map((m, i) => `<option value="${i + 1}">${m}</option>`).join(''));
    const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const monthlyGrid = $('months');

    function layoutMasonry() {
        const cards = [...monthlyGrid.querySelectorAll('.month')];

        monthlyGrid.classList.remove('masonry-active');
        monthlyGrid.classList.toggle(
            'single-month',
            cards.length === 1
        );

        for (const card of cards) {
            card.style.gridColumn = '';
            card.style.gridRow = '';
        }
    }

    let lastMasonryWidth = -1, masonryFrame = 0;

    function scheduleMasonry() {
        cancelAnimationFrame(masonryFrame);
        masonryFrame = requestAnimationFrame(layoutMasonry);
    }

    if ('ResizeObserver' in window) {
        new ResizeObserver(entries => {
            const w = entries[0].contentRect.width;
            if (Math.abs(w - lastMasonryWidth) > 0.5) {
                lastMasonryWidth = w;
                scheduleMasonry();
            }
        }).observe(monthlyGrid);
    } else window.addEventListener('resize', scheduleMasonry);
    if (document.fonts?.ready) document.fonts.ready.then(scheduleMasonry);

    function render() {
        const q = normalize($('search').value.trim()), month = $('month-filter').value, note = $('rating-filter').value,
            format = $('format-filter').value;
        const visible = books.filter(b => (!q || normalize(b.title).includes(q)) && (!month || String(b.month) === month) && (!note || (note === 'fav' ? b.favorite : note === 'dnf' ? b.rating === null : b.rating === Number(note))) && (!format || (format === 'ebook' ? b.format === 'Ebook' : b.format !== 'Ebook')));
        const f = visible.filter(b => b.rating !== null), d = visible.length - f.length;
        $('list-info').textContent = fmt(f.length) + ' livre' + (f.length === 1 ? ' terminé' : 's terminés') + (d ? ' · ' + d + ' DNF' : '') + ' · ' + fmt(sum(visible)) + ' pages';
        $('months').innerHTML = months.map((name, i) => {
            const items = visible.filter(b => b.month === i + 1);
            if (!items.length) return '';
            const done = items.filter(b => b.rating !== null);
            const dnf = items.length - done.length;
            return `<article class="month"><header class="month-header"><h3>${name}</h3><small>${done.length} livre${done.length === 1 ? '' : 's'}${dnf ? ' + DNF' : ''} · ${fmt(sum(items))} p.${done.length ? '<br>Note : ' + fmt(avg(done), 2) + '/5' : ''}</small></header>${items.map(b => `<div class="book">${coverHtml(b.title)}<div class="book-main"><div class="book-title">${esc(b.title)}</div><div class="book-meta">${esc(bookInfo[b.title]?.author || '')} · ${b.total ? b.pages + ' / ' + b.total : b.pages} pages · ${b.format}</div></div><div class="book-rating">${b.rating === null ? '<span class="dnf">DNF</span>' : fmt(b.rating, 1) + '/5' + (b.favorite ? ' ♡' : '') + '<small aria-hidden="true">' + '★'.repeat(Math.floor(b.rating)) + (b.rating % 1 ? '½' : '') + '</small>'}</div></div>`).join('')}</article>`;
        }).join('') || '<div class="empty">Aucune lecture ne correspond à ces filtres.</div>';
        layoutMasonry();
        drawChart();
    }

    ['search', 'month-filter', 'rating-filter', 'format-filter'].forEach(id => $(id).addEventListener(id === 'search' ? 'input' : 'change', render));
    $('reset').addEventListener('click', () => {
        ['search', 'month-filter', 'rating-filter', 'format-filter'].forEach(id => $(id).value = '');
        render()
    });
    const longest = [...finished].sort((a, b) => b.pages - a.pages)[0],
        shortest = [...finished].sort((a, b) => a.pages - b.pages)[0];
    const productiveMonthsHTML = busiestMonths.map((m, i) => {
        const line = esc(m.name + ' · ' + m.books + ' livres / ' + fmt(m.pages) + ' p.');
        return i === 0 ? '<strong class="record-leading">' + line + '</strong>' : line;
    }).join('<br>');
    const recordRows = [
        ['Le plus long', esc(longest.title + ' · ' + longest.pages + ' p.')],
        ['Le plus court', esc(shortest.title + ' · ' + shortest.pages + ' p.')],
        [busiestMonths.length > 1 ? 'Mois les plus productifs' : 'Mois le plus productif', productiveMonthsHTML],
        ['Mois le mieux noté', esc(bestRated.name + ' · ' + fmt(avg(bestRated.items), 2) + '/5')],
        ['Saga coup de cœur', esc('Les Somber Jann')],
        ['Autrice incontournable', esc('Cynthia Havendean · 5 coups de cœur')],
        ['Plus grosse déception', esc([...finished].sort((a, b) => a.rating - b.rating)[0].title
            + ' · ' + fmt(Math.min(...finished.map(b => b.rating)), 1) + '/5')]
    ];
    $('records').innerHTML = recordRows.map(([label, valueHTML]) =>
        `<li><span>${esc(label)}</span><span>${valueHTML}</span></li>`
    ).join('');
    $('current-readings').innerHTML = current.map((b, i) => {
        const total = b.pages;
        const known = Number.isFinite(b.pagesRead) && total > 0;
        const read = known ? Math.max(0, Math.min(b.pagesRead, total)) : 0;
        const percent = known ? Math.round(read / total * 100) : 0;

        return `
        <div class="reading">
            <span id="current-cover-${i + 1}">
                ${coverHtml(b.title)}
            </span>

            <div class="reading-info">
                <b>${esc(b.title)}</b>

                <div class="reading-progress-meta">
                    <small>
                        ${b.detail ? esc(b.detail) + ' · ' : ''}
                        ${known ? read + ' / ' : ''}${total} pages
                    </small>
                    ${known ? `<span>${percent}%</span>` : ''}
                </div>

                ${known ? `
                    <progress class="reading-progress"
                              value="${read}"
                              max="${total}"
                              aria-label="Progression de la lecture">
                    </progress>
                ` : ''}
            </div>
        </div>
    `;
    }).join('');
    render();
    if (typeof window.initReadingBingo === 'function') {
        window.initReadingBingo(books).catch(error => {
            console.error(error);
            $('bingo-message').textContent = 'Le bingo n’a pas pu être chargé.';
        });
    }
}

init().catch(error => {
    console.error(error);
    const target = document.getElementById('hero-stats');
    target.textContent = 'Impossible de charger le bilan. Ouvre le site via un serveur web (PhpStorm ou GitHub Pages).';
});
