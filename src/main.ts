import { LEVELS, WORLDS, keyFor, countFor, newGame, place, remaining, complete, crop, parseSave, shuffle, type Save, type Game } from './game.js';
const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Missing app root');
const app = root;
const STORAGE = 'pieceverse-v1';
let storageAvailable = true;
let save: Save;
try { save = parseSave(localStorage.getItem(STORAGE)); } catch { save = parseSave(null); storageAvailable = false; }
let selected: number | null = null, page = 0, hint = false, collection = true, zoom = false, message = '';
let offlineStatus = 'Офлайн-кеш готується';
const PAGE_SIZE = 24;
const image = (w: number) => `./worlds/${String(w+1).padStart(2,'0')}.webp`;
const currentKey = () => keyFor(save.world,save.level);
function game(): Game { return save.games[currentKey()] ??= newGame(countFor(save.level)); }
function persist() { try { localStorage.setItem(STORAGE,JSON.stringify(save)); } catch { storageAvailable = false; } }
function worldDone(w: number) { return save.unlocked.includes(w); }
function switchGame(w: number,l: number) {save.world=w;save.level=l;selected=null;page=0;hint=false;zoom=false;message='';game();persist();render();}
function pieceStyle(id: number) { const {cols,rows}=LEVELS[save.level];const c=crop(id,cols,rows);return `background-image:url('${image(save.world)}');background-size:${c.size};background-position:${c.position}`; }
function render() {
  const g=game(), {cols,rows}=LEVELS[save.level], count=countFor(save.level), done=complete(g), left=remaining(g), maxPage=Math.max(0,Math.ceil(left.length/PAGE_SIZE)-1);
  page=Math.min(page,maxPage);
  const solved=WORLDS.filter((_,w)=>worldDone(w)).length;
  app.innerHTML=`<header class="top"><a class="brand" href="./" aria-label="Pieceverse"><span class="mark">✦</span> piece<span>verse</span></a><span class="offline">${offlineStatus}</span><button class="quiet" data-action="collection" aria-expanded="${collection}">Колекція <b>${solved}/20</b></button></header>
  ${collection?`<section class="collection"><div class="collection-head"><div><p class="eyebrow">ТВІЙ ВСЕСВІТ</p><h1>Збирай світи.</h1><p class="muted">Обери зображення. Віднови його фрагмент за фрагментом.</p></div><button class="quiet" data-action="collection">Згорнути</button></div><div class="worlds">${WORLDS.map((name,w)=>`<button class="world ${w===save.world?'active':''}" data-world="${w}" aria-pressed="${w===save.world}"><img src="${image(w)}" alt="" loading="lazy" width="960" height="720"><span>${name}${worldDone(w)?' <b class="check">✓</b>':''}</span></button>`).join('')}</div></section>`:''}
  <section class="play"><div class="play-head"><div><p class="eyebrow">СВІТ ${String(save.world+1).padStart(2,'0')} / 20</p><h2>${WORLDS[save.world]}</h2></div><label class="difficulty">Складність<select id="level">${LEVELS.map((l,i)=>`<option value="${i}" ${save.level===i?'selected':''}>${l.name} · ${countFor(i)}</option>`).join('')}</select></label></div>
  <div class="progress-line"><progress max="${count}" value="${g.placed.length}" aria-label="Зібрано фрагментів"></progress><b>${g.placed.length}/${count}</b></div>
  <div class="controls"><button data-action="hint" aria-pressed="${hint}">${hint?'Приховати підказку':'Підказка'}</button><button data-action="shuffle" ${done?'disabled':''}>Перемішати</button><button data-action="zoom" aria-pressed="${zoom}">${zoom?'Зменшити поле':'Збільшити поле'}</button><button data-action="reset">Почати заново</button></div>
  <div class="layout"><div class="board-scroll"><div class="board ${zoom?'zoom':''} ${done?'done':''}" style="--cols:${cols};--rows:${rows};${hint||done?`--preview:url('${image(save.world)}')`:''}" role="group" aria-label="Поле пазла">${Array.from({length:count},(_,id)=>g.placed.includes(id)?`<div class="placed" style="${pieceStyle(id)}" aria-hidden="true"></div>`:`<button class="slot" data-slot="${id}" aria-label="Комірка ${Math.floor(id/cols)+1}, ${id%cols+1}"></button>`).join('')}</div></div>
  <aside class="tray-panel"><div class="tray-heading"><h3>${done?'Світ відновлено':'Фрагменти'}</h3><span>${left.length} залишилось</span></div>${done?`<div class="success"><span>✦</span><h2>Готово!</h2><p>Світ додано до колекції.</p><button class="primary" data-action="next">Наступний світ</button></div>`:`<p class="muted instructions">Перетягни фрагмент або обери його й торкнись комірки.</p><div class="tray" role="group" aria-label="Доступні фрагменти">${left.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE).map((id,i)=>`<button class="piece ${selected===id?'selected':''}" data-piece="${id}" aria-label="Фрагмент ${page*PAGE_SIZE+i+1}" aria-pressed="${selected===id}" style="${pieceStyle(id)}"></button>`).join('')}</div><nav class="pager" aria-label="Сторінки фрагментів"><button data-action="prev" ${page===0?'disabled':''}>←</button><span>${page+1} / ${maxPage+1}</span><button data-action="more" ${page===maxPage?'disabled':''}>→</button></nav>`}</aside></div>
  <p class="status" role="status" aria-live="polite">${message || (!storageAvailable?'Не вдалося зберегти прогрес у цьому браузері.':done?'Пазл завершено.':selected!==null?'Обери місце для фрагмента.':'Прогрес зберігається на цьому пристрої.')}</p></section><footer>PIECEVERSE · 20 світів · 80 пазлів</footer>`;
}
function feedback(text: string) {message=text;const status=app.querySelector('.status');if(status)status.textContent=text;}
function choose(id: number) { selected=selected===id?null:id;message='';for(const el of app.querySelectorAll<HTMLButtonElement>('[data-piece]')){const active=Number(el.dataset.piece)===selected;el.classList.toggle('selected',active);el.setAttribute('aria-pressed',String(active));}feedback(selected===null?'Обери фрагмент.':'Обери місце для фрагмента.'); }
function tryPlace(id: number,slot: number) {
  const before=game(), after=place(before,id,slot);
  if(after===before){feedback('Не підходить. Спробуй іншу комірку.');return;}
  save.games[currentKey()]=after;
  if(complete(after) && !worldDone(save.world)) save.unlocked.push(save.world);
  selected=null;message=complete(after)?'Світ відновлено!':'Фрагмент на місці.';persist();render();
}
app.addEventListener('change',event=>{const el=event.target;if(el instanceof HTMLSelectElement&&el.id==='level')switchGame(save.world,Number(el.value));});
app.addEventListener('click',event=>{
  const target=event.target;if(!(target instanceof Element))return;const el=target.closest<HTMLButtonElement>('button');if(!el)return;
  if(el.dataset.world!==undefined){collection=false;switchGame(Number(el.dataset.world),save.level);return;}
  if(el.dataset.piece!==undefined){choose(Number(el.dataset.piece));return;}
  if(el.dataset.slot!==undefined){if(selected===null)feedback('Спочатку обери фрагмент.');else tryPlace(selected,Number(el.dataset.slot));return;}
  switch(el.dataset.action){
    case 'collection':collection=!collection;break;
    case 'hint':hint=!hint;break;
    case 'zoom':zoom=!zoom;break;
    case 'shuffle':{const g=game();save.games[currentKey()]={...g,order:shuffle(g.order)};selected=null;page=0;persist();break;}
    case 'reset':if(!window.confirm('Почати цей пазл заново? Його поточний прогрес буде втрачено.'))return;save.games[currentKey()]=newGame(countFor(save.level));selected=null;page=0;hint=false;message='';persist();break;
    case 'prev':page=Math.max(0,page-1);selected=null;break;
    case 'more':page++;selected=null;break;
    case 'next':switchGame((save.world+1)%WORLDS.length,save.level);return;
    default:return;
  }render();
});
// Pointer capture supports mouse, pen and touch. Taps use the click path; drags use the slot below the pointer.
interface Drag { id:number; pointer:number; x:number; y:number; source:HTMLElement; ghost:HTMLElement|null }
let drag:Drag|null=null;
app.addEventListener('pointerdown',event=>{const target=event.target;if(!(target instanceof Element)||event.button!==0||drag)return;const source=target.closest<HTMLElement>('[data-piece]');if(!source)return;drag={id:Number(source.dataset.piece),pointer:event.pointerId,x:event.clientX,y:event.clientY,source,ghost:null};source.setPointerCapture(event.pointerId);});
app.addEventListener('pointermove',event=>{if(!drag||drag.pointer!==event.pointerId)return;if(!drag.ghost&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>7){const ghost=document.createElement('div');ghost.className='drag-ghost';ghost.style.cssText=pieceStyle(drag.id);const slot=app.querySelector('.slot')?.getBoundingClientRect();ghost.style.width=`${Math.max(32,slot?.width??64)}px`;ghost.style.aspectRatio='1';document.body.append(ghost);drag.ghost=ghost;drag.source.classList.add('dragging');}if(drag.ghost){drag.ghost.style.left=`${event.clientX}px`;drag.ghost.style.top=`${event.clientY}px`;event.preventDefault();}});
function clearDrag(){if(!drag)return;drag.ghost?.remove();drag.source.classList.remove('dragging');if(drag.source.hasPointerCapture(drag.pointer))drag.source.releasePointerCapture(drag.pointer);drag=null;}
app.addEventListener('pointerup',event=>{if(!drag||drag.pointer!==event.pointerId)return;const {id,ghost}=drag;const slot=ghost?document.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLElement>('[data-slot]'):null;clearDrag();if(ghost){event.preventDefault();suppressClick=true;setTimeout(()=>{suppressClick=false;},0);if(slot)tryPlace(id,Number(slot.dataset.slot));}});
let suppressClick=false;
app.addEventListener('click',event=>{if(suppressClick){event.stopImmediatePropagation();event.preventDefault();}},true);
app.addEventListener('pointercancel',clearDrag);
app.addEventListener('lostpointercapture',()=>{if(drag)clearDrag();});
game();persist();render();
function updateOfflineStatus(text:string){offlineStatus=text;const el=app.querySelector('.offline');if(el)el.textContent=text;}
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>updateOfflineStatus('● Офлайн готово')).catch(()=>updateOfflineStatus('Офлайн недоступний'));}else updateOfflineStatus('Офлайн недоступний');
