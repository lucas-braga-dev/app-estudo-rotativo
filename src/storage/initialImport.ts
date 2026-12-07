import type { Discipline, ListItem, StudyList, StudySession } from '../domain/models';
import type { EstudoRotativoDatabase } from './database';
import { ACTIVE_LIST_PREFERENCE, loadWorkspace } from './workspace';

export const DEFERRED_ACTIVE_LIST = 'deferredAccountActiveListId';

export interface ImportSnapshot {
  version: 1;
  disciplines: Discipline[];
  lists: StudyList[];
  listItems: ListItem[];
  sessions: StudySession[];
  activeListId: string | null;
}

export interface InitialImport {
  accountId: string;
  operationId: string;
  payload: ImportSnapshot;
}

export interface CompletedImport {
  accountId: string;
  completedAt: number;
  receivedCursor?: string;
  integratedRecordsCursor?: string;
  lastRevisionReadAt?: number;
}

export type ImportState = InitialImport | CompletedImport;

// Call after confirmation. An ambiguous response must be retried with the same payload.
export async function prepareInitialImport(
  target: EstudoRotativoDatabase,
  accountId: string,
): Promise<InitialImport> {
  return target.transaction('rw', [
    target.initialImports, target.disciplines, target.studyLists, target.listItems,
    target.sessions, target.preferences,
  ], async () => {
    const pending = await target.initialImports.get(accountId);
    if (pending && 'payload' in pending) return pending;
    if (await target.initialImports.count()) throw new Error('Já existe um vínculo neste aparelho.');

    const { disciplines, lists, listItems, sessions, activeListId } = await loadWorkspace(target);
    const operation: InitialImport = {
      accountId,
      operationId: crypto.randomUUID(),
      payload: {
        version: 1,
        disciplines,
        lists,
        listItems,
        sessions: sessions.filter((session) => session.status === 'concluida'),
        activeListId,
      },
    };
    await target.initialImports.add(operation);
    return operation;
  });
}

export async function applyInitialImport(
  target: EstudoRotativoDatabase,
  operation: InitialImport,
  snapshot: ImportSnapshot,
): Promise<void> {
  await target.transaction('rw', [
    target.initialImports, target.disciplines, target.studyLists, target.listItems,
    target.sessions, target.preferences,
  ], async () => {
    const pending = await target.initialImports.get(operation.accountId);
    if (pending && !('payload' in pending)) return;
    if (pending?.operationId !== operation.operationId) throw new Error('Vínculo local indisponível.');

    const sentListNames = new Map(operation.payload.lists.map(({ id, name }) => [id, name]));
    for (const list of snapshot.lists) {
      const local = await target.studyLists.get(list.id);
      if (!local && !sentListNames.has(list.id)) {
        await target.studyLists.add(list);
      } else if (local && local.name === sentListNames.get(list.id) && local.name !== list.name) {
        await target.studyLists.update(list.id, { name: list.name });
      }
    }

    // Keep changes made after confirmation, including removals from lists that were sent.
    const sentItemIds = new Set(operation.payload.listItems.map(({ id }) => id));
    for (const item of snapshot.listItems) {
      if (!sentItemIds.has(item.id) && !(await target.listItems.get(item.id))
        && await target.studyLists.get(item.listId)) await target.listItems.add(item);
    }
    for (const discipline of snapshot.disciplines) {
      if (!(await target.disciplines.get(discipline.id))) await target.disciplines.add(discipline);
    }
    for (const session of snapshot.sessions) {
      if (!(await target.sessions.get(session.id))) await target.sessions.add(session);
    }

    const activeId = snapshot.activeListId && await target.studyLists.get(snapshot.activeListId)
      ? snapshot.activeListId : null;
    const open = await target.sessions.where('status').equals('aberta').first();
    await target.preferences.put({
      key: open ? DEFERRED_ACTIVE_LIST : ACTIVE_LIST_PREFERENCE,
      value: activeId,
    });
    await target.initialImports.put({ accountId: operation.accountId, completedAt: Date.now() });
  });
}
