import type { Discipline, ListItem, RotationCompletion, RotationTurn, StudyList } from './models';

export function currentRotationTurn(list: StudyList): RotationTurn {
  // Older copies of the same list must agree on the first turn after updating.
  return list.rotationTurn ?? { generation: list.id, step: 0 };
}

export function rotationAfterCompletion(
  list: StudyList,
  items: ListItem[],
  completion: RotationCompletion,
): Pick<StudyList, 'pendingItemId' | 'rotationTurn'> | undefined {
  const turn = currentRotationTurn(list);
  if (turn.generation !== completion.generation || turn.step !== completion.step) return;

  const pending = pendingListItem(items, list.pendingItemId);
  if (pending?.id !== completion.itemId) return;

  return {
    pendingItemId: nextPendingItemId(items, pending.id),
    rotationTurn: { generation: turn.generation, step: turn.step + 1 },
  };
}

export function pendingListItem(items: ListItem[], pendingItemId: string | null): ListItem | undefined {
  return items.find((item) => item.id === pendingItemId) ?? orderedListItems(items)[0];
}

export function orderedListItems(items: ListItem[]): ListItem[] {
  return [...items].sort((first, second) => first.position - second.position || first.id.localeCompare(second.id));
}

export function suggestCircularOrder(disciplines: Discipline[]): Discipline[] {
  const byRegistration = (first: Discipline, second: Discipline) =>
    first.createdAt - second.createdAt || first.id.localeCompare(second.id);
  const humanas = disciplines.filter((discipline) => discipline.category === 'humanas').sort(byRegistration);
  const exatas = disciplines.filter((discipline) => discipline.category === 'exatas').sort(byRegistration);

  if (humanas.length === 0) return exatas;
  if (exatas.length === 0) return humanas;

  const majority = humanas.length >= exatas.length ? humanas : exatas;
  const minority = majority === humanas ? exatas : humanas;
  const baseSize = Math.floor(majority.length / minority.length);
  const remainder = majority.length % minority.length;
  const suggestion: Discipline[] = [];
  let majorityIndex = 0;

  minority.forEach((minorityDiscipline, index) => {
    const segmentSize = baseSize + (index >= minority.length - remainder ? 1 : 0);
    suggestion.push(...majority.slice(majorityIndex, majorityIndex + segmentSize), minorityDiscipline);
    majorityIndex += segmentSize;
  });

  return suggestion;
}

export function reorderListItems(items: ListItem[], orderedIds: string[]): ListItem[] {
  const ordered = orderedListItems(items);
  const knownIds = new Set(ordered.map((item) => item.id));

  if (
    orderedIds.length !== ordered.length ||
    new Set(orderedIds).size !== orderedIds.length ||
    orderedIds.some((id) => !knownIds.has(id))
  ) {
    throw new Error('A ordem informada não corresponde aos itens da lista.');
  }

  const byId = new Map(ordered.map((item) => [item.id, item]));
  return orderedIds.map((id, position) => ({ ...byId.get(id)!, position }));
}

export function nextPendingItemId(items: ListItem[], pendingItemId: string | null): string | null {
  const ordered = orderedListItems(items);
  if (ordered.length === 0) return null;

  const pendingIndex = ordered.findIndex((item) => item.id === pendingItemId);
  if (pendingIndex === -1) return ordered[0].id;
  return ordered[(pendingIndex + 1) % ordered.length].id;
}

export function pendingAfterRemoval(
  items: ListItem[],
  pendingItemId: string | null,
  removedItemId: string,
): string | null {
  const ordered = orderedListItems(items);
  const survivors = ordered.filter((item) => item.id !== removedItemId);
  if (survivors.length === 0) return null;
  if (pendingItemId !== removedItemId && survivors.some((item) => item.id === pendingItemId)) {
    return pendingItemId;
  }

  const removedIndex = ordered.findIndex((item) => item.id === removedItemId);
  if (removedIndex === -1) return survivors[0].id;

  for (let offset = 1; offset <= ordered.length; offset += 1) {
    const candidate = ordered[(removedIndex + offset) % ordered.length];
    if (candidate.id !== removedItemId) return candidate.id;
  }

  return survivors[0].id;
}
