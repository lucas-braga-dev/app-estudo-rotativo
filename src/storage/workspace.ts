import type { Discipline, DisciplineCategory, ListItem, Preference, StudyList, StudySession } from '../domain/models';
import {
  nextPendingItemId,
  orderedListItems,
  pendingAfterRemoval,
  reorderListItems,
  suggestCircularOrder,
} from '../domain/rotation';
import type { EstudoRotativoDatabase } from './database';
import { queueCreation } from './creationOutbox';

export const ACTIVE_LIST_PREFERENCE = 'activeListId';
export const DEFERRED_ACTIVE_LIST = 'deferredAccountActiveListId';
export const TUTORIAL_COMPLETED_PREFERENCE = 'tutorialCompleted';

export function deletedListPreference(listId: string): string {
  return `deletedList:${listId}`;
}

export async function setAccountActiveList(target: EstudoRotativoDatabase, listId: string | null): Promise<void> {
  const open = await target.sessions.where('status').equals('aberta').first();
  await target.preferences.put({ key: open ? DEFERRED_ACTIVE_LIST : ACTIVE_LIST_PREFERENCE, value: listId });
}

const colorPalette = [
  '#165944',
  '#285a8e',
  '#784917',
  '#7b3f68',
  '#52661f',
  '#8a3f35',
  '#306b73',
  '#614d8e',
];

export interface Workspace {
  disciplines: Discipline[];
  lists: StudyList[];
  listItems: ListItem[];
  sessions: StudySession[];
  activeListId: string | null;
  tutorialCompleted: boolean;
}

function requiredName(name: string, entity: string): string {
  const normalized = name.trim();
  if (!normalized) throw new Error(`Informe o nome ${entity}.`);
  return normalized;
}

function validColor(color: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error('Escolha uma cor válida.');
  return color;
}

export function randomColor(): string {
  const [value] = crypto.getRandomValues(new Uint32Array(1));
  return colorPalette[value % colorPalette.length];
}

export async function loadWorkspace(target: EstudoRotativoDatabase): Promise<Workspace> {
  return target.transaction('r', [
    target.disciplines, target.studyLists, target.listItems, target.preferences, target.sessions,
  ], async () => {
    const [disciplines, lists, listItems, activeList, tutorialCompleted, sessions] = await Promise.all([
      target.disciplines.orderBy('createdAt').toArray(),
      target.studyLists.orderBy('createdAt').toArray(),
      target.listItems.toArray(),
      target.preferences.get(ACTIVE_LIST_PREFERENCE),
      target.preferences.get(TUTORIAL_COMPLETED_PREFERENCE),
      target.sessions.toArray(),
    ]);

    return {
      disciplines,
      lists,
      listItems,
      sessions,
      activeListId: typeof activeList?.value === 'string' ? activeList.value : null,
      tutorialCompleted: tutorialCompleted?.value === true,
    };
  });
}

export async function ensureNoOpenSession(target: EstudoRotativoDatabase) {
  if (await target.sessions.where('status').equals('aberta').first()) {
    throw new Error('Conclua a sessão aberta antes de iniciar outra ou alterar listas.');
  }
}

export async function createList(
  target: EstudoRotativoDatabase,
  name: string,
  color = randomColor(),
  now = Date.now(),
  { activate = true } = {},
): Promise<StudyList> {
  const list: StudyList = {
    id: crypto.randomUUID(),
    name: requiredName(name, 'da lista'),
    color: validColor(color),
    pendingItemId: null,
    createdAt: now,
  };

  await target.transaction('rw', [
    target.studyLists, target.preferences, target.sessions, target.initialImports, target.creationOutbox,
  ], async () => {
    await ensureNoOpenSession(target);
    const latest = await target.studyLists.orderBy('createdAt').last();
    list.createdAt = Math.max(now, (latest?.createdAt ?? now - 1) + 1);
    await target.studyLists.add(list);
    await queueCreation(target, 'lists', list.id);
    if (activate) await target.preferences.put({ key: ACTIVE_LIST_PREFERENCE, value: list.id });
  });

  return list;
}

export async function selectList(target: EstudoRotativoDatabase, listId: string): Promise<void> {
  await target.transaction('rw', [target.studyLists, target.preferences, target.sessions], async () => {
    await ensureNoOpenSession(target);
    if (!(await target.studyLists.get(listId))) throw new Error('A lista selecionada não existe.');
    await target.preferences.put({ key: ACTIVE_LIST_PREFERENCE, value: listId });
  });
}

