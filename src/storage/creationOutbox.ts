import type { Discipline, ListItem, StudyList } from '../domain/models';
import type { EstudoRotativoDatabase } from './database';
import type { CompletedImport } from './initialImport';

export type CreationPayload =
  | { kind: 'disciplines'; record: Discipline }
  | { kind: 'lists'; record: StudyList; items: ListItem[] };

export interface QueuedCreation {
  id: string;
  accountId: string;
  kind: CreationPayload['kind'];
  payload?: CreationPayload;
}

export type CreationUploadResult = 'accepted' | 'dependency_missing' | 'conflict';

export async function queueCreation(
  target: EstudoRotativoDatabase, kind: QueuedCreation['kind'], id: string,
): Promise<void> {
  const binding = await target.initialImports.toCollection().first();
  if (binding) await target.creationOutbox.add({ id, kind, accountId: binding.accountId });
}

export async function sendQueuedCreations(
  target: EstudoRotativoDatabase,
  binding: CompletedImport,
  send: (accountId: string, payload: CreationPayload) => Promise<CreationUploadResult>,
): Promise<void> {
  const pending = await target.creationOutbox.where('accountId').equals(binding.accountId).toArray();
  for (const kind of ['disciplines', 'lists'] as const) {
    for (const intent of pending.filter((entry) => entry.kind === kind)) {
      const payload = await target.transaction('rw', [
        target.initialImports, target.creationOutbox, target.disciplines, target.studyLists, target.listItems,
      ], async (): Promise<CreationPayload | undefined> => {
        const current = await target.initialImports.get(binding.accountId);
        if (!current || !('completedAt' in current) || current.completedAt !== binding.completedAt) {
          throw new Error('O vínculo neste aparelho mudou durante o envio.');
        }
        const queued = await target.creationOutbox.get(intent.id);
        if (!queued || queued.payload) return queued?.payload;

        let snapshot: CreationPayload;
        if (kind === 'disciplines') {
          const record = await target.disciplines.get(intent.id);
          if (!record) return;
          snapshot = { kind, record };
        } else {
          const record = await target.studyLists.get(intent.id);
          if (!record) return;
          const items = await target.listItems.where('listId').equals(intent.id).toArray();
          snapshot = { kind, record, items };
        }
        await target.creationOutbox.update(intent.id, { payload: snapshot });
        return snapshot;
      });

      if (payload && await send(binding.accountId, payload) === 'accepted') {
        await target.creationOutbox.delete(intent.id);
      }
    }
  }
}
