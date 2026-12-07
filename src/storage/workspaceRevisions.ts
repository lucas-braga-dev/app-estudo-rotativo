import type { EstudoRotativoDatabase } from './database';
import type { CompletedImport } from './initialImport';
import type { Discipline, ListItem, RotationTurn, StudyList, StudySession } from '../domain/models';
import { currentRotationTurn, orderedListItems } from '../domain/rotation';
import { deletedListPreference, setAccountActiveList } from './workspace';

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

function isDiscipline(value: Record<string, unknown>): value is Record<string, unknown> & Discipline {
  return typeof value.id === 'string' && typeof value.name === 'string' && value.name.trim().length > 0
    && (value.category === 'humanas' || value.category === 'exatas')
    && typeof value.color === 'string' && /^#[0-9a-f]{6}$/i.test(value.color)
    && Number.isSafeInteger(value.createdAt);
}

function isPosition(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isRotationTurn(value: unknown): value is Record<string, unknown> & RotationTurn {
  return isObject(value) && typeof value.generation === 'string' && isPosition(value.step);
}

function isStudyList(value: Record<string, unknown>): value is Record<string, unknown> & StudyList {
  return typeof value.id === 'string' && typeof value.name === 'string' && value.name.trim().length > 0
    && typeof value.color === 'string' && /^#[0-9a-f]{6}$/i.test(value.color)
    && Number.isSafeInteger(value.createdAt)
    && (value.pendingItemId === null || typeof value.pendingItemId === 'string')
    && (value.rotationTurn === undefined || isRotationTurn(value.rotationTurn));
}

function isListItem(value: Record<string, unknown>): value is Record<string, unknown> & ListItem {
  return typeof value.id === 'string' && typeof value.listId === 'string'
    && typeof value.disciplineId === 'string' && isPosition(value.position) && isPosition(value.originalPosition);
}

type RevisedRecord = { revision: bigint; value: Record<string, unknown> | null };

function sameRotationOrder(local: ListItem[], remote: ListItem[]): boolean {
  const localOrder = orderedListItems(local);
  const remoteOrder = orderedListItems(remote);
  return localOrder.length === remoteOrder.length && localOrder.every((item, index) =>
    item.id === remoteOrder[index].id && item.disciplineId === remoteOrder[index].disciplineId,
  );
}

export async function integrateNewRecords(
  target: EstudoRotativoDatabase,
  binding: CompletedImport,
  through: string,
): Promise<void> {
  await target.transaction('rw', [
    target.initialImports, target.receivedRevisions, target.sessions, target.disciplines,
    target.studyLists, target.listItems, target.preferences, target.sessionOutbox,
  ], async () => {
    const current = await target.initialImports.get(binding.accountId);
    if (!current || !('completedAt' in current) || current.completedAt !== binding.completedAt
      || BigInt(through) > BigInt(current.receivedCursor ?? '0')) {
      throw new Error('A consulta já não corresponde a este vínculo.');
    }
    const limit = BigInt(through);
    if (limit <= BigInt(current.integratedRotationCursor ?? '0')) return;

    const latest = {
      disciplines: new Map<string, RevisedRecord>(),
      lists: new Map<string, RevisedRecord>(),
      listItems: new Map<string, RevisedRecord>(),
      sessions: new Map<string, RevisedRecord>(),
    };
    const appliedSelection = BigInt(current.appliedActiveListRevision ?? '0');
    let selection: { revision: bigint; value: string | null } | undefined;
    const revisions = await target.receivedRevisions.where('accountId').equals(binding.accountId).toArray();
    for (const { revision, changes } of revisions) {
      const position = BigInt(revision);
      if (position > limit) continue;
      for (const change of changes) {
        if (change.kind === 'activeListId') {
          if (position > (selection?.revision ?? appliedSelection)) {
            selection = { revision: position, value: change.value };
          }
          continue;
        }
        const records = latest[change.kind];
        const previous = records.get(change.id);
        if (!previous || position > previous.revision) {
          records.set(change.id, { revision: position, value: change.value });
        }
      }
    }

    for (const [id, { value }] of latest.disciplines) {
      if (value && isDiscipline(value) && !(await target.disciplines.get(id))) {
        await target.disciplines.add(value);
      }
    }

    const itemsByList = new Map<string, Record<string, unknown>[]>();
    for (const { value } of latest.listItems.values()) {
      if (!value || typeof value.listId !== 'string') continue;
      const items = itemsByList.get(value.listId);
      if (items) items.push(value);
      else itemsByList.set(value.listId, [value]);
    }

    let hasBlockedRecords = false;
    const openSession = await target.sessions.where('status').equals('aberta').first();
    const outbox = await target.sessionOutbox.where('accountId').equals(binding.accountId).toArray();
    const pendingRotations = new Set(outbox.flatMap(({ session }) =>
      session.rotationCompletion && session.listId ? [session.listId] : [],
    ));
    for (const [id, { value }] of latest.lists) {
      if (!value || !isStudyList(value)) continue;
      const items = itemsByList.get(id) ?? [];
      const local = await target.studyLists.get(id);
      if (local) {
        const localTurn = currentRotationTurn(local);
        const remoteTurn = value.rotationTurn;
        if (!remoteTurn || remoteTurn.generation !== localTurn.generation || remoteTurn.step <= localTurn.step) continue;

        const localItems = await target.listItems.where('listId').equals(id).toArray();
        if (openSession || pendingRotations.has(id) || !items.every(isListItem)
          || !sameRotationOrder(localItems, items) || !localItems.some((item) => item.id === value.pendingItemId)) {
          hasBlockedRecords = true;
          continue;
        }
        await target.studyLists.update(id, { pendingItemId: value.pendingItemId, rotationTurn: remoteTurn });
        continue;
      }
      if (await target.preferences.get(deletedListPreference(id))
        || await target.sessions.where('listId').equals(id).and((session) => !!session.deletedListColor).first()) continue;

      if (!items.every(isListItem)
        || (value.pendingItemId !== null && !items.some((item) => item.id === value.pendingItemId))) {
        hasBlockedRecords = true;
        continue;
      }
      const disciplines = await target.disciplines.bulkGet(items.map((item) => item.disciplineId));
      const storedItems = await target.listItems.bulkGet(items.map((item) => item.id));
      if (disciplines.some((discipline) => !discipline) || storedItems.some(Boolean)) {
        hasBlockedRecords = true;
        continue;
      }
      await target.studyLists.add(value);
      await target.listItems.bulkAdd(items);
    }

    for (const [id, { value }] of latest.sessions) {
      if (!value || !isCompletedSession(value) || await target.sessions.get(id)) continue;
      if (value.disciplineId !== null && !(await target.disciplines.get(value.disciplineId))) {
        hasBlockedRecords = true;
        continue;
      }
      // Import this history entry without advancing rotation again.
      await target.sessions.add(value);
    }
    if (selection) {
      if (selection.value === null || await target.studyLists.get(selection.value)) {
        await setAccountActiveList(target, selection.value);
        current.appliedActiveListRevision = selection.revision.toString();
      } else {
        hasBlockedRecords = true;
      }
    }
    if (!hasBlockedRecords) current.integratedRotationCursor = through;
    await target.initialImports.put(current);
  });
}