export async function deleteList(target: EstudoRotativoDatabase, listId: string): Promise<void> {
  await target.transaction('rw', [
    target.studyLists, target.listItems, target.preferences, target.sessions, target.creationOutbox,
  ], async () => {
    await ensureNoOpenSession(target);
    const list = await target.studyLists.get(listId);
    if (!list) return;

    await target.sessions.where('listId').equals(listId).modify({ deletedListColor: list.color });
    await target.listItems.where('listId').equals(listId).delete();
    await target.studyLists.delete(listId);
    const queued = await target.creationOutbox.get(listId);
    if (queued && !queued.payload) await target.creationOutbox.delete(listId);
    await target.preferences.put({ key: deletedListPreference(listId), value: true });
    const active = await target.preferences.get(ACTIVE_LIST_PREFERENCE);
    if (active?.value === listId) await target.preferences.delete(ACTIVE_LIST_PREFERENCE);
  });
}

export async function updateListDetails(
  target: EstudoRotativoDatabase,
  listId: string,
  name: string,
  color: string,
): Promise<void> {
  const changes = { name: requiredName(name, 'da lista'), color: validColor(color) };
  await target.transaction('rw', target.studyLists, target.sessions, async () => {
    await ensureNoOpenSession(target);
    if ((await target.studyLists.update(listId, changes)) === 0) {
      throw new Error('A lista não foi encontrada.');
    }
  });
}

export async function createDiscipline(
  target: EstudoRotativoDatabase,
  name: string,
  category: DisciplineCategory,
  color = randomColor(),
  now = Date.now(),
): Promise<Discipline> {
  const discipline: Discipline = {
    id: crypto.randomUUID(),
    name: requiredName(name, 'da disciplina'),
    category,
    color: validColor(color),
    createdAt: now,
  };

  await target.transaction('rw', [target.disciplines, target.sessions, target.initialImports, target.creationOutbox], async () => {
    await ensureNoOpenSession(target);
    const latest = await target.disciplines.orderBy('createdAt').last();
    discipline.createdAt = Math.max(now, (latest?.createdAt ?? now - 1) + 1);
    await target.disciplines.add(discipline);
    await queueCreation(target, 'disciplines', discipline.id);
  });

  return discipline;
}

async function disciplinesForItems(
  target: EstudoRotativoDatabase,
  items: ListItem[],
): Promise<Discipline[]> {
  const stored = await target.disciplines.bulkGet(items.map((item) => item.disciplineId));
  if (stored.some((discipline) => !discipline)) {
    throw new Error('Uma disciplina vinculada à lista não foi encontrada.');
  }
  return stored as Discipline[];
}

export async function addDisciplineToList(
  target: EstudoRotativoDatabase,
  listId: string,
  disciplineId: string,
): Promise<void> {
  await target.transaction('rw', [target.studyLists, target.listItems, target.disciplines, target.sessions], async () => {
    await ensureNoOpenSession(target);
    const list = await target.studyLists.get(listId);
    if (!list) throw new Error('A lista não foi encontrada.');
    if (!(await target.disciplines.get(disciplineId))) throw new Error('A disciplina não foi encontrada.');

    const current = orderedListItems(await target.listItems.where('listId').equals(listId).toArray());
    if (current.some((item) => item.disciplineId === disciplineId)) {
      throw new Error('Esta disciplina já está na lista.');
    }

    const item = {
      id: crypto.randomUUID(),
      listId,
      disciplineId,
      position: current.length,
      originalPosition: current.length,
    };
    const pendingItemId = current.some((currentItem) => currentItem.id === list.pendingItemId)
      ? list.pendingItemId
      : current[0]?.id ?? item.id;

    await target.listItems.add(item);
    await target.studyLists.update(listId, { pendingItemId });
  });
}

