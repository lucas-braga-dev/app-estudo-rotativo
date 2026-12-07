import type { StudySession } from '../domain/models';
import type { EstudoRotativoDatabase } from './database';
import type { CompletedImport } from './initialImport';

export interface QueuedSession {
  sessionId: string;
  accountId: string;
  session: StudySession;
}

export type SessionUploadResult = 'accepted' | 'dependency_missing' | 'conflict';

export async function sendQueuedSessions(
  target: EstudoRotativoDatabase,
  binding: CompletedImport,
  send: (operation: QueuedSession) => Promise<SessionUploadResult>,
): Promise<void> {
  const pending = await target.sessionOutbox.where('accountId').equals(binding.accountId).toArray();
  for (const operation of pending) {
    const current = await target.initialImports.get(binding.accountId);
    if (!current || !('completedAt' in current) || current.completedAt !== binding.completedAt) {
      throw new Error('O vínculo neste aparelho mudou durante o envio.');
    }
    if (await send(operation) === 'accepted') await target.sessionOutbox.delete(operation.sessionId);
  }
}
