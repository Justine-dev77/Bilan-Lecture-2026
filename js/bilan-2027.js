'use strict';
(() => {
  const YEAR=2027, GOAL=50, KEY='velvet-reading-2027-v1';
  const EDIT=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const MONTHS=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  const ABBR=['Jan.','Fév.','Mars','Avr.','Mai','Juin','Juil.','Août','Sept.','Oct.','Nov.','Déc.'];
  const BINGO=['Masked Man','Arranged Marriage','Enemies to Lovers','Revenge','Mafia','Touch Her and You Die','Forbidden Romance','Forced Proximity','Hitman','Obsessed Hero','Age Gap','Stalker','Book Boyfriend','Morally Grey MMC','Only One Bed','Fake Dating','Captor / Captive','Rival Gangs','Who Did This to You?','Brother’s Best Friend','Why Choose','Double Life','Bully Romance','Marriage of Convenience','Family Secrets'];
  const FORMATS=['Broché','Relié','Poche','Ebook','Autre'];
  const $=id=>document.getElementById(id);
  const fmt=(n,d=0)=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:d});
  const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
  const add=(parent,...nodes)=>{parent.append(...nodes);return parent};
  const clear=(id,nodes)=>$(id).replaceChildren(...nodes);
  const empty=text=>el('p','empty-year',text);
  const str=(s,max=200)=>String(s??'').trim().slice(0,max);
  const integer=(n,max=99999)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)));
  const validDate=s=>/^2027-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
  const imageURL=value=>{const s=str(value,1000);if(!s)return '';try{const u=new URL(s,document.baseURI);return ['http:','https:'].includes(u.protocol)?s:''}catch{return ''}};
  const makeId=()=>globalThis.crypto?.randomUUID?.()||'book-'+Date.now()+'-'+Math.random().toString(36).slice(2);
  const blank=()=>({year:YEAR,goal:GOAL,photo:'',books:[],challenges:[{name:'',target:0,progress:0},{name:'',target:0,progress:0}],bingo:{}});
  function cleanBook(b){
    if(!b||!str(b.title))return null;
    const total=integer(b.pagesTotal), raw=integer(b.pagesRead);
    let status=['unread','reading','finished','dnf'].includes(b.status)?b.status:'unread';
    const date=validDate(b.finishedOn)?b.finishedOn:'';
    if(['finished','dnf'].includes(status)&&!date)status='reading';
    const rating=b.rating===null||b.rating===''||b.rating===undefined?null:Number(b.rating);
    const format=FORMATS.includes(b.format)?b.format:'Autre';
    return {id:str(b.id,100)||makeId(),title:str(b.title),author:str(b.author,160),format,cover:imageURL(b.cover),pagesTotal:total,pagesRead:status==='finished'?total:status==='unread'?0:total?Math.min(raw,total):raw,status,finishedOn:['finished','dnf'].includes(status)?date:'',rating:status==='finished'&&Number.isFinite(rating)&&rating>=0&&rating<=5?Math.round(rating*2)/2:null,favorite:status==='finished'&&b.favorite===true,inPal:b.inPal===true&&format!=='Ebook'};
  }
  function validate(raw){
    if(raw?.year!==YEAR||!Array.isArray(raw.books))throw Error('Ce fichier ne correspond pas au bilan 2027.');
    const data=blank(), ids=new Set(), titles=new Set();
    data.photo=imageURL(raw.photo);
    let slots=0;
    for(const entry of raw.books){
      const b=cleanBook(entry);if(!b)continue;
      const titleKey=norm(b.title)+'|'+norm(b.author)+'|'+b.format;
      if(ids.has(b.id)||titles.has(titleKey))continue;
      ids.add(b.id);titles.add(titleKey);
      if(b.inPal&&++slots>GOAL)b.inPal=false;
      data.books.push(b);
    }
    data.challenges=data.challenges.map((_,i)=>{const c=raw.challenges?.[i]||{};return {name:str(c.name,120),target:integer(c.target),progress:Math.min(integer(c.progress),integer(c.target))}});
    const eligible=new Set(data.books.filter(b=>b.status==='finished').map(b=>b.id));
    for(let i=0;i<BINGO.length;i++){const id=raw.bingo?.[i];if(eligible.has(id))data.bingo[i]=id;}
    return data;
  }
  let state=blank(), chartMode='books', editId=null, catalog=[], activeBingo=null;
  const notify=msg=>$('year-message').textContent=msg;
  function persist(){
    if(!EDIT)return;
    try{localStorage.setItem(KEY,JSON.stringify(state));notify('Modifications enregistrées sur cet appareil. Pense à exporter le JSON.');}
    catch{notify('Sauvegarde locale indisponible : exporte le JSON avant de fermer.');}
  }
  function commit(){if(!EDIT)return;state=validate(state);persist();render()}
  function buttonCard(tag,cls,book){
    const node=el(EDIT?'button':'div',cls);
    if(EDIT){node.type='button';node.addEventListener('click',()=>openBook(book));}
    return node;
  }
  function img(book,cls){
    if(!book.cover)return null;
    const image=el('img',cls);image.src=book.cover;image.alt='Couverture de '+book.title;image.loading='lazy';image.referrerPolicy='no-referrer';
    image.addEventListener('error',()=>image.remove(),{once:true});return image;
  }
  function cover(book,cls='cover-wrap'){
    const c=el('span',cls);c.append(el('span',cls==='cover-wrap'?'cover-fallback':'',cls==='cover-wrap'?'♧':book.title));
    const i=img(book);if(i)c.append(i);return c;
  }
  const done=()=>state.books.filter(b=>b.status==='finished');
  const ended=()=>state.books.filter(b=>['finished','dnf'].includes(b.status));
  const ongoing=()=>state.books.filter(b=>b.status==='reading');
  const sum=(arr,key='pagesTotal')=>arr.reduce((a,b)=>a+b[key],0);
  const avg=arr=>{const scored=arr.filter(b=>b.rating!==null);return scored.length?scored.reduce((a,b)=>a+b.rating,0)/scored.length:null};
  const monthOf=b=>Number(b.finishedOn.slice(5,7));
  const countPal=()=>state.books.filter(b=>b.inPal).length;
  function renderPal(){
    const pal=state.books.filter(b=>b.inPal), finished=done(), readPal=pal.filter(b=>b.status==='finished').length;
    $('goal-count').textContent=finished.length+' / '+GOAL;
    $('goal-progress').value=Math.min(finished.length,GOAL);
    $('pal-count').textContent=pal.length+' / '+GOAL;
    $('pal-read-count').textContent=readPal+' livre'+(readPal===1?'':'s')+' de cette PAL terminé'+(readPal===1?'':'s');
    const slots=pal.map(b=>{
      const c=buttonCard('button','pal-slot'+(b.status==='finished'?' is-read':''),b);
      c.title=b.title+' — '+({finished:'Terminé',reading:'En cours',dnf:'Abandonné',unread:'À lire'}[b.status]);
      c.append(cover(b,'pal-cover'));
      if(b.status!=='unread')c.append(el('span','pal-status',b.status==='finished'?'✓':b.status==='dnf'?'DNF':b.pagesTotal?Math.round(b.pagesRead/b.pagesTotal*100)+' %':'En cours'));
      c.append(el('span','pal-title',b.title));return c;
    });
    for(let i=slots.length;i<GOAL;i++){
      const c=el('div','pal-slot is-empty');c.append(el('span','pal-cover','♡'));slots.push(c);
    }
    clear('pal-grid',slots);
    $('pal-photo').hidden=!state.photo;
    if(state.photo)$('pal-photo-img').src=state.photo;
    else $('pal-photo-img').removeAttribute('src');
  }
  function renderCurrent(){
    const nodes=ongoing().map(b=>{
      const card=buttonCard('button','year-edit-card',b);
      const info=el('div','reading-info'), pct=b.pagesTotal?Math.round(b.pagesRead/b.pagesTotal*100):null;
      add(info,el('b','',b.title),el('small','',b.author),add(el('div','progress-line'),el('span','',fmt(b.pagesRead)+' / '+(b.pagesTotal?fmt(b.pagesTotal):'?')+' pages'),el('strong','',pct===null?'—':pct+' %')));
      const bar=el('progress');bar.max=b.pagesTotal||1;bar.value=b.pagesTotal?b.pagesRead:0;bar.setAttribute('aria-label','Progression de '+b.title);info.append(bar);
      card.append(cover(b),info);return card;
    });
    clear('current-list',nodes.length?nodes:[empty('Aucune lecture en cours pour le moment.')]);
    const other=state.books.filter(b=>!b.inPal&&b.status==='unread');
    $('outside-pal').hidden=!other.length;
    clear('outside-pal-list',other.map(b=>add(buttonCard('button','year-edit-card',b),cover(b),add(el('div','reading-info'),el('b','',b.title),el('small','',b.author+' · '+b.format)))));
  }
  function renderStats(){
    const finished=done(), dnfs=state.books.filter(b=>b.status==='dnf'), fav=finished.filter(b=>b.favorite), total=sum(finished)+sum(dnfs,'pagesRead'), mean=avg(finished);
    const hero=(n,label)=>add(el('div','hero-stat'),el('strong','',n),el('span','',label));
    clear('year-stats',[hero(finished.length,'Livres terminés'),hero(fmt(total),'Pages comptabilisées'),hero(mean===null?'—':fmt(mean,2)+'/5','Note moyenne'),hero(fav.length+' ♡','Coups de cœur')]);
    const paper=finished.filter(b=>b.format!=='Ebook').length, ebook=finished.length-paper;
    const mini=(label,value,detail)=>add(el('article','mini'),el('p','label',label),el('strong','',value),el('small','',detail));
    clear('year-secondary',[
      mini('Livres papier',paper,['Broché','Relié','Poche'].map(f=>finished.filter(b=>b.format===f).length+' '+f.toLowerCase()).join(' · ')),
      mini('Ebooks',ebook,finished.length?fmt(ebook/finished.length*100,1)+' % des livres terminés':'—'),
      mini('Pages des livres terminés',fmt(sum(finished)),'Hors DNF'),
      mini('Abandon (DNF)',dnfs.length,fmt(sum(dnfs,'pagesRead'))+' pages lues'),
      mini('Livres par mois',fmt(finished.length/12,2),'Moyenne annuelle'),
      mini('Pages par livre',finished.length?fmt(sum(finished)/finished.length):'—','Moyenne des livres terminés'),
      mini('Pages par jour',fmt(total/365,1),'Réparties sur 365 jours'),
      mini('Lectures en cours',ongoing().length,'Non comptabilisées')
    ]);
    const rates=Array.from({length:11},(_,i)=>5-i/2);
    const counts=rates.map(r=>finished.filter(b=>b.rating===r).length), max=Math.max(1,...counts);
    clear('year-ratings',rates.map((r,i)=>{
      const fill=el('div','rating-fill');fill.style.width=counts[i]/max*100+'%';
      return add(el('div','rating-row'),el('span','',fmt(r,1)+'/5'),add(el('div','rating-track'),fill),el('span','',counts[i]));
    }));
    const nodes=fav.map(b=>add(el('article','fav'),cover(b),add(el('div','fav-content'),el('span','heart','♡'),el('h3','',b.title),el('div','author',b.author),el('small','',MONTHS[monthOf(b)-1]+' · '+fmt(b.pagesTotal)+' pages'))));
    clear('year-favorites',nodes.length?nodes:[empty('Les prochains coups de cœur apparaîtront ici.')]);
    const byAuthor=new Map();
    for(const b of finished){if(b.author&&b.favorite)byAuthor.set(b.author,(byAuthor.get(b.author)||0)+1)}
    const bestAuthor=[...byAuthor].sort((a,b)=>b[1]-a[1])[0];
    const monthly=MONTHS.map((name,i)=>({name,items:finished.filter(b=>monthOf(b)===i+1)})).filter(m=>m.items.length);
    const monthlyBest=[...monthly].sort((a,b)=>b.items.length-a.items.length||sum(b.items)-sum(a.items))[0];
    const ratedMonth=[...monthly].filter(m=>avg(m.items)!==null).sort((a,b)=>avg(b.items)-avg(a.items))[0];
    const lengths=finished.filter(b=>b.pagesTotal>0).sort((a,b)=>a.pagesTotal-b.pagesTotal), rated=finished.filter(b=>b.rating!==null).sort((a,b)=>a.rating-b.rating);
    const short=lengths[0],long=lengths.at(-1),lowest=rated[0], formatBook=b=>b?b.title+' · '+fmt(b.pagesTotal)+' p.':'—';
    const rows=[['Le plus long',formatBook(long)],['Le plus court',formatBook(short)],['Mois le plus productif',monthlyBest?monthlyBest.name+' · '+monthlyBest.items.length+' livres / '+fmt(sum(monthlyBest.items))+' p.':'—'],['Mois le mieux noté',ratedMonth?ratedMonth.name+' · '+fmt(avg(ratedMonth.items),2)+'/5':'—'],['Autrice / auteur incontournable',bestAuthor?bestAuthor[0]+' · '+bestAuthor[1]+' coup(s) de cœur':'—'],['Note la plus basse',lowest?lowest.title+' · '+fmt(lowest.rating,1)+'/5':'—']];
    clear('year-records',rows.map(([k,v])=>add(el('li'),el('span','',k),el('span','',v))));
    renderChart();
  }
  function renderChart(){
    const groups=MONTHS.map((_,i)=>ended().filter(b=>monthOf(b)===i+1));
    const values=groups.map(g=>chartMode==='books'?g.filter(b=>b.status==='finished').length:g.reduce((n,b)=>n+(b.status==='dnf'?b.pagesRead:b.pagesTotal),0));
    const max=Math.max(1,...values);
    clear('year-chart',values.map((v,i)=>{
      const bar=el('div','bar-fill');bar.style.height=v?Math.max(2,v/max*100)+'%':'0';
      return add(el('div','bar-col'),el('span','bar-label',fmt(v)),add(el('div','bar-space'),bar),el('span','',ABBR[i]));
    }));
  }
  function renderReadings(){
    const q=norm($('reading-search').value), month=$('reading-month').value, format=$('reading-format').value;
    const filtered=ended().filter(b=>(!q||norm(b.title+' '+b.author).includes(q))&&(!month||monthOf(b)===Number(month))&&(!format||(format==='Ebook'?b.format==='Ebook':b.format!=='Ebook')));
    const cards=[];
    MONTHS.forEach((name,i)=>{
      const books=filtered.filter(b=>monthOf(b)===i+1).sort((a,b)=>a.finishedOn.localeCompare(b.finishedOn));
      if(!books.length)return;
      const article=el('article','month'), fi=books.filter(b=>b.status==='finished');
      article.append(add(el('header','month-header'),el('h3','',name),el('small','',fi.length+' terminé(s) · '+fmt(sum(fi))+' p.')));
      books.forEach(b=>{
        const row=buttonCard('button','book',b);
        const info=add(el('div','book-main'),el('div','book-title',b.title),el('div','book-meta',b.author+' · '+fmt(b.status==='dnf'?b.pagesRead:b.pagesTotal)+' pages · '+b.format));
        row.append(cover(b),info,el('div','book-rating',b.status==='dnf'?'DNF':(b.rating===null?'—':fmt(b.rating,1)+'/5')+(b.favorite?' ♡':'')));
        article.append(row);
      });
      cards.push(article);
    });
    clear('year-months',cards.length?cards:[empty('Aucune lecture terminée correspondant à cette sélection.')]);
  }
  function renderChallenges(){
    clear('challenge-list',state.challenges.map((c,i)=>{
      const card=add(el('article','panel year-challenge'),el('h3','',c.name||'Challenge '+(i+1)));
      if(c.name){const p=el('progress');p.max=c.target||1;p.value=c.progress;card.append(el('strong','',c.progress+' / '+c.target),p);}
      else card.append(el('p','year-muted','Défi à définir.'));
      return card;
    }));
  }
  function renderBingo(){
    const map=new Map(done().map(b=>[b.id,b])), cells=BINGO.map((label,i)=>{
      const b=map.get(state.bingo[i]), c=el(EDIT?'button':'div','year-bingo-cell');
      if(EDIT){c.type='button';c.addEventListener('click',()=>openBingo(i));}
      if(b){const image=img(b,'bingo-pic');if(image)c.append(image);c.title=b.title;}
      c.append(el('span','',label));
      if(b)c.append(el('small','',b.title));
      c.append(el('span','check',b?'✓':'□'));return c;
    });
    clear('bingo-grid-27',cells);
    const count=Object.keys(state.bingo).length;
    const lines=[...Array.from({length:5},(_,i)=>Array.from({length:5},(_,j)=>i*5+j)),...Array.from({length:5},(_,i)=>Array.from({length:5},(_,j)=>j*5+i)),[0,6,12,18,24],[4,8,12,16,20]];
    const wins=lines.filter(line=>line.every(i=>state.bingo[i])).length;
    $('bingo-count').textContent=count+' / 25';
    $('bingo-footer').textContent='Mes cases validées : '+count+' / 25'+(wins?' · '+wins+' bingo'+(wins>1?'s':''):'');
  }
  function render(){renderPal();renderCurrent();renderStats();renderReadings();renderChallenges();renderBingo()}
  function openBook(book=null){
    if(!EDIT)return;
    editId=book?.id||null;
    const b=book||{title:'',author:'',format:'Broché',cover:'',pagesTotal:0,pagesRead:0,status:'unread',finishedOn:'',rating:null,favorite:false,inPal:false};
    for(const [k,v] of Object.entries({title:b.title,author:b.author,format:b.format,cover:b.cover,total:b.pagesTotal,pages:b.pagesRead,status:b.status,date:b.finishedOn,rating:b.rating??''}))$('edit-'+k).value=v;
    $('edit-favorite').checked=b.favorite;$('edit-pal').checked=b.inPal;$('book-delete').hidden=!state.books.some(x=>x.id===editId);
    $('book-dialog-title').textContent=book?'Modifier '+book.title:'Ajouter un livre';
    $('edit-error').textContent='';$('book-dialog').showModal();
  }
  function catalogDraw(){
    if(!EDIT)return;
    const q=norm($('catalog-search').value), paper=$('catalog-paper').checked;
    const selected=new Set(state.books.map(b=>norm(b.title)+'|'+norm(b.author)+'|'+b.format));
    const quick=$('catalog-quick').checked;
    $('catalog-count').textContent=countPal()+' / '+GOAL+' livres sélectionnés';
    const all=catalog.filter(b=>(!paper||b.format!=='Ebook')&&(!q||norm(b.title+' '+b.author).includes(q)));
    const nodes=all.slice(0,100).map(b=>{
      const key=norm(b.title)+'|'+norm(b.author)+'|'+b.format, row=el('button','picker-item');
      row.type='button';row.disabled=selected.has(key);
      const i=img(b);if(i)row.append(i);
      row.append(add(el('span'),el('b','',b.title),el('small','',b.author+' · '+b.format+(selected.has(key)?' · Déjà ajouté':''))));
      row.addEventListener('click',()=>{
        if(!EDIT)return;
        if(quick&&b.format!=='Ebook'){
          if(countPal()>=GOAL){$('catalog-count').textContent='PAL complète : décoche l’ajout direct pour ajouter une autre lecture.';return;}
          state.books.push(cleanBook({...b,inPal:true}));commit();catalogDraw();return;
        }
        $('catalog-dialog').close();
        openBook({...b,inPal:b.format!=='Ebook'&&countPal()<GOAL});
      });return row;
    });
    clear('catalog-list',nodes.length?nodes:[empty('Importe ton export Velvet Archives, puis recherche un titre.')]);
    if(all.length>100)$('catalog-list').append(empty('Affine ta recherche pour voir les autres résultats.'));
  }
  function openBingo(i){if(!EDIT)return;activeBingo=i;$('bingo-pick-title').textContent=BINGO[i];$('bingo-search-27').value='';drawBingoPicker();$('bingo-dialog').showModal()}
  function drawBingoPicker(){
    if(!EDIT||activeBingo===null)return;
    const q=norm($('bingo-search-27').value);
    const list=done().filter(b=>norm(b.title+' '+b.author).includes(q));
    clear('bingo-picker-list',list.length?list.map(b=>{
      const row=el('button','picker-item'+(state.bingo[activeBingo]===b.id?' selected':''));row.type='button';
      const i=img(b);if(i)row.append(i);row.append(add(el('span'),el('b','',b.title),el('small','',b.author)));
      row.addEventListener('click',()=>{if(!EDIT)return;state.bingo[activeBingo]=b.id;commit();$('bingo-dialog').close()});return row;
    }):[empty('Aucun livre terminé correspondant.')]);
  }
  function dateDefault(){const now=new Date(), y=now.getFullYear();return y===YEAR?YEAR+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0'):YEAR+'-01-01'}
  function bind(){
    MONTHS.forEach((m,i)=>{const o=el('option','',m);o.value=i+1;$('reading-month').append(o)});
    for(let i=0;i<=10;i++){const o=el('option','',fmt(i/2,1)+'/5');o.value=i/2;$('edit-rating').append(o)}
    for(const mode of ['books','pages'])$('chart-'+mode).addEventListener('click',()=>{chartMode=mode;for(const m of ['books','pages']){$('chart-'+m).classList.toggle('active',m===mode);$('chart-'+m).setAttribute('aria-pressed',String(m===mode))}renderChart()});
    for(const id of ['reading-search','reading-month','reading-format'])$(id).addEventListener(id==='reading-search'?'input':'change',renderReadings);
    if(!EDIT)return;
    $('editor-tools').hidden=false;$('challenge-edit').hidden=false;
    $('new-book').addEventListener('click',()=>openBook());
    document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
    $('edit-status').addEventListener('change',()=>{if(['finished','dnf'].includes($('edit-status').value)&&!$('edit-date').value)$('edit-date').value=dateDefault();if($('edit-status').value==='finished')$('edit-pages').value=$('edit-total').value});
    $('book-form').addEventListener('submit',e=>{
      e.preventDefault();if(!EDIT)return;
      const val=k=>$('edit-'+k).value, status=val('status'), total=integer(val('total')), pages=integer(val('pages')), pal=$('edit-pal').checked;
      const old=state.books.find(b=>b.id===editId);
      const error=msg=>$('edit-error').textContent=msg;
      if(!str(val('title')))return error('Renseigne un titre.');
      if(pal&&val('format')==='Ebook')return error('La PAL de 50 est réservée aux livres papier.');
      if(pal&&!old?.inPal&&countPal()>=GOAL)return error('Ta PAL est complète : 50 livres.');
      if(total&&pages>total)return error('Le nombre de pages lues dépasse le total.');
      if(status==='finished'&&!total)return error('Renseigne le nombre total de pages.');
      if(['finished','dnf'].includes(status)&&!validDate(val('date')))return error('Renseigne une date valide en 2027.');
      const b=cleanBook({id:editId||makeId(),title:val('title'),author:val('author'),format:val('format'),cover:val('cover'),pagesTotal:total,pagesRead:pages,status,finishedOn:val('date'),rating:val('rating'),favorite:$('edit-favorite').checked,inPal:pal});
      if(state.books.some(x=>x.id!==b.id&&norm(x.title)===norm(b.title)&&norm(x.author)===norm(b.author)&&x.format===b.format))return error('Ce livre est déjà présent.');
      const index=state.books.findIndex(x=>x.id===b.id);if(index>=0)state.books[index]=b;else state.books.push(b);
      commit();$('book-dialog').close();
    });
    $('book-delete').addEventListener('click',()=>{if(!EDIT||!editId||!confirm('Retirer ce livre du bilan 2027 ? Ses éventuels tampons seront retirés.'))return;state.books=state.books.filter(b=>b.id!==editId);commit();$('book-dialog').close()});
    $('catalog-open').addEventListener('click',()=>{$('catalog-dialog').showModal();catalogDraw()});
    $('catalog-file').addEventListener('change',async e=>{
      try{const file=e.target.files[0];if(!file)return;const raw=JSON.parse(await file.text());if(!Array.isArray(raw.books))throw Error('Export Velvet Archives non reconnu.');
        catalog=raw.books.filter(x=>x&&str(x.title)).map(x=>({id:makeId(),title:str(x.title),author:str(x.author,160),format:x.library==='digital'||x.edition==='Ebook'?'Ebook':FORMATS.includes(x.edition)?x.edition:'Autre',cover:imageURL(x.cover),pagesTotal:integer(x.pages||x.pagesTotal),pagesRead:0,status:'unread',finishedOn:'',rating:null,favorite:false,inPal:false}));
        catalogDraw();
      }catch(err){notify(err.message);$('catalog-dialog').close()}finally{e.target.value=''}
    });
    $('catalog-search').addEventListener('input',catalogDraw);$('catalog-paper').addEventListener('change',catalogDraw);$('catalog-quick').addEventListener('change',catalogDraw);
    $('photo-edit').addEventListener('click',()=>{$('photo-path').value=state.photo;$('photo-dialog').showModal()});
    $('photo-form').addEventListener('submit',e=>{e.preventDefault();if(!EDIT)return;state.photo=imageURL($('photo-path').value);commit();$('photo-dialog').close()});
    $('challenge-edit').addEventListener('click',()=>{
      const fields=state.challenges.map((c,i)=>{
        const field=el('fieldset');field.append(el('legend','','Challenge '+(i+1)));
        for(const [k,label,type,val] of [['name','Nom','text',c.name],['target','Objectif','number',c.target],['progress','Progression','number',c.progress]]){
          const input=el('input');input.id='challenge-'+i+'-'+k;input.type=type;input.value=val;if(type==='number'){input.min=0;input.max=99999;}
          field.append(add(el('label','',label),input));
        }return field;
      });clear('challenge-fields',fields);$('challenge-dialog').showModal()
    });
    $('challenge-form').addEventListener('submit',e=>{e.preventDefault();if(!EDIT)return;state.challenges=state.challenges.map((_,i)=>({name:$('challenge-'+i+'-name').value,target:$('challenge-'+i+'-target').value,progress:$('challenge-'+i+'-progress').value}));commit();$('challenge-dialog').close()});
    $('bingo-search-27').addEventListener('input',drawBingoPicker);
    $('bingo-clear').addEventListener('click',()=>{if(!EDIT||activeBingo===null)return;delete state.bingo[activeBingo];commit();$('bingo-dialog').close()});
    $('year-export').addEventListener('click',()=>{
      if(!EDIT)return;const blob=new Blob([JSON.stringify(validate(state),null,2)+'\n'],{type:'application/json'}), u=URL.createObjectURL(blob), a=el('a');a.href=u;a.download='reading-2027.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);notify('JSON exporté. Remplace data/reading-2027.json et fais ton commit.');
    });
    $('year-import').addEventListener('click',()=>$('year-file').click());
    $('year-file').addEventListener('change',async e=>{
      try{const f=e.target.files[0];if(!f)return;const incoming=validate(JSON.parse(await f.text()));if(confirm('Remplacer les données locales de 2027 par cet export ?')){state=incoming;commit();}}
      catch(err){notify(err.message)}finally{e.target.value=''}
    });
  }
  async function init(){
    bind();
    try{const res=await fetch('data/reading-2027.json',{cache:'no-cache'});if(!res.ok)throw Error('Fichier de données introuvable.');state=validate(await res.json())}
    catch(err){notify('Impossible de charger le JSON public : '+err.message)}
    if(EDIT)try{const saved=localStorage.getItem(KEY);if(saved)state=validate(JSON.parse(saved))}catch{notify('Sauvegarde locale illisible. Le JSON public est utilisé.')}
    render();
  }
  init().catch(err=>{console.error(err);notify('Erreur de chargement du journal 2027.')});
})();
