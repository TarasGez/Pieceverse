import { LEVELS, THEMES, SCENES, sceneIds, firstIncompleteScene, themeFor, sceneImage, newJoinedSlots, keyFor, countFor, newGame, swap, groupFor, joined, correctCount, complete, crop, parseSave, type Save, type Game } from './game.js';
const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Missing app root');
const app = root;
// New art has different piece identities. Keep the original save untouched.
const STORAGE = 'pieceverse-mystery-v2';
let storageAvailable = true;
let save: Save;
try { save = parseSave(localStorage.getItem(STORAGE)); } catch { save = parseSave(null); storageAvailable = false; }
let selected: number | null = null, hint = false, zoom = false, message = '';
let offlineStatus = 'Офлайн-кеш готується';
let view: 'worlds' | 'collection' | 'play' = 'worlds';
const currentKey = () => keyFor(save.world,save.level);
function game(): Game { return save.games[currentKey()] ??= newGame(countFor(save.level)); }
function persist() { try { localStorage.setItem(STORAGE,JSON.stringify(save)); } catch { storageAvailable = false; } }
function worldDone(w: number) { return save.unlocked.includes(w); }
function switchGame(w: number,l: number) {view='play';save.world=w;save.level=l;selected=null;hint=false;zoom=false;message='';game();persist();render();}
function openWorld(theme: number) {
  const id = firstIncompleteScene(save, theme);
  if (id === undefined) return;
  const preferred = save.games[keyFor(id,save.level)];
  const existing = LEVELS.findIndex((_,l)=>{const saved=save.games[keyFor(id,l)];return saved&&!complete(saved);});
  switchGame(id, preferred && !complete(preferred) ? save.level : existing>=0 ? existing : save.level);
  window.scrollTo(0,0);
}
function pieceStyle(id: number) { const {cols,rows}=LEVELS[save.level];const c=crop(id,cols,rows);return `background-image:url('${sceneImage(save.world)}');background-size:${c.size};background-position:${c.position}`; }
function seamClasses(g: Game, slot: number, cols: number): string {
  return [[slot - cols, 'join-top'], [slot + 1, 'join-right'], [slot + cols, 'join-bottom'], [slot - 1, 'join-left']]
    .filter(([neighbor]) => joined(g, slot, Number(neighbor), cols))
    .map(([, name]) => name).join(' ');
}
function header() {
  return `<header class="top"><button class="brand brand-button" data-action="worlds" aria-label="Pieceverse — світи"><span class="mark">✦</span> piece<span>verse</span></button><span class="offline">${offlineStatus}</span><button class="quiet" data-action="collection">Колекція <b>${save.unlocked.length}/${SCENES.length}</b></button></header>`;
}
function renderWorlds() {
  return `<section class="atlas"><p class="eyebrow">АТЛАС НЕВІДОМОГО</p><h1>Відкрий те, чого ще не бачив.</h1><p class="muted atlas-intro">Обери світ. Проходь рівні один за одним.</p>
  <div class="theme-grid">${THEMES.map((theme,i)=>{
    const next=firstIncompleteScene(save,i), completed=next===undefined;
    return `<button class="theme-card theme-${i}" data-folder="${i}" ${completed?'disabled':''}><span class="portal" aria-hidden="true">${theme.glyph}</span><span class="theme-info"><strong>${theme.title}</strong><span>${theme.clue}</span><small>${sceneIds(i).filter(worldDone).length} / ${sceneIds(i).length} пройдено · ${completed?'Світ завершено':'Рівень '+(next%4+1)}</small></span><span aria-hidden="true" class="theme-arrow">${completed?'✓':'›'}</span></button>`;
  }).join('')}</div></section>`;
}
function renderCollection() {
  const completed=SCENES.flatMap((scene,id)=>worldDone(id)?[`<article class="scene-card theme-${themeFor(id)}"><img src="${sceneImage(id)}" alt="" width="1200" height="900"><span class="scene-info"><strong>${scene.title}</strong><small>${THEMES[themeFor(id)].title}</small></span></article>`]:[]);
  return `<section class="atlas"><button class="back" data-action="worlds">← Усі світи</button><h1>Колекція</h1>${completed.length?`<div class="scene-grid">${completed.join('')}</div>`:'<p class="muted atlas-intro">Тут з’являться завершені картини.</p>'}</section>`;
}
function hintMove(g: Game, cols: number): [number, number] | null {
  for (let target=0;target<g.order.length;target++) {
    if(g.order[target]===target)continue;
    const source=g.order.indexOf(target);
    if(swap(g,source,target,cols)!==g)return [source,target];
  }
  return null;
}
function render() {
  if(view!=='play'){
    app.innerHTML=header()+(view==='worlds'?renderWorlds():renderCollection())+footer();
    return;
  }
  const g=game(), {cols,rows}=LEVELS[save.level], count=countFor(save.level), done=complete(g), correct=correctCount(g);
  const selectedGroup = new Set(selected === null ? [] : groupFor(g, selected, cols));
  const move=hint&&!done?hintMove(g,cols):null;
  const folder=themeFor(save.world), next=firstIncompleteScene(save,folder);
  const title=done?SCENES[save.world].title:THEMES[folder].title;
  app.innerHTML=header()+`<section class="play"><button class="back" data-action="worlds">← Усі світи</button><div class="play-head"><div><p class="eyebrow">РІВЕНЬ ${save.world%4+1} / 4</p><h2>${title}</h2></div><label class="difficulty">Складність<select id="level">${LEVELS.map((l,i)=>`<option value="${i}" ${save.level===i?'selected':''}>${l.name} · ${countFor(i)}</option>`).join('')}</select></label></div>
  <div class="progress-line"><progress max="${count}" value="${correct}" aria-label="Фрагментів на правильних місцях"></progress><b>${correct}/${count}</b></div>
  <div class="layout"><div class="board-scroll"><div class="board ${zoom?'zoom':''} ${done?'done':''}" style="--cols:${cols};--rows:${rows}" role="group" aria-label="Поле пазла">${g.order.map((id,slot)=>`<button class="tile ${selectedGroup.has(slot)?'selected':''} ${seamClasses(g, slot, cols)} ${move?.[0]===slot?'hint-source':''} ${move?.[1]===slot?'hint-target':''}" data-slot="${slot}" data-piece="${id}" aria-label="Фрагмент у комірці ${Math.floor(slot/cols)+1}, ${slot%cols+1}" aria-pressed="${selectedGroup.has(slot)}" style="${pieceStyle(id)}" ${done?'disabled':''}></button>`).join('')}</div></div>
  <aside class="tray-panel">${done?`<div class="success"><span>✦</span><p class="eyebrow">НОВА КАРТИНА ВІДКРИТА</p><h2>${SCENES[save.world].title}</h2><p>${next===undefined?'Світ завершено. Усі картини в колекції.':'Збережено до твоєї колекції.'}</p>${next===undefined?'<button class="primary" data-action="worlds">До всіх світів</button>':'<button class="primary" data-action="next">Наступний рівень</button><button data-action="worlds">До всіх світів</button>'}</div>`:`<p class="muted instructions">${hint?(move?'Перемісти підсвічений фрагмент до золотого контуру.':'Шукай сусідні фрагменти з однаковими деталями.'):('З’єднуй фрагменти. Правильні сусіди склеюються та рухаються разом.'+(zoom?' У збільшеному полі використовуй торкання.':''))}</p>`}</aside></div>
  <div class="controls"><button data-action="hint" aria-pressed="${hint}" ${done?'disabled':''}>${hint?'Сховати підказку':'Підказка'}</button><button data-action="shuffle" ${done?'disabled':''}>Перемішати</button><button data-action="zoom" aria-pressed="${zoom}">${zoom?'Зменшити поле':'Збільшити поле'}</button><button data-action="reset">Почати заново</button></div>
  <p class="status" role="status" aria-live="polite">${message || (!storageAvailable?'Не вдалося зберегти прогрес у цьому браузері.':done?'Пазл завершено.':selected!==null?'Обери другий фрагмент.':'Прогрес зберігається на цьому пристрої.')}</p></section>`+footer();
}
function footer(){return `<footer>PIECEVERSE · ${THEMES.length} світів · ${SCENES.length} прихованих сцен</footer>`;}
function animateMove(previous: Map<number, DOMRect>, joinedSlots: number[], done: boolean) {
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const tile of app.querySelectorAll<HTMLElement>('[data-slot]')){
    const prior=previous.get(Number(tile.dataset.piece));
    if(!prior)continue;
    const now=tile.getBoundingClientRect(), dx=prior.left-now.left, dy=prior.top-now.top;
    if((dx||dy)&&typeof tile.animate==='function')tile.animate([{transform:'translate('+dx+'px,'+dy+'px)',zIndex:2},{transform:'translate(0,0)',zIndex:2}],{duration:210,easing:'cubic-bezier(.2,.8,.2,1)'});
    if(joinedSlots.includes(Number(tile.dataset.slot)))tile.classList.add('snap');
  }
  if(done)app.querySelector('.board')?.classList.add('reveal');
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
  const previous = new Map([...app.querySelectorAll<HTMLElement>('[data-slot]')].map(tile=>[Number(tile.dataset.piece),tile.getBoundingClientRect()]));
  const joinedSlots=newJoinedSlots(before,after,LEVELS[save.level].cols);
  save.games[currentKey()] = after;
  if (complete(after) && !worldDone(save.world)) save.unlocked.push(save.world);
  selected = null; message = complete(after) ? 'Картину відкрито!' : joinedSlots.length ? 'Нові фрагменти з’єднано!' : 'Фрагменти поміняно місцями.';
  persist(); render(); animateMove(previous,joinedSlots,complete(after));
}
app.addEventListener('change',event=>{const el=event.target;if(el instanceof HTMLSelectElement&&el.id==='level')switchGame(save.world,Number(el.value));});
app.addEventListener('click',event=>{
  const target=event.target;if(!(target instanceof Element))return;const el=target.closest<HTMLButtonElement>('button');if(!el)return;
  if(el.dataset.folder!==undefined){openWorld(Number(el.dataset.folder));return;}
  if(el.dataset.slot!==undefined){choose(Number(el.dataset.slot));return;}
  switch(el.dataset.action){
    case 'worlds':view='worlds';window.scrollTo(0,0);break;
    case 'collection':view='collection';window.scrollTo(0,0);break;
    case 'hint':hint=!hint;break;
    case 'zoom':zoom=!zoom;break;
    case 'shuffle':save.games[currentKey()]=newGame(countFor(save.level));selected=null;message='';persist();break;
    case 'reset':if(!window.confirm('Почати цей пазл заново? Його поточний прогрес буде втрачено.'))return;save.games[currentKey()]=newGame(countFor(save.level));selected=null;hint=false;message='';persist();break;
    case 'next':{if(view!=='play'||!complete(game()))return;openWorld(themeFor(save.world));return;}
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
  if (view !== 'play' || !(target instanceof Element) || event.button !== 0 || !event.isPrimary || drag) return;
  const source = target.closest<HTMLElement>('[data-slot]');
  if (!source || complete(game()) || (zoom && event.pointerType === 'touch')) return;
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
      tile.classList.remove('selected','snap','hint-source','hint-target');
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
render();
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