export async function saveListConfiguration(
  target: EstudoRotativoDatabase,
  listId: string,
  name: string,
  color: string,
  items: ListItem[],
  disciplines: Discipline[],
  pendingItemId: string | null,
  disciplineNames: ReadonlyMap<string, string> = new Map(),
  restartRotation = false,
): Promise<void> {
  await target.transaction('rw', [
    target.studyLists, target.listItems, target.disciplines, target.sessions, target.initialImports, target.creationOutbox,
  ], async () => {
    await ensureNoOpenSession(target);
    const list = await target.studyLists.get(listId);
    if (!list) throw new Error('A lista não foi encontrada.');

    const ordered = items.map((item, position) => ({ ...item, listId, position }));
    const relatedDisciplines = ordered.map((item) => {
      const discipline = disciplines.find((candidate) => candidate.id === item.disciplineId);
      if (!discipline) throw new Error('Uma disciplina vinculada à lista não foi encontrada.');
      return discipline;
    });
    let createdAt = Math.max(
      Date.now(),
      ((await target.disciplines.orderBy('createdAt').last())?.createdAt ?? Date.now() - 1) + 1,
    );

    for (const discipline of relatedDisciplines) {
      const newName = disciplineNames.get(discipline.id);
      const changes = {
        color: validColor(discipline.color),
        ...(newName === undefined ? {} : { name: requiredName(newName, 'da disciplina') }),
      };
      if (await target.disciplines.get(discipline.id)) {
        await target.disciplines.update(discipline.id, changes);
      } else {
        await target.disciplines.add({
          ...discipline, ...changes, name: changes.name ?? requiredName(discipline.name, 'da disciplina'), createdAt,
        });
        await queueCreation(target, 'disciplines', discipline.id);
        createdAt += 1;
      }
    }

    const storedItems = await target.listItems.where('listId').equals(listId).toArray();
    const retainedIds = new Set(ordered.map((item) => item.id));
    await target.listItems.bulkDelete(storedItems.filter((item) => !retainedIds.has(item.id)).map((item) => item.id));
    await target.listItems.bulkPut(ordered);
    const nextPendingItemId = pendingItemId && ordered.some((item) => item.id === pendingItemId)
      ? pendingItemId
      : ordered[0]?.id ?? null;
    await target.studyLists.update(listId, {
      name: requiredName(name, 'da lista'),
      color: validColor(color),
      pendingItemId: nextPendingItemId,
      ...(restartRotation && { rotationTurn: { generation: crypto.randomUUID(), step: 0 } }),
    });
  });
}

export async function updateDisciplineColor(
  target: EstudoRotativoDatabase,
  disciplineId: string,
  color: string,
): Promise<void> {
  await target.transaction('rw', target.disciplines, target.sessions, async () => {
    await ensureNoOpenSession(target);
    if ((await target.disciplines.update(disciplineId, { color: validColor(color) })) === 0) {
      throw new Error('A disciplina não foi encontrada.');
    }
  });
}

export async function saveListOrder(
  target: EstudoRotativoDatabase,
  listId: string,
  orderedIds: string[],
): Promise<void> {
  await target.transaction('rw', [target.studyLists, target.listItems, target.sessions], async () => {
    await ensureNoOpenSession(target);
    const list = await target.studyLists.get(listId);
    if (!list) throw new Error('A lista não foi encontrada.');
    const current = await target.listItems.where('listId').equals(listId).toArray();
    const ordered = reorderListItems(current, orderedIds).map((item, position) => ({
      ...item,
      originalPosition: position,
    }));
    const pendingItemId = ordered.some((item) => item.id === list.pendingItemId)
      ? list.pendingItemId
      : ordered[0]?.id ?? null;
    await target.listItems.bulkPut(ordered);
    await target.studyLists.update(listId, { pendingItemId });
  });
}

export async function applySuggestedOrder(
  target: EstudoRotativoDatabase,
  listId: string,
): Promise<void> {
  await target.transaction('rw', [target.studyLists, target.listItems, target.disciplines, target.sessions], async () => {
    await ensureNoOpenSession(target);
    const list = await target.studyLists.get(listId);
    if (!list) throw new Error('A lista não foi encontrada.');
    const items = orderedListItems(await target.listItems.where('listId').equals(listId).toArray());
    const suggestion = suggestCircularOrder(await disciplinesForItems(target, items));
    const itemByDiscipline = new Map(items.map((item) => [item.disciplineId, item]));
    const ordered = suggestion.map((discipline, position) => ({
      ...itemByDiscipline.get(discipline.id)!,
      position,
    }));
    const pendingItemId = ordered.some((item) => item.id === list.pendingItemId)
      ? list.pendingItemId
      : ordered[0]?.id ?? null;
    await target.listItems.bulkPut(ordered);
    await target.studyLists.update(listId, { pendingItemId });
  });
}

