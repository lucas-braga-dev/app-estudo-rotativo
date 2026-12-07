import type { SessionType, StudySession } from '../domain/models';
import { currentRotationTurn, pendingListItem, rotationAfterCompletion } from '../domain/rotation';
import { parseLocalDateTime } from '../domain/sessions';
import type { EstudoRotativoDatabase } from './database';
import {
  ACTIVE_LIST_PREFERENCE, DEFERRED_ACTIVE_LIST, TUTORIAL_COMPLETED_PREFERENCE, ensureNoOpenSession,
} from './workspace';

export async function startSession(
  target: EstudoRotativoDatabase,
  listId: string,
  input: { disciplineId: string | null; freeDiscipline: string; topic: string; type: SessionType | null },
) {
  const topic = input.topic.trim();
  if (!topic) throw new Error('Informe o tópico.');
  return target.transaction('rw', [target.sessions, target.preferences, target.studyLists, target.listItems], async () => {
    await ensureNoOpenSession(target);
    const active = await target.preferences.get(ACTIVE_LIST_PREFERENCE);
    const tutorial = await target.preferences.get(TUTORIAL_COMPLETED_PREFERENCE);
    if (tutorial?.value !== true || active?.value !== listId || !(await target.studyLists.get(listId))) {
      throw new Error('Confirme a lista ativa antes de iniciar.');
    }
    if (input.disciplineId && !(await target.listItems.where('listId').equals(listId)
      .and((item) => item.disciplineId === input.disciplineId).first())) {
      throw new Error('Selecione uma disciplina da lista ativa.');
    }
    const now = new Date();
    const session: StudySession = {
      id: crypto.randomUUID(),
      status: 'aberta',
      topic,
      type: input.type,
      startedAt: now.toISOString(),
      startOffset: now.getTimezoneOffset(),
      endedAt: null,
      endOffset: null,
      notes: '',
      registeredAt: now.getTime(),
      listId: input.disciplineId ? listId : null,
      disciplineId: input.disciplineId,
      freeDiscipline: input.disciplineId ? null : input.freeDiscipline.trim() || null,
    };
    await target.sessions.add(session);
    return session;
  });
}

export async function saveDraft(
  target: EstudoRotativoDatabase, id: string, changes: Partial<Pick<StudySession, 'notes' | 'type'>>,
) {
  if (changes.notes !== undefined) validateNotes(changes.notes);
  await target.transaction('rw', target.sessions, async () => {
    const session = await target.sessions.get(id);
    if (session?.status === 'aberta') await target.sessions.update(id, changes);
  });
}

function validateNotes(notes: string) {
  if (notes.length > 500) throw new Error('Use até 500 caracteres nas notas.');
}

export function sessionInterval(session: StudySession, start: string | null, end: string | null) {
  const first = start ? parseLocalDateTime(start) : { instant: session.startedAt, offset: session.startOffset };
  const now = new Date();
  const last = end ? parseLocalDateTime(end) : {
    instant: session.endedAt ?? now.toISOString(),
    offset: session.endOffset ?? now.getTimezoneOffset(),
  };
  if (Date.parse(last.instant) < Date.parse(first.instant)) {
    throw new Error('O estudo atravessou a meia-noite? Confira as datas e informe um término igual ou posterior ao início.');
  }
  return { startedAt: first.instant, startOffset: first.offset, endedAt: last.instant, endOffset: last.offset };
}

export async function saveDraftInterval(
  target: EstudoRotativoDatabase, id: string, start: string | null, end: string,
) {
  await target.transaction('rw', target.sessions, async () => {
    const session = await target.sessions.get(id);
    if (session?.status !== 'aberta') throw new Error('Sessão aberta indisponível.');
    await target.sessions.update(id, sessionInterval(session, start, end));
  });
}

export async function completeSession(
  target: EstudoRotativoDatabase, id: string, type: SessionType | null, notes: string,
  start: string | null, end: string | null, automaticEnd = false,
) {
  validateNotes(notes);
  if (type !== 'teorica' && type !== 'pratica') throw new Error('Escolha o tipo de sessão.');
  await target.transaction('rw', [
    target.sessions, target.studyLists, target.listItems, target.preferences, target.initialImports, target.sessionOutbox,
  ], async () => {
    const session = await target.sessions.get(id);
    if (!session) throw new Error('Sessão indisponível.');
    if (session.status === 'concluida') return;
    const interval = sessionInterval(automaticEnd ? { ...session, endedAt: null, endOffset: null } : session, start, end);
    const list = session.listId ? await target.studyLists.get(session.listId) : undefined;
    const items = list ? await target.listItems.where('listId').equals(list.id).toArray() : [];
    const pending = list && pendingListItem(items, list.pendingItemId);
    const rotationCompletion = list && pending && pending.disciplineId === session.disciplineId
      ? { ...currentRotationTurn(list), itemId: pending.id }
      : undefined;
    const rotation = list && rotationCompletion ? rotationAfterCompletion(list, items, rotationCompletion) : undefined;

    const completed: StudySession = {
      ...session, ...interval, status: 'concluida', type, notes,
      ...(rotationCompletion && { rotationCompletion }),
    };
    await target.sessions.put(completed);
    // A confirmed initial import has already captured its data, even if its response is pending.
    const binding = await target.initialImports.toCollection().first();
    if (binding) await target.sessionOutbox.add({ sessionId: id, accountId: binding.accountId, session: completed });
    if (list && rotation) await target.studyLists.update(list.id, rotation);
    const deferred = await target.preferences.get(DEFERRED_ACTIVE_LIST);
    if (deferred) {
      await target.preferences.put({ key: ACTIVE_LIST_PREFERENCE, value: deferred.value });
      await target.preferences.delete(DEFERRED_ACTIVE_LIST);
    }
  });
}

export async function correctSession(
  target: EstudoRotativoDatabase, id: string, start: string | null, end: string | null,
) {
  await target.transaction('rw', target.sessions, async () => {
    const session = await target.sessions.get(id);
    if (session?.status !== 'concluida') throw new Error('Sessão concluída indisponível.');
    await target.sessions.update(id, sessionInterval(session, start, end));
  });
}
