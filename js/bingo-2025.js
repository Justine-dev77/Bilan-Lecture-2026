'use strict';

(() => {
    const YEAR = 2025;
    // Le site publié est en lecture seule ; seul le serveur local permet l’édition.
    const EDIT_MODE = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
    const STORAGE_KEY = 'velvet-reading-bingo-2025-v1';
    const CASES = [
        ['premier-coup-de-coeur', 'Mon premier coup de cœur'],
        ['book-boyfriend', 'Mon premier book boyfriend'],
        ['deception', 'Ma première déception'],
        ['morally-black', 'Un personnage moralement noir'],
        ['gout-lecture', 'Le livre qui m’a donné goût à la lecture'],
        ['interdite', 'Une romance interdite'],
        ['decouverte', 'Une découverte d’autrice'],
        ['univers', 'Un univers inoubliable'],
        ['meilleure', 'Ma meilleure lecture de 2025']
    ].map(([id, label]) => ({id, label}));
    const normalize = value => String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const make = (tag, cls, text) => {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    };
    const allowed = (cell, book) => book.rating !== null;
    const ALL_AUTHORS = 'Toutes';
    const asList = value => Array.isArray(value) ? value : value ? [value] : [];
    const makeAuthorStamp = () => {
        const stamp = make('span', 'bingo-custom-stamp');
        const heart = make('span', 'bingo-custom-heart', '♡');
        heart.setAttribute('aria-hidden', 'true');
        stamp.append(heart, make('strong', '', ALL_AUTHORS));
        return stamp;
    };
    const safeCover = value => {
        if (!value) return null;
        try {
            const url = new URL(value, document.baseURI);
            return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
        } catch { return null; }
    };
    const makeCover = book => {
        const cover = make('span', 'bingo-stamp');
        cover.append(make('span', '', book.title));
        const source = safeCover(book.cover);
        if (source) {
            const img = make('img');
            img.alt = 'Couverture de ' + book.title;
            img.loading = 'lazy';
            img.decoding = 'async';
            img.referrerPolicy = 'no-referrer';
            img.addEventListener('error', () => img.remove(), {once:true});
            img.src = source;
            cover.append(img);
        }
        return cover;
    };
    function download(blob, filename) {
        const url = URL.createObjectURL(blob);
        const link = make('a');
        link.href = url; link.download = filename;
        document.body.append(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    function loadCover(url) {
        return new Promise(resolve => {
            if (!url) return resolve(null);
            const img = new Image();
            let settled = false;
            const finish = value => { if (!settled) { settled = true; clearTimeout(timer); resolve(value); } };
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
        const unique = [...new Set(Object.values(assigned).flatMap(asList).filter(b => b && typeof b === 'object').map(b => safeCover(b.cover)).filter(Boolean))];
        const fetched = new Map(await Promise.all(unique.map(async url => [url, await loadCover(url)])));
        const canvas = make('canvas');
        canvas.width = 1200; canvas.height = 1560;
        const c = canvas.getContext('2d');
        if (!c) throw Error('Canvas indisponible');
        const W = canvas.width, H = canvas.height, ink = '#2c2525', wine = '#702239', paper = '#faf6ef';
        const rect = (x,y,w,h,r,fill,stroke,line=1) => {
            c.beginPath(); c.roundRect(x,y,w,h,r);
            if (fill) { c.fillStyle=fill; c.fill(); }
            if (stroke) { c.strokeStyle=stroke; c.lineWidth=line; c.stroke(); }
        };
        function text(str,x,y,size,color=ink,font='Georgia',weight='400') {
            c.font=weight+' '+size+'px '+font; c.fillStyle=color; c.textAlign='center'; c.textBaseline='middle'; c.fillText(str,x,y);
        }
        function lines(str,width,size,font='Georgia',weight='700',max=4) {
            c.font=weight+' '+size+'px '+font;
            const result=[]; let current='';
            for(const word of str.split(/\s+/)) {
                if(current && c.measureText(current+' '+word).width>width){result.push(current);current=word;}
                else current=(current?current+' ':'')+word;
            }
            if(current) result.push(current);
            if(result.length>max){result.length=max;let last=result[max-1];while(c.measureText(last+'…').width>width&&last.length)last=last.slice(0,-1);result[max-1]=last+'…';}
            return result;
        }
        const textBlock=(ls,x,y,size,step,color,font='Georgia',weight='700')=>ls.forEach((s,i)=>text(s,x,y+i*step,size,color,font,weight));
        c.fillStyle=paper; c.fillRect(0,0,W,H);
        rect(38,38,W-76,H-76,35,null,wine,3);rect(51,51,W-102,H-102,28,null,'#b995a0',1.8);
        text('MES PREMIERS PAS DE LECTRICE · 2025',W/2,135,23,wine,'Arial','600');
        text('My First Reading',W/2,205,76,ink,'Georgia','700');
        text('BINGO',W/2,295,58,wine,'Georgia','700');
        text('♡',W/2,365,38,wine);
        c.strokeStyle='#b995a0';c.lineWidth=2;c.beginPath();c.moveTo(300,365);c.lineTo(555,365);c.moveTo(645,365);c.lineTo(900,365);c.stroke();
        const x0=90,y0=420,w=330,h=314,gap=15;
        let unavailable=0;
        CASES.forEach((cell,i)=>{
            const x=x0+(i%3)*(w+gap), y=y0+Math.floor(i/3)*(h+gap), dark=i===4;
            const color=dark?'#fff9f4':ink, value=assigned[cell.id];
            const custom=value===ALL_AUTHORS, selected=custom?[]:asList(value);
            const filled=custom || selected.length>0;
            rect(x,y,w,h,10,dark?wine:i%2?'#faf0ec':'#f0e2e4','#b995a0',2);
            if(filled){
                if(custom){
                    rect(x+w/2-91,y+35,182,136,10,'#faf6ef',wine,3);
                    text('♡',x+w/2,y+78,34,wine);
                    text(ALL_AUTHORS,x+w/2,y+125,29,wine,'Arial','600');
                }else {
                    const maxW=selected.length===2?125:135, maxH=178;
                    selected.forEach((book,j)=>{
                        const center=selected.length===2?x+w/2+(j===0?-68:68):x+w/2;
                        const pic=fetched.get(safeCover(book.cover));
                        if(pic && pic.naturalWidth && pic.naturalHeight){
                            const scale=Math.min(maxW/pic.naturalWidth,maxH/pic.naturalHeight), iw=pic.naturalWidth*scale,ih=pic.naturalHeight*scale;
                            c.drawImage(pic,center-iw/2,y+8+(maxH-ih)/2,iw,ih);
                        }else {
                            unavailable++;
                            rect(center-maxW/2,y+8,maxW,maxH,5,'#e2cbd0');
                            const title=lines(book.title,maxW-12,14,'Arial','700',6);
                            textBlock(title,center,y+8+maxH/2-(title.length-1)*8,14,16,wine,'Arial');
                        }
                        const title=lines(book.title,selected.length===2?128:w-40,selected.length===2?15:17,'Arial','400',2);
                        textBlock(title,center,y+274,selected.length===2?15:17,19,color,'Arial','400');
                    });
                }
                const lab=lines(cell.label,w-30,24,'Arial','600',3);
                textBlock(lab,x+w/2,y+204,24,28,color,'Arial','600');
            }else{
                const lab=lines(cell.label,w-36,29,'Arial','600',4);
                textBlock(lab,x+w/2,y+h/2-(lab.length-1)*17,29,34,color,'Arial','600');
            }
            rect(x+w-28,y+h-28,19,19,4,filled?(dark?paper:wine):null,dark?paper:wine,1.8);
            if(filled) text('✓',x+w-18.5,y+h-18.3,17,dark?wine:paper,'Arial','700');
        });
        text('Mes cases validées : '+Object.keys(assigned).length+' / 9',W/2,1440,30,wine,'Georgia','700');
        text('Justine’s Reading Memories · 2025',W/2,1500,22,'#775c66','Georgia');
        const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Impossible de créer le PNG.')),'image/png'));
        download(blob,'My-First-Reading-Bingo-2025.png');
        return unavailable;
    }

    window.initReadingBingo2025 = async function(books) {
        const $=id=>document.getElementById(id);
        const byTitle = new Map(books.map(b=>[b.title,b]));
        const grid=$('bingo-grid'), dialog=$('bingo-picker'), query=$('bingo-search'), message=$('bingo-message');
        if(!grid || !dialog) return;
        function validate(raw) {
            const out={};
            if(!raw || raw.year!==YEAR || !raw.assignments || typeof raw.assignments!=='object')return out;
            for(const cell of CASES){
                const value=raw.assignments[cell.id];
                if(cell.id==='decouverte' && value===ALL_AUTHORS){out[cell.id]=value;continue;}
                const valid=[...new Set(asList(value).filter(title=>typeof title==='string' && byTitle.has(title) && allowed(cell,byTitle.get(title))))];
                if(valid.length)out[cell.id]=cell.id==='univers'?valid.slice(0,2):valid[0];
            }
            return out;
        }
        let published={};
        try {
            const response=await fetch('./data/bingo-2025.json',{cache:'no-cache'});
            if(response.ok) published=validate(await response.json());
        } catch { /* The bingo can start empty even without a config. */ }
        let assignments={...published};
        if (EDIT_MODE) try {
            const raw=localStorage.getItem(STORAGE_KEY);
            if(raw){const parsed=JSON.parse(raw);if(parsed?.year===YEAR)assignments=validate(parsed);}
        } catch { message.textContent='Sauvegarde locale indisponible. Exporte tes choix pour les conserver.'; }
        $('bingo-save').hidden = !EDIT_MODE;
        $('bingo-hint').hidden = !EDIT_MODE;
        let active=null, trigger=null;
        const finishButton=make('button','bingo-btn','Terminer');
        finishButton.type='button';
        finishButton.hidden=true;
        if(EDIT_MODE){
            $('bingo-remove').parentElement.append(finishButton);
            finishButton.addEventListener('click',()=>{dialog.close();focusCell();});
        }
        const payload=()=>({year:YEAR,assignments:{...assignments}});
        function persist() {
            if (!EDIT_MODE) return;
            try {localStorage.setItem(STORAGE_KEY,JSON.stringify(payload()));}
            catch {message.textContent='Le navigateur n’a pas pu sauvegarder tes choix. Exporte le JSON pour les conserver.';}
        }
        function draw() {
            const count=Object.keys(assignments).length;
            $('bingo-progress').textContent=count+' / 9 cases validées';
            $('bingo-board-count').textContent='Mes cases validées : '+count+' / 9';
            grid.replaceChildren(...CASES.map(cell=>{
                const value=assignments[cell.id];
                const custom=cell.id==='decouverte' && value===ALL_AUTHORS;
                const selected=custom?[]:asList(value).map(title=>byTitle.get(title)).filter(Boolean);
                const filled=custom || selected.length>0;
                const btn=make(EDIT_MODE?'button':'div','bingo-cell'+(filled?' is-filled':'')+(selected.length===2?' is-multiple':''));
                if (EDIT_MODE) btn.type='button';
                btn.dataset.cell=cell.id;
                btn.setAttribute('aria-label',cell.label+(filled?' — '+(custom?ALL_AUTHORS:selected.map(b=>b.title).join(' et ')):'')+(EDIT_MODE?' — choisir ou modifier':''));
                if(custom)btn.append(makeAuthorStamp());
                else if(selected.length===2){
                    const stamps=make('span','bingo-duo');
                    selected.forEach(b=>stamps.append(makeCover(b)));
                    btn.append(stamps);
                }else if(selected.length===1)btn.append(makeCover(selected[0]));
                btn.append(make('span','bingo-label',cell.label));
                if(selected.length)btn.append(make('span','bingo-book-name',selected.map(b=>b.title).join(' · ')));
                const check=make('span','bingo-tick',filled?'✓':'');
                check.setAttribute('aria-hidden','true'); btn.append(check);
                if (EDIT_MODE) btn.addEventListener('click',()=>open(cell,btn));
                return btn;
            }));
        }
        function options() {
            if(!EDIT_MODE || !active)return;
            const q=normalize(query.value.trim());
            const list=books.filter(b=>allowed(active,b)&&normalize(b.title+' '+(b.author||'')).includes(q))
                .sort((a,b)=>a.title.localeCompare(b.title,'fr'));
            const selection=asList(assignments[active.id]);
            const multi=active.id==='univers';
            const choices=list.map(b=>{
                const btn=make('button','bingo-option');btn.type='button';
                const chosen=selection.includes(b.title);
                btn.setAttribute('aria-pressed',String(chosen));
                btn.disabled=multi && selection.length>=2 && !chosen;
                const copy=make('span','bingo-option-content');
                copy.append(make('b','',b.title),make('small','',(b.author||'')+' · '+b.pages+' p. · '+(b.rating===null?'DNF':b.rating+'/5')+(b.favorite?' ♥':'')));
                btn.append(makeCover(b),copy);
                btn.addEventListener('click',()=>{
                    if (!EDIT_MODE) return;
                    if(multi){
                        const current=asList(assignments[active.id]);
                        const next=current.includes(b.title)?current.filter(title=>title!==b.title):current.length<2?[...current,b.title]:current;
                        if(next.length)assignments[active.id]=next;
                        else delete assignments[active.id];
                        persist();draw();options();return;
                    }
                    assignments[active.id]=b.title;persist();dialog.close();draw();focusCell();
                });
                return btn;
            });
            if(active.id==='decouverte' && (!q || normalize(ALL_AUTHORS).includes(q))){
                const custom=make('button','bingo-option bingo-custom-option');
                custom.type='button';custom.setAttribute('aria-pressed',String(assignments[active.id]===ALL_AUTHORS));
                const copy=make('span','bingo-option-content');
                copy.append(make('b','',ALL_AUTHORS),make('small','','Toutes les autrices ont été des découvertes.'));
                custom.append(makeAuthorStamp(),copy);
                custom.addEventListener('click',()=>{
                    if(!EDIT_MODE)return;
                    assignments[active.id]=ALL_AUTHORS;persist();dialog.close();draw();focusCell();
                });
                choices.unshift(custom);
            }
            $('bingo-options').replaceChildren(...choices);
            $('bingo-remove').disabled=!assignments[active.id];
            if(multi)$('bingo-picker-note').textContent=selection.length+' / 2 livres sélectionnés. Clique pour ajouter ou retirer, puis sur Terminer.';
            if(!choices.length)$('bingo-options').append(make('p','bingo-picker-note','Aucune lecture correspondante.'));
        }
        function focusCell(){
            if(active)grid.querySelector('[data-cell="'+active.id+'"]')?.focus({preventScroll:true});
        }
        function open(cell,btn) {
            if (!EDIT_MODE) return;
            active=cell;trigger=btn;query.value='';
            $('bingo-picker-title').textContent=cell.label;
            $('bingo-remove').disabled=!assignments[cell.id];
            finishButton.hidden=cell.id!=='univers';
            $('bingo-picker-note').textContent=cell.id==='decouverte'?'Choisis un livre ou le tampon personnalisé « Toutes ».':'Choisis parmi tes cinq livres terminés en 2025.';
            options();dialog.showModal();query.focus();
        }
        query.addEventListener('input',options);
        $('bingo-close').addEventListener('click',()=>dialog.close());
        dialog.addEventListener('close',()=>{if(trigger?.isConnected)trigger.focus({preventScroll:true});});
        $('bingo-remove').addEventListener('click',()=>{
            if(!EDIT_MODE || !active)return;
            delete assignments[active.id];persist();dialog.close();draw();focusCell();
        });
        $('bingo-save').addEventListener('click',()=>{
            if (!EDIT_MODE) return;
            download(new Blob([JSON.stringify(payload(),null,2)+'\n'],{type:'application/json'}),'bingo-2025.json');
            message.textContent='Choix exportés. Pour les publier sur ton site Git, remplace data/bingo-2025.json par ce fichier.';
        });
        $('bingo-print').addEventListener('click',()=>window.print());
        $('bingo-export').addEventListener('click',async()=>{
            const button=$('bingo-export');button.disabled=true;message.textContent='Préparation de ton bingo…';
            try {
                const snapshot=Object.fromEntries(Object.entries(assignments).map(([id,value])=>[id,id==='decouverte' && value===ALL_AUTHORS?ALL_AUTHORS:asList(value).map(title=>byTitle.get(title)).filter(Boolean)]));
                const missing=await exportPoster(snapshot);
                message.textContent=missing?('Image créée. '+missing+' couverture(s) distante(s) non exportable(s) : elles ont été remplacées par leur titre. Pour conserver leur rendu à l’écran, utilise Imprimer / PDF.'):'Ton bingo est prêt !';
            }catch(err){console.error(err);message.textContent='Export PNG impossible. Essaie Imprimer / PDF.';}
            finally{button.disabled=false;}
        });
        draw();
    };
})();