export async function restoreOriginalOrder(
  target: EstudoRotativoDatabase,
  listId: string,
): Promise<void> {
  await target.transaction('rw', [target.studyLists, target.listItems, target.sessions], async () => {
    await ensureNoOpenSession(target);
    const list = await target.studyLists.get(listId);
    if (!list) throw new Error('A lista não foi encontrada.');
    const items = await target.listItems.where('listId').equals(listId).toArray();
    const ordered = items
      .sort((first, second) => first.originalPosition - second.originalPosition || first.id.localeCompare(second.id))
      .map((item, position) => ({ ...item, position }));
    const pendingItemId = ordered.some((item) => item.id === list.pendingItemId)
      ? list.pendingItemId
      : ordered[0]?.id ?? null;
    await target.listItems.bulkPut(ordered);
    await target.studyLists.update(listId, { pendingItemId });
  });
}

export async function removeListItem(
  target: EstudoRotativoDatabase,
  listId: string,
  itemId: string,
): Promise<void> {
  await target.transaction('rw', [target.studyLists, target.listItems, target.sessions], async () => {
    await ensureNoOpenSession(target);
    const list = await target.studyLists.get(listId);
    if (!list) throw new Error('A lista não foi encontrada.');
    const ordered = orderedListItems(await target.listItems.where('listId').equals(listId).toArray());
    if (!ordered.some((item) => item.id === itemId)) throw new Error('O item não foi encontrado.');
    const pendingItemId = pendingAfterRemoval(ordered, list.pendingItemId, itemId);
    const survivors = ordered
      .filter((item) => item.id !== itemId)
      .map((item, position) => ({ ...item, position, originalPosition: position }));

    await target.listItems.delete(itemId);
    await target.listItems.bulkPut(survivors);
    await target.studyLists.update(listId, { pendingItemId });
  });
}

export async function restartListRotation(
  target: EstudoRotativoDatabase,
  listId: string,
): Promise<void> {
  await target.transaction('rw', [target.studyLists, target.listItems, target.sessions], async () => {
    await ensureNoOpenSession(target);
    const list = await target.studyLists.get(listId);
    if (!list) throw new Error('A lista não foi encontrada.');
    const items = orderedListItems(await target.listItems.where('listId').equals(listId).toArray());
    await target.studyLists.update(listId, {
      pendingItemId: items[0]?.id ?? null,
      rotationTurn: { generation: crypto.randomUUID(), step: 0 },
    });
  });
}

export async function advanceListRotation(
  target: EstudoRotativoDatabase,
  listId: string,
): Promise<void> {
  await target.transaction('rw', [target.studyLists, target.listItems, target.sessions], async () => {
    await ensureNoOpenSession(target);
    const list = await target.studyLists.get(listId);
    if (!list) throw new Error('A lista não foi encontrada.');
    const items = await target.listItems.where('listId').equals(listId).toArray();
    await target.studyLists.update(listId, {
      pendingItemId: nextPendingItemId(items, list.pendingItemId),
      rotationTurn: { generation: crypto.randomUUID(), step: 0 },
    });
  });
}

export async function clearWorkspace(target: EstudoRotativoDatabase): Promise<void> {
  await target.transaction('rw', [
    target.disciplines, target.studyLists, target.listItems, target.sessions, target.preferences,
    target.initialImports, target.receivedRevisions, target.sessionOutbox, target.creationOutbox,
  ], async () => {
    await Promise.all([
      target.disciplines.clear(),
      target.studyLists.clear(),
      target.listItems.clear(),
      target.sessions.clear(),
      target.preferences.clear(),
      target.initialImports.clear(),
      target.receivedRevisions.clear(),
      target.sessionOutbox.clear(),
      target.creationOutbox.clear(),
    ]);
  });
}

export async function completeTutorial(target: EstudoRotativoDatabase): Promise<void> {
  await target.transaction('rw', [target.studyLists, target.listItems, target.preferences, target.sessions], async () => {
    await ensureNoOpenSession(target);
    const active = await target.preferences.get(ACTIVE_LIST_PREFERENCE);
    const activeListId = typeof active?.value === 'string' ? active.value : null;
    if (!activeListId || !(await target.studyLists.get(activeListId))) {
      throw new Error('Crie e selecione uma lista para concluir.');
    }
    if ((await target.listItems.where('listId').equals(activeListId).count()) === 0) {
      throw new Error('Adicione ao menos uma disciplina para concluir.');
    }
    const preference: Preference = { key: TUTORIAL_COMPLETED_PREFERENCE, value: true };
    await target.preferences.put(preference);
  });
}
