import type { EstudoRotativoDatabase } from './database';
import type { CompletedImport } from './initialImport';

const recordKinds = ['disciplines', 'lists', 'listItems', 'sessions'] as const;
type RecordKind = typeof recordKinds[number];

type RemoteChange =
  | { kind: 'activeListId'; value: string | null }
  | { kind: RecordKind; id: string; value: Record<string, unknown> | null };

interface WorkspaceRevision {
  revision: string;
  changes: RemoteChange[];
}

export interface RevisionPage {
  cursor: string;
  hasMore: boolean;
  revisions: WorkspaceRevision[];
}

export interface ReceivedRevision extends WorkspaceRevision {
  accountId: string;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isChange(change: unknown): change is RemoteChange {
  if (!isObject(change)) return false;
  if (change.kind === 'activeListId') return change.value === null || typeof change.value === 'string';
  return recordKinds.some((kind) => kind === change.kind)
    && typeof change.id === 'string'
    && (change.value === null || (isObject(change.value) && change.value.id === change.id));
}

export function parseRevisionPage(value: unknown, after: string): RevisionPage {
  const invalid = () => new Error('Resposta de revisões inválida.');
  if (!isObject(value) || value.version !== 1 || typeof value.hasMore !== 'boolean'
    || !Array.isArray(value.revisions)) throw invalid();

  let expected = BigInt(after);
  const revisions: WorkspaceRevision[] = [];
  for (const row of value.revisions as unknown[]) {
    expected += 1n;
    if (!isObject(row) || row.revision !== expected.toString()
      || !Array.isArray(row.changes) || !row.changes.length || !row.changes.every(isChange)) throw invalid();
    revisions.push({ revision: row.revision, changes: row.changes });
  }
  if (value.cursor !== expected.toString() || (value.hasMore && !revisions.length)) throw invalid();
  return { cursor: value.cursor, hasMore: value.hasMore, revisions };
}

export async function receiveWorkspaceRevisions(
  target: EstudoRotativoDatabase,
  binding: CompletedImport,
  readPage: (accountId: string, after: string) => Promise<RevisionPage>,
): Promise<void> {
  const { accountId, completedAt } = binding;
  let after = binding.receivedCursor ?? '0';

  while (true) {
    const page = await readPage(accountId, after);
    const checkpoint = await target.transaction('rw', [target.initialImports, target.receivedRevisions], async () => {
      const current = await target.initialImports.get(accountId);
      if (!current || !('completedAt' in current) || current.completedAt !== completedAt) {
        throw new Error('O vínculo neste aparelho mudou durante a consulta.');
      }

      const cursor = current.receivedCursor ?? '0';
      if (cursor !== after) return { cursor, done: false };

      await target.receivedRevisions.bulkAdd(page.revisions.map((revision) => ({ ...revision, accountId })));
      await target.initialImports.put({
        ...current,
        receivedCursor: page.cursor,
        ...(page.hasMore ? {} : { lastRevisionReadAt: Date.now() }),
      });
      return { cursor: page.cursor, done: !page.hasMore };
    });
    if (checkpoint.done) return;
    after = checkpoint.cursor;
  }
}
