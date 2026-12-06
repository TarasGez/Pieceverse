import { LEVELS, WORLDS, keyFor, countFor, newGame, swap, groupFor, joined, correctCount, complete, crop, parseSave, type Save, type Game } from './game.js';
const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Missing app root');
const app = root;
const STORAGE = 'pieceverse-v1';
let storageAvailable = true;
let save: Save;
try { save = parseSave(localStorage.getItem(STORAGE)); } catch { save = parseSave(null); storageAvailable = false; }
let selected: number | null = null, hint = false, collection = true, zoom = false, message = '';
let offlineStatus = 'Офлайн-кеш готується';
const image = (w: number) => `./worlds/${String(w+1).padStart(2,'0')}.webp`;
const currentKey = () => keyFor(save.world,save.level);
function game(): Game { return save.games[currentKey()] ??= newGame(countFor(save.level)); }
function persist() { try { localStorage.setItem(STORAGE,JSON.stringify(save)); } catch { storageAvailable = false; } }
function worldDone(w: number) { return save.unlocked.includes(w); }
function switchGame(w: number,l: number) {save.world=w;save.level=l;selected=null;hint=false;zoom=false;message='';game();persist();render();}
function pieceStyle(id: number) { const {cols,rows}=LEVELS[save.level];const c=crop(id,cols,rows);return `background-image:url('${image(save.world)}');background-size:${c.size};background-position:${c.position}`; }
function seamClasses(g: Game, slot: number, cols: number): string {
  return [[slot - cols, 'join-top'], [slot + 1, 'join-right'], [slot + cols, 'join-bottom'], [slot - 1, 'join-left']]
    .filter(([neighbor]) => joined(g, slot, Number(neighbor), cols))
    .map(([, name]) => name).join(' ');
}
function render() {
  const g=game(), {cols,rows}=LEVELS[save.level], count=countFor(save.level), done=complete(g), correct=correctCount(g);
  const selectedGroup = new Set(selected === null ? [] : groupFor(g, selected, cols));
  const solved=WORLDS.filter((_,w)=>worldDone(w)).length;
  app.innerHTML=`<header class="top"><a class="brand" href="./" aria-label="Pieceverse"><span class="mark">✦</span> piece<span>verse</span></a><span class="offline">${offlineStatus}</span><button class="quiet" data-action="collection" aria-expanded="${collection}">Колекція <b>${solved}/20</b></button></header>
  ${collection?`<section class="collection"><div class="collection-head"><div><p class="eyebrow">ТВІЙ ВСЕСВІТ</p><h1>Збирай світи.</h1><p class="muted">Обери зображення. Віднови його фрагмент за фрагментом.</p></div><button class="quiet" data-action="collection">Згорнути</button></div><div class="worlds">${WORLDS.map((name,w)=>`<button class="world ${w===save.world?'active':''}" data-world="${w}" aria-pressed="${w===save.world}"><img src="${image(w)}" alt="" loading="lazy" width="960" height="720"><span>${name}${worldDone(w)?' <b class="check">✓</b>':''}</span></button>`).join('')}</div></section>`:''}
  <section class="play"><div class="play-head"><div><p class="eyebrow">СВІТ ${String(save.world+1).padStart(2,'0')} / 20</p><h2>${WORLDS[save.world]}</h2></div><label class="difficulty">Складність<select id="level">${LEVELS.map((l,i)=>`<option value="${i}" ${save.level===i?'selected':''}>${l.name} · ${countFor(i)}</option>`).join('')}</select></label></div>
  <div class="progress-line"><progress max="${count}" value="${correct}" aria-label="Фрагментів на правильних місцях"></progress><b>${correct}/${count}</b></div>
  <div class="controls"><button data-action="hint" aria-pressed="${hint}">${hint?'Приховати підказку':'Підказка'}</button><button data-action="shuffle" ${done?'disabled':''}>Перемішати</button><button data-action="zoom" aria-pressed="${zoom}">${zoom?'Зменшити поле':'Збільшити поле'}</button><button data-action="reset">Почати заново</button></div>
  <div class="layout"><div class="board-scroll"><div class="board ${zoom?'zoom':''} ${done?'done':''}" style="--cols:${cols};--rows:${rows}" role="group" aria-label="Поле пазла">${g.order.map((id,slot)=>`<button class="tile ${selectedGroup.has(slot)?'selected':''} ${seamClasses(g, slot, cols)}" data-slot="${slot}" data-piece="${id}" aria-label="Фрагмент у комірці ${Math.floor(slot/cols)+1}, ${slot%cols+1}" aria-pressed="${selectedGroup.has(slot)}" style="${pieceStyle(id)}" ${done?'disabled':''}></button>`).join('')}</div></div>
  <aside class="tray-panel">${done?`<div class="success"><span>✦</span><h2>Готово!</h2><p>Світ додано до колекції.</p><button class="primary" data-action="next">Наступний світ</button></div>`:`<p class="muted instructions">Перетягуй фрагменти або обирай місце двома торканнями. Правильні сусідні фрагменти склеюються та рухаються разом.${zoom?' У збільшеному полі на сенсорному екрані використовуй торкання та прокручування.':''}</p>${hint?`<img class="reference" src="${image(save.world)}" alt="Зразок зображення">`:''}`}</aside></div>
  <p class="status" role="status" aria-live="polite">${message || (!storageAvailable?'Не вдалося зберегти прогрес у цьому браузері.':done?'Пазл завершено.':selected!==null?'Обери другий фрагмент.':'Прогрес зберігається на цьому пристрої.')}</p></section><footer>PIECEVERSE · 20 світів · 80 пазлів</footer>`;
}
function feedback(text: string) {message=text;const status=app.querySelector('.status');if(status)status.textContent=text;}
function choose(slot: number) {
  if (complete(game())) return;
  if (selected !== null && selected !== slot) { trySwap(selected, slot); return; }
  selected = selected === slot ? null : slot;
  const selectedGroup = new Set(selected === null ? [] : groupFor(game(), selected, LEVELS[save.level].cols));
  for (const el of app.querySelectorAll<HTMLButtonElement>('[data-slot]')) {
    const active = selectedGroup.has(Number(el.dataset.slot));
    el.classList.toggle('selected', active);
    el.setAttribute('aria-pressed', String(active));
  }
  feedback(selected === null ? 'Обери фрагмент.' : 'Обери другий фрагмент.');
}
function trySwap(from: number, to: number) {
  const before = game();
  if (complete(before)) return;
  const after = swap(before, from, to, LEVELS[save.level].cols);
  if (after === before) {
    if (from !== to) feedback('Блок не поміщається або розірве інший блок. Обери інше місце.');
    return;
  }
  save.games[currentKey()] = after;
  if (complete(after) && !worldDone(save.world)) save.unlocked.push(save.world);
  selected = null; message = complete(after) ? 'Світ відновлено!' : 'Фрагменти поміняно місцями.';
  persist(); render();
}
app.addEventListener('change',event=>{const el=event.target;if(el instanceof HTMLSelectElement&&el.id==='level')switchGame(save.world,Number(el.value));});
app.addEventListener('click',event=>{
  const target=event.target;if(!(target instanceof Element))return;const el=target.closest<HTMLButtonElement>('button');if(!el)return;
  if(el.dataset.world!==undefined){collection=false;switchGame(Number(el.dataset.world),save.level);return;}
  if(el.dataset.slot!==undefined){choose(Number(el.dataset.slot));return;}
  switch(el.dataset.action){
    case 'collection':collection=!collection;break;
    case 'hint':hint=!hint;break;
    case 'zoom':zoom=!zoom;break;
    case 'shuffle':save.games[currentKey()]=newGame(countFor(save.level));selected=null;message='';persist();break;
    case 'reset':if(!window.confirm('Почати цей пазл заново? Його поточний прогрес буде втрачено.'))return;save.games[currentKey()]=newGame(countFor(save.level));selected=null;hint=false;message='';persist();break;
    case 'next':switchGame((save.world+1)%WORLDS.length,save.level);return;
    default:return;
  }render();
});
// Pointer capture keeps drag events on the source tile. A click handles taps and keyboard input.
interface Drag { slot: number; pointer: number; x: number; y: number; source: HTMLElement; sources: HTMLElement[]; ghost: HTMLElement | null }
let drag: Drag | null = null;
let suppressClick = false;
app.addEventListener('pointerdown', event => {
  suppressClick = false;
  const target = event.target;
  if (!(target instanceof Element) || event.button !== 0 || !event.isPrimary || drag || complete(game())) return;
  const source = target.closest<HTMLElement>('[data-slot]');
  if (!source || (zoom && event.pointerType === 'touch')) return;
  const slot = Number(source.dataset.slot);
  const slots = new Set(groupFor(game(), slot, LEVELS[save.level].cols));
  const sources = [...app.querySelectorAll<HTMLElement>('[data-slot]')].filter(el => slots.has(Number(el.dataset.slot)));
  drag = { slot, pointer: event.pointerId, x: event.clientX, y: event.clientY, source, sources, ghost: null };
  source.setPointerCapture(event.pointerId);
});
app.addEventListener('pointermove', event => {
  if (!drag || drag.pointer !== event.pointerId) return;
  if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 7) {
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    for (const source of drag.sources) {
      const rect = source.getBoundingClientRect();
      const tile = document.createElement('div');
      tile.className = source.className;
      tile.classList.remove('selected');
      tile.style.cssText = source.style.cssText;
      Object.assign(tile.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' });
      ghost.append(tile);
      source.classList.add('dragging');
    }
    document.body.append(ghost); drag.ghost = ghost;
  }
  if (drag.ghost) {
    drag.ghost.style.left = (event.clientX - drag.x) + 'px';
    drag.ghost.style.top = (event.clientY - drag.y) + 'px';
    event.preventDefault();
  }
});
function clearDrag() {
  if (!drag) return;
  const current = drag; drag = null;
  current.ghost?.remove();
  for (const source of current.sources) source.classList.remove('dragging');
  if (current.source.hasPointerCapture(current.pointer)) current.source.releasePointerCapture(current.pointer);
}
app.addEventListener('pointerup', event => {
  if (!drag || drag.pointer !== event.pointerId) return;
  const { slot, ghost } = drag;
  const destination = ghost ? document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-slot]') : null;
  clearDrag();
  if (ghost) { suppressClick = true; event.preventDefault(); if (destination) trySwap(slot, Number(destination.dataset.slot)); }
});
app.addEventListener('click', event => { if (suppressClick && event.detail !== 0) { suppressClick = false; event.stopImmediatePropagation(); event.preventDefault(); } }, true);
app.addEventListener('pointercancel', event => { if (drag?.pointer === event.pointerId) clearDrag(); });
app.addEventListener('lostpointercapture', event => { if (drag?.pointer === event.pointerId) clearDrag(); });
game();persist();render();
function updateOfflineStatus(text:string){offlineStatus=text;const el=app.querySelector('.offline');if(el)el.textContent=text;}
if ('serviceWorker' in navigator) {
  const workers = navigator.serviceWorker;
  let controller = workers.controller;
  let reloading = false;
  workers.addEventListener('controllerchange', () => {
    const next = workers.controller;
    if (controller && next && next !== controller && !reloading) {
      reloading = true;
      window.location.reload();
    }
    controller = next;
  });
  workers.register('./sw.js', { updateViaCache: 'none' }).then(registration => {
    const check = () => { if (document.visibilityState === 'visible') void registration.update().catch(() => {}); };
    if (controller) check();
    document.addEventListener('visibilitychange', check);
    return workers.ready;
  }).then(() => updateOfflineStatus('● Офлайн готово')).catch(() => updateOfflineStatus('Офлайн недоступний'));
} else updateOfflineStatus('Офлайн недоступний');
