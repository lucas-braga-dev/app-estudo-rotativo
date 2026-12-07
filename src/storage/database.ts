import Dexie, { type Table } from 'dexie';
import type { ImportState } from './initialImport';
import type { ReceivedRevision } from './workspaceRevisions';
import type { QueuedSession } from './sessionOutbox';
import type { QueuedCreation } from './creationOutbox';
import type {
  Discipline,
  ListItem,
  Preference,
  StudyList,
  StudySession,
} from '../domain/models';

export const DATABASE_NAME = 'estudo-rotativo';

export const versionOneStores = {
  disciplines: '&id, name, createdAt',
  studyLists: '&id, createdAt',
  listItems: '&id, listId, disciplineId, [listId+position]',
  sessions: '&id, status, disciplineId, listId, registeredAt, startedAt',
};

export class EstudoRotativoDatabase extends Dexie {
  disciplines!: Table<Discipline, string>;
  studyLists!: Table<StudyList, string>;
  listItems!: Table<ListItem, string>;
  sessions!: Table<StudySession, string>;
  preferences!: Table<Preference, string>;
  initialImports!: Table<ImportState, string>;
  receivedRevisions!: Table<ReceivedRevision, [string, string]>;
  sessionOutbox!: Table<QueuedSession, string>;
  creationOutbox!: Table<QueuedCreation, string>;

  constructor(name = DATABASE_NAME) {
    super(name);

    this.version(1).stores(versionOneStores);
    this.version(2).stores({
      ...versionOneStores,
      preferences: '&key',
    });
    this.version(3).stores({
      ...versionOneStores,
      preferences: '&key',
    }).upgrade((transaction) => transaction.table('listItems').toCollection().modify((item: ListItem) => {
      item.originalPosition ??= item.position;
    }));
    this.version(4).stores({
      initialImports: '&accountId',
    });
    this.version(5).stores({
      receivedRevisions: '[accountId+revision]',
    });
    this.version(6).stores({
      sessionOutbox: '&sessionId, accountId',
    });
    this.version(7).stores({
      creationOutbox: '&id, accountId',
    });
  }
}

export const database = new EstudoRotativoDatabase();

export function buildSmokeSession(now = Date.now(), id = crypto.randomUUID()): StudySession {
  const endedAt = new Date(now);
  const startedAt = new Date(now - 5 * 60 * 1000);

  return {
    id,
    status: 'concluida',
    topic: 'Registro fictício de verificação',
    type: 'teorica',
    startedAt: startedAt.toISOString(),
    startOffset: startedAt.getTimezoneOffset(),
    endedAt: endedAt.toISOString(),
    endOffset: endedAt.getTimezoneOffset(),
    notes: 'Registro local usado para validar a base da PWA.',
    registeredAt: now,
    listId: null,
    disciplineId: null,
    freeDiscipline: null,
  };
}

export async function createSmokeSession(
  target: EstudoRotativoDatabase,
  now = Date.now(),
): Promise<StudySession> {
  const session = buildSmokeSession(now);
  await target.sessions.add(session);
  return session;
}

export async function listSessions(
  target: EstudoRotativoDatabase,
): Promise<StudySession[]> {
  return target.sessions.orderBy('registeredAt').reverse().toArray();
}
