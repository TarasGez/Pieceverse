export const LEVELS = [
  { name: 'Легкий', cols: 4, rows: 3 },
  { name: 'Звичайний', cols: 8, rows: 6 },
  { name: 'Складний', cols: 12, rows: 9 },
  { name: 'Експерт', cols: 16, rows: 12 },
] as const;
export const THEMES = [
  { title: 'Таємниці природи', clue: 'Місця, де сама природа творить неможливе.', glyph: '✧' },
  { title: 'Міста, яких не існує', clue: 'Міські історії на межі реальності й фантазії.', glyph: '◇' },
  { title: 'За межами Землі', clue: 'Подорож у невідоме за межами знайомого неба.', glyph: '◎' },
  { title: 'Глибини', clue: 'Інший всесвіт під поверхнею води.', glyph: '≋' },
  { title: 'Забуті легенди', clue: 'Світ давніх міфів та неймовірних відкриттів.', glyph: '✦' },
] as const;
export const SCENES = [
  { title: 'Ліс тисячі вогнів', clue: 'Щось світиться серед тиші.' },
  { title: 'Кришталева брама', clue: 'Холод зберігає таємницю.' },
  { title: 'Каскад у хмарах', clue: 'Почуй силу стихії.' },
  { title: 'Серце вулкана', clue: 'Тепло пробивається крізь камінь.' },
  { title: 'Канал ліхтарів', clue: 'Місто оживає після заходу.' },
  { title: 'Експрес над дахами', clue: 'Дорога веде вище, ніж здається.' },
  { title: 'Собор у небі', clue: 'Тут гравітація не має влади.' },
  { title: 'Брама золотого ринку', clue: 'За порогом чекає інша епоха.' },
  { title: 'Під кільцями Сатурна', clue: 'Подивись на небо іншого світу.' },
  { title: 'Останній дослідник', clue: 'Хтось знайшов слід минулого.' },
  { title: 'Орбітальна перлина', clue: 'Щось обертається серед зірок.' },
  { title: 'Сад чужої планети', clue: 'Життя має незнайомі форми.' },
  { title: 'Корабель без часу', clue: 'Море пам’ятає більше за людей.' },
  { title: 'Танець медуз', clue: 'Світло рухається в темряві.' },
  { title: 'Палац припливів', clue: 'Архітектура, яку приховала вода.' },
  { title: 'Тихий велетень', clue: 'Під поверхнею є щось величезне.' },
  { title: 'Брама дракона', clue: 'Легенда має тінь.' },
  { title: 'Бібліотека годинникаря', clue: 'Час зберігає історії.' },
  { title: 'Кришталева цитадель', clue: 'Між кристалами заховано світло.' },
  { title: 'Святилище самурая', clue: 'Шлях веде крізь осінню тишу.' },
] as const;
export const SCENES_PER_THEME = 4;
export const sceneIds = (theme: number) => Number.isInteger(theme) && theme >= 0 && theme < THEMES.length
  ? Array.from({length: SCENES_PER_THEME}, (_, i) => theme * SCENES_PER_THEME + i) : [];
export const firstIncompleteScene = (save: Save, theme: number): number | undefined =>
  sceneIds(theme).find(scene => !save.unlocked.includes(scene));
