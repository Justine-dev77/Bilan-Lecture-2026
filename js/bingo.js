'use strict';

(() => {
    const YEAR = 2026;
    const EDIT_MODE = ['localhost', '127.0.0.1', '[::1]']
        .includes(window.location.hostname);
    const STORAGE_KEY = 'velvet-reading-bingo-2026-v1';
    const CASES = [
        ['coup-de-coeur', 'Un coup de cœur'],
        ['book-boyfriend', 'Un book boyfriend inoubliable'],
        ['pleurer', 'Un livre qui m’a fait pleurer'],
        ['stalker', 'Un stalker'],
        ['masques', 'Des hommes masqués'],
        ['saga', 'Une saga terminée'],
        ['deteste', 'Un livre que j’ai détesté'],
        ['500-pages', 'Plus de 500 pages', 'long'],
        ['decouverte', 'Une découverte d’auteur'],
        ['relire', 'Un livre à relire'],
        ['fin', 'Une fin inattendue'],
        ['interdite', 'Une romance interdite'],
        ['morally-black', 'Un personnage moralement noir'],
        ['rapide', 'Un livre dévoré rapidement'],
        ['mafia', 'Un univers mafieux'],
        ['deception', 'Une déception littéraire'],
        ['why-choose', 'Un Why Choose'],
        ['couverture', 'Une couverture sublime'],
        ['bouleversee', 'Un livre qui m’a bouleversée'],
        ['auteur', 'Un auteur favori', 'author'],
        ['spicy', 'Un livre très spicy'],
        ['serial-killer', 'Un tueur en série'],
        ['dnf', 'Un livre abandonné', 'dnf'],
        ['surprise', 'Une belle surprise'],
        ['meilleure', 'Ma meilleure lecture de l’année']
    ].map(([id, label, filter]) => ({id, label, filter}));
    const maxBooks = cell => ['book-boyfriend', 'meilleure'].includes(cell.id) ? 4 : 1;
    const allowsTooMany = cell => ['morally-black', 'book-boyfriend'].includes(cell.id);
    const TOO_MANY = 'TROP ♡';
    const asList = value => Array.isArray(value) ? value : value ? [value] : [];
    const tooMany = value => value?.kind === 'custom' && value.name === TOO_MANY;
    const normalize = value => String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const make = (tag, cls, text) => {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    };
    const allowed = (cell, book) => {
        if (cell.filter === 'dnf') return book.rating === null;
        if (cell.filter === 'long') return book.rating !== null && book.pages > 500;
        return book.rating !== null;
    };
    const safeCover = value => {
        if (!value) return null;
        try {
            const url = new URL(value, document.baseURI);
            return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
        } catch {
            return null;
        }
    };
    const makeCover = book => {
        const cover = make('span', 'bingo-stamp');
        cover.title = book.title;
        cover.append(make('span', '', book.title));
        const source = safeCover(book.cover);
        if (source) {
            const img = make('img');
            img.alt = 'Couverture de ' + book.title;
            img.loading = 'lazy';
            img.decoding = 'async';
            img.referrerPolicy = 'no-referrer';
            img.addEventListener('error', () => img.remove(), {once: true});
            img.src = source;
            cover.append(img);
        }
        return cover;
    };
    const makeAuthorStamp = author => {
        const stamp = make('span', 'bingo-stamp bingo-author-stamp');
        stamp.append(make('span', 'bingo-author-heart', '♥'), make('span', 'bingo-author-name', author.title));
        return stamp;
    };

    const makeTooManyStamp = () => {
        const stamp = make('span', 'bingo-stamp bingo-too-many-stamp');
        const heart = make('span', 'bingo-too-many-heart', '♡');
        heart.setAttribute('aria-hidden', 'true');
        stamp.append(make('span', 'bingo-too-many-label', 'TROP'), heart);
        return stamp;
    };

    function download(blob, filename) {
        const url = URL.createObjectURL(blob);
        const link = make('a');
        link.href = url;
        link.download = filename;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function loadCover(url) {
        return new Promise(resolve => {
            if (!url) return resolve(null);
            const img = new Image();
            let settled = false;
            const finish = value => {
                if (!settled) {
                    settled = true;
                    clearTimeout(timer);
                    resolve(value);
                }
            };
            const timer = setTimeout(() => finish(null), 8000);
            img.crossOrigin = 'anonymous';
            img.referrerPolicy = 'no-referrer';
            img.onload = () => finish(img);
            img.onerror = () => finish(null);
            img.src = url;
        });
    }

    // Export sans dépendance : les couvertures doivent autoriser leur lecture par Canvas.
    async function exportPoster(assigned) {
        const unique = [...new Set(Object.values(assigned).flatMap(asList).filter(b => b && b.kind !== 'author' && b.kind !== 'custom').map(b => safeCover(b.cover)).filter(Boolean))];
        const fetched = new Map(await Promise.all(unique.map(async url => [url, await loadCover(url)])));
        const canvas = make('canvas');
        canvas.width = 1448;
        canvas.height = 2048;
        const c = canvas.getContext('2d');
        if (!c) throw Error('Canvas indisponible');
        const W = canvas.width, H = canvas.height, ink = '#2c2525', wine = '#702239', paper = '#faf6ef';
        const rect = (x, y, w, h, r, fill, stroke, line = 1) => {
            c.beginPath();
            c.roundRect(x, y, w, h, r);
            if (fill) {
                c.fillStyle = fill;
                c.fill();
            }
            if (stroke) {
                c.strokeStyle = stroke;
                c.lineWidth = line;
                c.stroke();
            }
        };

        function text(str, x, y, size, color = ink, font = 'Georgia', weight = '400') {
            c.font = weight + ' ' + size + 'px ' + font;
            c.fillStyle = color;
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText(str, x, y);
        }

        function lines(str, width, size, font = 'Georgia', weight = '700', max = 4) {
            c.font = weight + ' ' + size + 'px ' + font;
            const result = [];
            let current = '';
            for (const word of str.split(/\s+/)) {
                if (current && c.measureText(current + ' ' + word).width > width) {
                    result.push(current);
                    current = word;
                } else current = (current ? current + ' ' : '') + word;
            }
            if (current) result.push(current);
            if (result.length > max) {
                result.length = max;
                let last = result[max - 1];
                while (c.measureText(last + '…').width > width && last.length) last = last.slice(0, -1);
                result[max - 1] = last + '…';
            }
            return result;
        }

        const textBlock = (ls, x, y, size, step, color, font = 'Georgia', weight = '700') => ls.forEach((s, i) => text(s, x, y + i * step, size, color, font, weight));
        c.fillStyle = paper;
        c.fillRect(0, 0, W, H);
        rect(38, 38, W - 76, H - 76, 35, null, wine, 3);
        rect(51, 51, W - 102, H - 102, 28, null, '#b995a0', 1.8);
        text('D É F I   L E C T U R E   ·   2 0 2 6', W / 2, 135, 27, wine, 'Arial', '600');
        text('My Reading', W / 2, 240, 100, ink, 'Georgia', '700');
        text('BINGO', W / 2, 345, 65, wine, 'Georgia', '700');
        text('♥', W / 2, 420, 38, wine);
        c.strokeStyle = '#b995a0';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(420, 420);
        c.lineTo(675, 420);
        c.moveTo(773, 420);
        c.lineTo(1028, 420);
        c.stroke();
        const x0 = 98, y0 = 480, w = 242, h = 242, gap = 10;
        let unavailable = 0;
        CASES.forEach((cell, i) => {
            const x = x0 + (i % 5) * (w + gap), y = y0 + Math.floor(i / 5) * (h + gap), dark = i === 12;
            const color = dark ? '#fff9f4' : ink, choice = assigned[cell.id];
            const selected = asList(choice), book = selected[0];
            rect(x, y, w, h, 10, dark ? wine : i % 2 ? '#faf0ec' : '#f0e2e4', '#b995a0', 2);
            if (book?.kind === 'custom') {
                rect(x+45, y+28, w-90, 120, 10, '#faf6ef', wine, 3);
                text('TROP', x+w/2, y+68, 32, wine, 'Arial', '700');
                text('♡', x+w/2, y+113, 42, wine, 'Arial', '600');
                const lab=lines(cell.label,w-22,22,'Arial','600',3);
                textBlock(lab,x+w/2,y+170,22,23,color,'Arial','600');
            } else if (selected.length > 1) {
                const rows=selected.length>2?2:1, maxW=rows===2?78:95, maxH=rows===2?69:137;
                selected.forEach((b,j)=>{
                    const row=Math.floor(j/2), col=j%2;
                    const center=x+w/2+(selected.length===3&&j===2?0:(col===0?-1:1)*(maxW+8)/2);
                    const top=y+7+row*(maxH+5), pic=fetched.get(safeCover(b.cover));
                    if(pic && pic.naturalWidth && pic.naturalHeight){
                        const scale=Math.min(maxW/pic.naturalWidth,maxH/pic.naturalHeight);
                        const iw=pic.naturalWidth*scale,ih=pic.naturalHeight*scale;
                        c.drawImage(pic,center-iw/2,top+(maxH-ih)/2,iw,ih);
                    }else{
                        unavailable++;
                        rect(center-maxW/2,top,maxW,maxH,4,'#e2cbd0');
                        const size=rows===2?11:13, title=lines(b.title,maxW-8,size,'Arial','700',rows===2?4:6);
                        textBlock(title,center,top+maxH/2-(title.length-1)*(size+2)/2,size,size+2,wine,'Arial');
                    }
                });
                const lab=lines(cell.label,w-22,22,'Arial','600',3);
                textBlock(lab,x+w/2,y+166,22,23,color,'Arial','600');
            } else if (book?.kind === 'author') {
                rect(x + 20, y + 26, w - 40, 132, 12, '#f9eee9', wine, 2);
                rect(x + 25, y + 31, w - 50, 122, 9, null, '#b995a0', 1);
                text('♥', x + w / 2, y + 49, 23, wine, 'Arial', '700');
                const name = lines(book.title, w - 58, 23, 'Georgia', '700', 3);
                textBlock(name, x + w / 2, y + 98 - (name.length - 1) * 12, 23, 24, wine);
                const lab = lines(cell.label, w - 22, 22, 'Georgia', '700', 3);
                textBlock(lab, x + w / 2, y + 176, 22, 23, color);
            } else if (book) {
                const pic = fetched.get(safeCover(book.cover)), maxW = 106, maxH = 137;
                if (pic && pic.naturalWidth && pic.naturalHeight) {
                    const scale = Math.min(maxW / pic.naturalWidth, maxH / pic.naturalHeight),
                        iw = pic.naturalWidth * scale, ih = pic.naturalHeight * scale;
                    c.drawImage(pic, x + w / 2 - iw / 2, y + 8 + (maxH - ih) / 2, iw, ih);
                } else {
                    unavailable++;
                    rect(x + w / 2 - maxW / 2, y + 8, maxW, maxH, 5, '#e2cbd0');
                    const title = lines(book.title, maxW - 12, 14, 'Arial', '700', 6);
                    textBlock(title, x + w / 2, y + 8 + maxH / 2 - (title.length - 1) * 8, 14, 16, wine, 'Arial');
                }
                const lab = lines(cell.label, w - 22, 22, 'Georgia', '700', 3);
                textBlock(lab, x + w / 2, y + 151, 22, 23, color);
                // The challenge remains fully legible; a title is also embedded in the cover or fallback.
            } else {
                const lab = lines(cell.label, w - 32, 29, 'Georgia', '700', 4);
                textBlock(lab, x + w / 2, y + h / 2 - (lab.length - 1) * 17, 29, 34, color);
            }
            rect(x + w - 28, y + h - 28, 19, 19, 4, book ? (dark ? paper : wine) : null, dark ? paper : wine, 1.8);
            if (book) text('✓', x + w - 18.5, y + h - 18.3, 17, dark ? wine : paper, 'Arial', '700');
        });
        text('365 jours de découvertes et d’obsessions littéraires', W / 2, 1800, 26, '#775c66', 'Arial');
        text('Mes cases validées : ' + Object.keys(assigned).length + ' / 25', W / 2, 1857, 35, wine, 'Georgia', '700');
        text('Justine’s Reading Memories · 2026', W / 2, 1950, 26, '#775c66', 'Georgia');
        const blob = await new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(Error('Impossible de créer le PNG.')), 'image/png'));
        download(blob, 'My-Reading-Bingo-2026.png');
        return unavailable;
    }

    window.initReadingBingo = async function (books) {
        const $ = id => document.getElementById(id);
        const byTitle = new Map(books.map(b => [b.title, b]));
        const authors = new Map();
        for (const book of books) {
            const name = String(book.author || '').trim();
            if (book.rating == null || !name) continue;
            const key = normalize(name);
            if (!authors.has(key)) authors.set(key, {kind: 'author', title: name, count: 0});
            authors.get(key).count++;
        }
        const getChoice = (cell, value) => cell.filter === 'author'
            ? authors.get(normalize(value?.kind === 'author' ? value.name : byTitle.get(value)?.author || value))
            : byTitle.get(value);
        const getChoices = (cell, value) => {
            if (allowsTooMany(cell) && tooMany(value)) return [{kind: 'custom', title: TOO_MANY}];
            if (cell.filter === 'author') {
                const author = getChoice(cell, value);
                return author ? [author] : [];
            }
            return [...new Set(asList(value).filter(title => typeof title === 'string'))]
                .map(title => byTitle.get(title)).filter(book => book && allowed(cell, book))
                .slice(0, maxBooks(cell));
        };
        const grid = $('bingo-grid'), dialog = $('bingo-picker'), query = $('bingo-search'),
            message = $('bingo-message');
        if (!grid || !dialog) return;
        if (!EDIT_MODE) {
            $('bingo-save').hidden = true;
            document.querySelector('.bingo-hint')
                ?.setAttribute('hidden', '');
        }

        function validate(raw) {
            const out = {};
            if (!raw || raw.year !== YEAR || !raw.assignments || typeof raw.assignments !== 'object') return out;
            for (const cell of CASES) {
                const value = raw.assignments[cell.id], choices = getChoices(cell, value);
                if (!choices.length) continue;
                if (choices[0].kind === 'custom') out[cell.id] = {kind: 'custom', name: TOO_MANY};
                else if (cell.filter === 'author') out[cell.id] = {kind: 'author', name: choices[0].title};
                else out[cell.id] = maxBooks(cell)>1 ? choices.map(book=>book.title) : choices[0].title;
            }
            return out;
        }

        let published = {};
        try {
            const response = await fetch('./data/bingo.json', {cache: 'no-cache'});
            if (response.ok) published = validate(await response.json());
        } catch { /* The bingo can start empty even without a config. */
        }
        let assignments = {...published};
        try {
            const raw = EDIT_MODE
                ? localStorage.getItem(STORAGE_KEY)
                : null;
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.year === YEAR) assignments = validate(parsed);
            }
        } catch {
            message.textContent = 'Sauvegarde locale indisponible. Exporte tes choix pour les conserver.';
        }
        let active = null, trigger = null;
        const finishButton = make('button', 'bingo-btn', 'Terminer');
        finishButton.type = 'button';
        finishButton.hidden = true;
        if (EDIT_MODE) {
            $('bingo-remove').parentElement.append(finishButton);
            finishButton.addEventListener('click', () => {dialog.close();focusCell();});
        }
        const payload = () => ({year: YEAR, assignments: {...assignments}});

        function persist() {
            if (!EDIT_MODE) return;
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(payload()));
            } catch {
                message.textContent = 'Le navigateur n’a pas pu sauvegarder tes choix. Exporte le JSON pour les conserver.';
            }
        }

        function draw() {
            const count = Object.keys(assignments).length;
            $('bingo-progress').textContent = count + ' / 25 cases validées';
            $('bingo-board-count').textContent = 'Mes cases validées : ' + count + ' / 25';
            grid.replaceChildren(...CASES.map(cell => {
                const choices = getChoices(cell, assignments[cell.id]), b = choices[0];
                const multi = choices.length > 1;
                const btn = make('button', 'bingo-cell' + (b ? ' is-filled' : '') + (multi ? ' is-multiple' : ''));
                btn.type = 'button';
                btn.dataset.cell = cell.id;
                btn.setAttribute('aria-label', cell.label + (b ? ' — ' + choices.map(item=>item.title).join(' · ') : '') + (EDIT_MODE ? ' — choisir ou modifier' : ''));
                if (multi) {
                    const stamps=make('span','bingo-multi-stamps'+(choices.length===2?' bingo-two-stamps':''));
                    choices.forEach(book=>stamps.append(makeCover(book)));
                    btn.append(stamps);
                    btn.title=choices.map(book=>book.title).join(' • ');
                } else if(b) btn.append(b.kind==='author'?makeAuthorStamp(b):b.kind==='custom'?makeTooManyStamp():makeCover(b));
                btn.append(make('span', 'bingo-label', cell.label));
                if (b && !multi && b.kind !== 'author' && b.kind !== 'custom') btn.append(make('span', 'bingo-book-name', b.title));
                const check = make('span', 'bingo-tick', b ? '✓' : '');
                check.setAttribute('aria-hidden', 'true');
                btn.append(check);
                if (EDIT_MODE) {
                    btn.addEventListener('click', () => open(cell, btn));
                } else {
                    btn.disabled = true;
                }
                return btn;
            }));
        }

        function options() {
            if (!EDIT_MODE || !active) return;
            const q = normalize(query.value.trim());
            if (active.filter === 'author') {
                const list = [...authors.values()].filter(a => normalize(a.title).includes(q))
                    .sort((a, b) => a.title.localeCompare(b.title, 'fr'));
                $('bingo-options').replaceChildren(...list.map(a => {
                    const btn = make('button', 'bingo-option');
                    btn.type = 'button';
                    btn.setAttribute('aria-pressed', String(getChoice(active, assignments[active.id]) === a));
                    const copy = make('span', 'bingo-option-content');
                    copy.append(make('b', '', a.title), make('small', '', a.count + ' livre' + (a.count > 1 ? 's' : '') + ' terminé' + (a.count > 1 ? 's' : '') + ' en 2026'));
                    btn.append(copy);
                    btn.addEventListener('click', () => {
                        if (!EDIT_MODE) return;
                        assignments[active.id] = {kind: 'author', name: a.title};
                        persist();
                        dialog.close();
                        draw();
                        focusCell();
                    });
                    return btn;
                }));
                if (!list.length) $('bingo-options').append(make('p', 'bingo-picker-note', 'Aucun auteur correspondant.'));
                return;
            }
            const limit=maxBooks(active), multi=limit>1;
            const selected=getChoices(active,assignments[active.id]).filter(b=>b.kind!=='custom').map(b=>b.title);
            const list = books.filter(b => allowed(active, b) && normalize(b.title + ' ' + (b.author || '')).includes(q))
                .sort((a, b) => a.title.localeCompare(b.title, 'fr'));
            const choices=list.map(b => {
                const btn = make('button', 'bingo-option');
                btn.type = 'button';
                const chosen=selected.includes(b.title);
                btn.setAttribute('aria-pressed', String(chosen));
                btn.disabled=multi && selected.length>=limit && !chosen;
                const copy = make('span', 'bingo-option-content');
                copy.append(make('b', '', b.title), make('small', '', (b.author || '') + ' · ' + b.pages + ' p. · ' + (b.rating === null ? 'DNF' : b.rating + '/5') + (b.favorite ? ' ♥' : '')));
                btn.append(makeCover(b), copy);
                btn.addEventListener('click', () => {
                    if(!EDIT_MODE)return;
                    if(multi){
                        const current=getChoices(active,assignments[active.id]).filter(book=>book.kind!=='custom').map(book=>book.title);
                        const next=current.includes(b.title)?current.filter(title=>title!==b.title):current.length<limit?[...current,b.title]:current;
                        if(next.length)assignments[active.id]=next;
                        else delete assignments[active.id];
                        persist();draw();
                        const listNode=$('bingo-options'), scroll=listNode.scrollTop;
                        options();listNode.scrollTop=scroll;
                        return;
                    }
                    assignments[active.id] = b.title;
                    persist();dialog.close();draw();focusCell();
                });
                return btn;
            });
            if(allowsTooMany(active) && (!q || normalize(TOO_MANY).includes(q))){
                const custom=make('button','bingo-option bingo-custom-option');
                custom.type='button';
                custom.setAttribute('aria-pressed',String(tooMany(assignments[active.id])));
                const copy=make('span','bingo-option-content');
                copy.append(make('b','',TOO_MANY),make('small','','Impossible de choisir !'));
                custom.append(makeTooManyStamp(),copy);
                custom.addEventListener('click',()=>{
                    if(!EDIT_MODE)return;
                    assignments[active.id]={kind:'custom',name:TOO_MANY};
                    persist();dialog.close();draw();focusCell();
                });
                choices.unshift(custom);
            }
            $('bingo-options').replaceChildren(...choices);
            $('bingo-remove').disabled=!assignments[active.id];
            if(multi)$('bingo-picker-note').textContent=selected.length+' / '+limit+' livres sélectionnés. Clique pour ajouter ou retirer, puis sur Terminer.'+(allowsTooMany(active)?' Ou choisis « TROP ♡ ».':'');
            if(!choices.length)$('bingo-options').append(make('p','bingo-picker-note','Aucune lecture correspondante.'));
        }

        function focusCell() {
            if (active) grid.querySelector('[data-cell="' + active.id + '"]')?.focus({preventScroll: true});
        }

        function open(cell, btn) {
            if (!EDIT_MODE) return;
            active = cell;
            trigger = btn;
            query.value = '';
            $('bingo-picker-title').textContent = cell.label;
            const authorMode = cell.filter === 'author';
            const multi = maxBooks(cell)>1;
            finishButton.hidden = !multi;
            dialog.querySelector('.bingo-dialog-kicker').textContent = authorMode ? 'Choisir un auteur' : multi ? 'Choisir jusqu’à 4 livres' : 'Choisir un livre';
            dialog.querySelector('.bingo-search-label').textContent = authorMode ? 'Rechercher un auteur lu en 2026' : 'Rechercher parmi mes lectures 2026';
            query.placeholder = authorMode ? 'Nom de l’auteur…' : 'Titre ou auteur…';
            $('bingo-remove').textContent = authorMode ? 'Retirer l’auteur de cette case' : 'Vider cette case';
            $('bingo-remove').disabled = !assignments[cell.id];
            $('bingo-picker-note').textContent = authorMode ? 'Choisis ton auteur ou ton autrice parmi tes lectures terminées.' : cell.filter === 'dnf' ? 'Seuls les livres abandonnés sont proposés.' : cell.filter === 'long' ? 'Seuls les livres terminés de plus de 500 pages sont proposés.' : 'Choisis parmi tes livres terminés en 2026.';
            if (cell.id==='morally-black') $('bingo-picker-note').textContent = 'Choisis un livre ou le tampon personnalisé « TROP ♡ ».';
            options();
            dialog.showModal();
            query.focus();
        }

        query.addEventListener('input', options);
        $('bingo-close').addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => {
            if (trigger?.isConnected) trigger.focus({preventScroll: true});
        });
        $('bingo-remove').addEventListener('click', () => {
            if (!EDIT_MODE || !active) return;
            delete assignments[active.id];
            persist();
            dialog.close();
            draw();
            focusCell();
        });
        $('bingo-save').addEventListener('click', () => {
            if (!EDIT_MODE) return;
            download(new Blob([JSON.stringify(payload(), null, 2) + '\n'], {type: 'application/json'}), 'bingo.json');
            message.textContent = 'Choix exportés. Pour les publier sur ton site Git, remplace data/bingo.json par ce fichier.';
        });
        $('bingo-print').addEventListener('click', () => window.print());
        $('bingo-export').addEventListener('click', async () => {
            const button = $('bingo-export');
            button.disabled = true;
            message.textContent = 'Préparation de ton bingo…';
            try {
                const snapshot = Object.fromEntries(CASES.map(cell => [cell.id, getChoices(cell, assignments[cell.id])]).filter(([, choices]) => choices.length));
                const missing = await exportPoster(snapshot);
                message.textContent = missing ? ('Image créée. ' + missing + ' couverture(s) distante(s) non exportable(s) : elles ont été remplacées par leur titre. Pour conserver leur rendu à l’écran, utilise Imprimer / PDF.') : 'Ton bingo est prêt !';
            } catch (err) {
                console.error(err);
                message.textContent = 'Export PNG impossible. Essaie Imprimer / PDF.';
            } finally {
                button.disabled = false;
            }
        });
        draw();
    };
})();
