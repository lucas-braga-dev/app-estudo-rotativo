import type { Discipline, ListItem, StudyList, StudySession } from '../domain/models';
import type { EstudoRotativoDatabase } from './database';
import { loadWorkspace } from './workspace';

export interface InitialImport {
  accountId: string;
  operationId: string;
  payload: {
    version: 1;
    disciplines: Discipline[];
    lists: StudyList[];
    listItems: ListItem[];
    sessions: StudySession[];
    activeListId: string | null;
  };
}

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
    if (pending) return pending;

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