export const themeFor = (scene: number) => Math.floor(scene / SCENES_PER_THEME);
export const sceneImage = (scene: number) => './scenes/' + String(scene + 1).padStart(2, '0') + (scene % SCENES_PER_THEME < 2 ? '.webp' : '.svg');
export const revealedImage = (save: Save, scene: number) => save.unlocked.includes(scene) ? sceneImage(scene) : null;
export interface Game { order: number[] }
export interface Save { world: number; level: number; games: Record<string, Game>; unlocked: number[] }
export const keyFor = (world: number, level: number) => `${world}:${level}`;
export const countFor = (level: number) => LEVELS[level].cols * LEVELS[level].rows;
export function shuffle<T>(values: readonly T[], random = Math.random): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export const correctCount = (game: Game) => game.order.reduce((n, id, slot) => n + Number(id === slot), 0);
export const complete = (game: Game) => correctCount(game) === game.order.length;
export function newGame(count: number, random = Math.random): Game {
  const game = { order: shuffle(Array.from({ length: count }, (_, i) => i), random) };
  if (count > 1 && complete(game)) [game.order[0], game.order[1]] = [game.order[1], game.order[0]];
  return game;
}
// Two board neighbors are joined only when their original image edges match in orientation.
export function joined(game: Game, a: number, b: number, cols: number): boolean {
  const n = game.order.length;
  if (!validIndex(a, n) || !validIndex(b, n)) return false;
  const dx = b % cols - a % cols, dy = Math.floor(b / cols) - Math.floor(a / cols);
  if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
  const first = game.order[a], second = game.order[b];
  return second % cols - first % cols === dx && Math.floor(second / cols) - Math.floor(first / cols) === dy;
}
export function groupFor(game: Game, slot: number, cols: number): number[] {
  if (!validIndex(slot, game.order.length)) return [];
  const group = new Set([slot]), pending = [slot];
  for (let i = 0; i < pending.length; i++) {
    const current = pending[i];
    for (const neighbor of [current - cols, current - 1, current + 1, current + cols]) {
      if (!group.has(neighbor) && joined(game, current, neighbor, cols)) {
        group.add(neighbor); pending.push(neighbor);
      }
    }
  }
  return [...group];
}
export function newJoinedSlots(before: Game, after: Game, cols: number): number[] {
  const prior = new Map(before.order.map((id, slot) => [id, slot]));
  const result = new Set<number>();
  for (let slot = 0; slot < after.order.length; slot++) {
    for (const neighbor of [slot + 1, slot + cols]) {
      if (!joined(after, slot, neighbor, cols)) continue;
      const a = prior.get(after.order[slot]), b = prior.get(after.order[neighbor]);
      if (a !== undefined && b !== undefined && !joined(before, a, b, cols)) {
        result.add(slot); result.add(neighbor);
      }
    }
  }
  return [...result];
}
function preservesJoins(before: Game, after: Game, cols: number): boolean {
  const positions = new Map(after.order.map((id, slot) => [id, slot]));
  return before.order.every((id, slot) => [slot + 1, slot + cols].every(neighbor => {
    if (!joined(before, slot, neighbor, cols)) return true;
    const a = positions.get(id), b = positions.get(before.order[neighbor]);
    return a !== undefined && b !== undefined && joined(after, a, b, cols);
  }));
}
export function swap(game: Game, from: number, to: number, cols: number): Game {
  const n = game.order.length;
  if (!Number.isInteger(cols) || cols < 1 || n % cols !== 0 || from === to || !validIndex(from, n) || !validIndex(to, n)) return game;
  const dx = to % cols - from % cols, dy = Math.floor(to / cols) - Math.floor(from / cols);
  const group = new Set(groupFor(game, from, cols));
  for (const slot of group) {
    const x = slot % cols + dx, y = Math.floor(slot / cols) + dy;
    if (x < 0 || x >= cols || y < 0 || y >= n / cols) return game;
  }
  const delta = dy * cols + dx, order = [...game.order];
  // Translate the group; each overlapping chain moves the displaced endpoint to its vacant start.
  for (const slot of group) order[slot + delta] = game.order[slot];
  for (const slot of group) {
    if (group.has(slot - delta)) continue;
    let end = slot + delta;
    while (group.has(end)) end += delta;
    order[slot] = game.order[end];
  }
  const after = { order };
  return preservesJoins(game, after, cols) ? after : game;
}
export function crop(id: number, cols: number, rows: number) {
  return { size: `${cols * 100}% ${rows * 100}%`, position: `${(id % cols) / (cols - 1) * 100}% ${Math.floor(id / cols) / (rows - 1) * 100}%` };
}
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const validIndex = (value: unknown, length: number): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < length;
function validIds(value: unknown, count: number): value is number[] {
  return Array.isArray(value) && value.every(id => validIndex(id, count)) && new Set(value).size === value.length;
}
export function parseSave(raw: string | null): Save {
  const fallback: Save = { world: 0, level: 0, games: {}, unlocked: [] };
  if (!raw) return fallback;
  try {
    const value: unknown = JSON.parse(raw);
    if (!record(value)) return fallback;
    if (validIndex(value.world, SCENES.length)) fallback.world = value.world;
    if (validIndex(value.level, LEVELS.length)) fallback.level = value.level;
    if (validIds(value.unlocked, SCENES.length)) fallback.unlocked = value.unlocked;
    if (!record(value.games)) return fallback;
    for (let w = 0; w < SCENES.length; w++) for (let l = 0; l < LEVELS.length; l++) {
      const key = keyFor(w, l), game = value.games[key], count = countFor(l);
      if (!record(game) || !validIds(game.order, count) || game.order.length !== count) continue;
      let order = game.order;
      // Migrate old tray saves: keep placed tiles and fill the remaining slots.
      if ('placed' in game) {
        if (!validIds(game.placed, count)) continue;
        const placed = new Set(game.placed);
        const unplaced = order.filter(id => !placed.has(id));
        let next = 0;
        order = order.map((_, slot) => placed.has(slot) ? slot : unplaced[next++]);
      }
      fallback.games[key] = { order };
      if (complete({ order }) && !fallback.unlocked.includes(w)) fallback.unlocked.push(w);
    }
  } catch { /* Corrupt or unavailable storage starts a fresh session. */ }
  return fallback;
}
