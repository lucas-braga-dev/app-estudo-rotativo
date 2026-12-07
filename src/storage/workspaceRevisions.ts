import type { EstudoRotativoDatabase } from './database';
import type { CompletedImport } from './initialImport';
import type { StudySession } from '../domain/models';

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
): Promise<string> {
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
    if (checkpoint.done) return checkpoint.cursor;
    after = checkpoint.cursor;
  }
}

function isCompletedSession(value: Record<string, unknown>): value is Record<string, unknown> & StudySession {
  const isNullableString = (field: unknown) => field === null || typeof field === 'string';
  const completion = value.rotationCompletion;
  return typeof value.id === 'string' && value.status === 'concluida'
    && (value.type === 'teorica' || value.type === 'pratica')
    && typeof value.topic === 'string' && value.topic.trim().length > 0
    && typeof value.startedAt === 'string' && typeof value.endedAt === 'string'
    && Number.isFinite(Date.parse(value.startedAt)) && Number.isFinite(Date.parse(value.endedAt))
    && Date.parse(value.startedAt) <= Date.parse(value.endedAt)
    && Number.isInteger(value.startOffset) && Number.isInteger(value.endOffset)
    && Number.isSafeInteger(value.registeredAt) && typeof value.notes === 'string' && value.notes.length <= 500
    && isNullableString(value.listId) && isNullableString(value.disciplineId) && isNullableString(value.freeDiscipline)
    && (value.deletedListColor === undefined
      || (typeof value.deletedListColor === 'string' && /^#[0-9a-f]{6}$/i.test(value.deletedListColor)))
    && (completion === undefined || (isObject(completion) && typeof completion.itemId === 'string'
      && typeof completion.generation === 'string' && typeof completion.step === 'number'
      && Number.isSafeInteger(completion.step) && completion.step >= 0));
}

export async function integrateNewSessions(
  target: EstudoRotativoDatabase,
  binding: CompletedImport,
  through: string,
): Promise<void> {
  await target.transaction('rw', [
    target.initialImports, target.receivedRevisions, target.sessions, target.disciplines,
  ], async () => {
    const current = await target.initialImports.get(binding.accountId);
    if (!current || !('completedAt' in current) || current.completedAt !== binding.completedAt
      || BigInt(through) > BigInt(current.receivedCursor ?? '0')) {
      throw new Error('A consulta já não corresponde a este vínculo.');
    }
    const limit = BigInt(through);
    if (limit <= BigInt(current.integratedSessionCursor ?? '0')) return;

    const latest = new Map<string, { revision: bigint; value: Record<string, unknown> | null }>();
    const revisions = await target.receivedRevisions.where('accountId').equals(binding.accountId).toArray();
    for (const { revision, changes } of revisions) {
      const position = BigInt(revision);
      if (position > limit) continue;
      for (const change of changes) {
        if (change.kind !== 'sessions') continue;
        const previous = latest.get(change.id);
        if (!previous || position > previous.revision) {
          latest.set(change.id, { revision: position, value: change.value });
        }
      }
    }

    let blockedByDiscipline = false;
    for (const [id, { value }] of latest) {
      if (!value || !isCompletedSession(value) || await target.sessions.get(id)) continue;
      if (value.disciplineId !== null && !(await target.disciplines.get(value.disciplineId))) {
        blockedByDiscipline = true;
        continue;
      }
      // Import this history entry without advancing rotation again.
      await target.sessions.add(value);
    }
    if (!blockedByDiscipline) await target.initialImports.put({ ...current, integratedSessionCursor: through });
  });
}
