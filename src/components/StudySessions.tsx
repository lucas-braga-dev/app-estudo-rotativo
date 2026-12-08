import { useState, type FormEvent } from 'react';
import type { Discipline, SessionType, StudyList, StudySession } from '../domain/models';
import { historyOrder, localDateTime, normalizeSearch } from '../domain/sessions';
import { database } from '../storage/database';
import { completeSession, correctSession, saveDraft, saveDraftInterval, startSession } from '../storage/sessions';
import type { Workspace } from '../storage/workspace';
import Modal from './Modal';

const typeLabels = { teorica: 'Teoria', pratica: 'Prática' };

function TypeField({ type, onChange, required }: {
  type: SessionType | null; onChange: (type: SessionType | null) => void; required?: boolean;
}) {
  return (
    <label>Tipo
      <select required={required} value={type ?? ''} onChange={(event) => onChange(event.target.value as SessionType || null)}>
        <option value="">Selecione</option>
        <option value="teorica">Teoria</option>
        <option value="pratica">Prática</option>
      </select>
    </label>
  );
}

function useSessionSubmit() {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLElement>, operation: () => Promise<void>) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await operation();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  return { error, saving, submit };
}

export function StartSession({ list, disciplines, pending, history, onClose }: {
  list: StudyList; disciplines: Discipline[]; pending?: Discipline; history: StudySession[]; onClose: () => void;
}) {
  const choices = disciplines.map((discipline, index) => ({
    discipline,
    label: disciplines.some((item) => item.id !== discipline.id && item.name === discipline.name)
      ? `${discipline.name} (${index + 1})`
      : discipline.name,
  }));
  const [disciplineId, setDisciplineId] = useState(
    choices.find((choice) => choice.discipline.id === pending?.id)?.discipline.id ?? '',
  );
  const [freeDiscipline, setFreeDiscipline] = useState('');
  const [topic, setTopic] = useState('');
  const [chosenType, setChosenType] = useState<SessionType | null | undefined>();
  const discipline = choices.find((item) => item.discipline.id === disciplineId)?.discipline;
  const previous = discipline ? history.filter((session) => session.disciplineId === discipline.id) : [];
  const lastType = previous[0]?.type;
  const type = chosenType === undefined
    ? lastType === 'teorica' ? 'pratica' : lastType === 'pratica' ? 'teorica' : null
    : chosenType;
  const { error, saving, submit } = useSessionSubmit();

  return (
    <Modal title="Iniciar sessão" onClose={onClose}>
      <form className="session-form" onSubmit={(event) => void submit(event, async () => {
        await startSession(database, list.id, {
          topic, type, disciplineId: discipline?.id ?? null, freeDiscipline,
        });
        onClose();
      })}>
        <label>Disciplina
          <select value={disciplineId} onChange={(event) => { setDisciplineId(event.target.value); setChosenType(undefined); }}>
            <option value="">Avulsa</option>
            {choices.map(({ discipline, label }) => <option key={discipline.id} value={discipline.id}>{label}</option>)}
          </select>
        </label>
        {!discipline && (
          <label>Nome da disciplina avulsa (opcional)
            <input value={freeDiscipline} onChange={(event) => setFreeDiscipline(event.target.value)} />
          </label>
        )}
        <label>Tópico
          <input required list="session-topics" value={topic} onChange={(event) => setTopic(event.target.value)} />
        </label>
        <datalist id="session-topics">
          {[...new Set(previous.map((session) => session.topic))].map((title) => <option key={title} value={title} />)}
        </datalist>
        <TypeField type={type} onChange={setChosenType} />
        {error && <p role="alert" className="error">{error}</p>}
        <button className="primary" disabled={saving}>Iniciar estudo</button>
      </form>
    </Modal>
  );
}

function IntervalFields({ start, end, onStart, onEnd }: {
  start: string; end: string; onStart: (value: string) => void; onEnd: (value: string) => void;
}) {
  return (
    <div className="interval-fields">
      <label>Início<input type="datetime-local" step="any" required value={start} onChange={(event) => onStart(event.target.value)} /></label>
      <label>Término<input type="datetime-local" step="any" required value={end} onChange={(event) => onEnd(event.target.value)} /></label>
    </div>
  );
}

export function OpenSession({ session, discipline, onComplete }: {
  session: StudySession; discipline: string; onComplete: () => void;
}) {
  const [ending, setEnding] = useState(false);
  const [draft, setDraft] = useState<Partial<Pick<StudySession, 'notes' | 'type'>>>({});
  const notes = draft.notes ?? session.notes;
  const type = draft.type === undefined ? session.type : draft.type;
  const [correcting, setCorrecting] = useState(session.endedAt !== null);
  const originalStart = localDateTime(session.startedAt, session.startOffset);
  const [start, setStart] = useState(originalStart);
  const [end, setEnd] = useState(() => session.endedAt && session.endOffset !== null
    ? localDateTime(session.endedAt, session.endOffset) : '');
  const [intervalSaved, setIntervalSaved] = useState(false);
  const [draftError, setDraftError] = useState('');
  const { error, saving, submit } = useSessionSubmit();

  function persistDraft(changes: typeof draft) {
    setDraft((current) => ({ ...current, ...changes }));
    void saveDraft(database, session.id, changes)
      .then(() => setDraftError(''))
      .catch(() => setDraftError('Não foi possível salvar o rascunho. Tente salvar novamente.'));
  }

  return (
    <>
      <section className="card study planned in-progress" aria-label="Sessão em andamento">
        <h2>Sessão em andamento</h2>
        <h3>{session.topic}</h3>
        <p>{discipline} · Início em {formatTime(session.startedAt, session.startOffset)}</p>
        <div className="session-action">
          <button className="primary" type="button" onClick={() => setEnding(true)}>Encerrar a sessão</button>
        </div>
      </section>
      {ending && (
        <Modal title="Encerrar sessão" onClose={() => setEnding(false)}>
          <h3>{session.topic}</h3>
          <p>{discipline} · Início em {formatTime(session.startedAt, session.startOffset)}</p>
          <p className="muted">Conclua esta sessão para iniciar outra, trocar de lista ou editar a sequência.</p>
          <form className="session-form" onSubmit={(event) => void submit(event, async () => {
            const startChange = correcting && start !== originalStart ? start : null;
            const savedEnd = session.endedAt && session.endOffset !== null
              ? localDateTime(session.endedAt, session.endOffset) : null;
            const endChange = correcting && end !== savedEnd ? end : null;
            await completeSession(database, session.id, type, notes, startChange, endChange, !correcting);
            onComplete();
          })}>
            <TypeField type={type} onChange={(value) => persistDraft({ type: value })} required />
            <label>Notas
              <textarea rows={4} maxLength={500} value={notes}
                onChange={(event) => persistDraft({ notes: event.target.value })} />
            </label>
            <span className="muted">{notes.length}/500 caracteres</span>
            {draftError && <p role="alert" className="error">{draftError} <button type="button" onClick={() => persistDraft(draft)}>Salvar rascunho</button></p>}
            <button type="button" onClick={() => {
              const now = new Date();
              if (!end) setEnd(localDateTime(now.toISOString(), now.getTimezoneOffset()));
              setCorrecting(!correcting);
            }}>{correcting ? 'Usar horários automáticos' : 'Corrigir intervalo'}</button>
            {correcting && <IntervalFields start={start} end={end}
              onStart={(value) => { setStart(value); setIntervalSaved(false); }}
              onEnd={(value) => { setEnd(value); setIntervalSaved(false); }} />}
            {error && <p role="alert" className="error">{error}</p>}
            {correcting && <button type="button" disabled={saving || !start || !end}
              onClick={(event) => void submit(event, async () => {
                await saveDraftInterval(database, session.id, start === originalStart ? null : start, end);
                setIntervalSaved(true);
              })}>Salvar intervalo</button>}
            {correcting && intervalSaved && <p role="status">Intervalo salvo.</p>}
            <button className="primary" disabled={saving}>Concluir sessão</button>
          </form>
        </Modal>
      )}
    </>
  );
}

function formatTime(instant: string, offset: number) {
  return new Date(localDateTime(instant, offset) + 'Z').toLocaleString('pt-BR', {
    timeZone: 'UTC', dateStyle: 'short', timeStyle: 'short',
  });
}

export function sessionDiscipline(session: StudySession, workspace: Workspace) {
  return workspace.disciplines.find((item) => item.id === session.disciplineId)?.name ?? session.freeDiscipline ?? 'Avulsa';
}

function HistoryDetail({ session, workspace, onClose }: {
  session: StudySession; workspace: Workspace; onClose: () => void;
}) {
  const [correcting, setCorrecting] = useState(false);
  const originalStart = localDateTime(session.startedAt, session.startOffset);
  const originalEnd = session.endedAt && session.endOffset !== null ? localDateTime(session.endedAt, session.endOffset) : '';
  const [start, setStart] = useState(originalStart);
  const [end, setEnd] = useState(originalEnd);
  const { error, saving, submit } = useSessionSubmit();
  const seconds = session.endedAt ? Math.floor((Date.parse(session.endedAt) - Date.parse(session.startedAt)) / 1000) : null;

  return (
    <Modal title="Detalhes da sessão" onClose={onClose}>
      <h3>{session.topic}</h3>
      <section className="history-notes" aria-label="Notas">
        <h4>Notas</h4>
        <p className="session-notes">{session.notes || 'Sem notas'}</p>
      </section>
      <dl>
        <dt>Disciplina</dt><dd>{sessionDiscipline(session, workspace)}</dd>
        <dt>Tipo</dt><dd>{session.type ? typeLabels[session.type] : 'Sem tipo'}</dd>
        <dt>Início</dt><dd>{formatTime(session.startedAt, session.startOffset)}</dd>
        {session.endedAt && session.endOffset !== null && <><dt>Término</dt><dd>{formatTime(session.endedAt, session.endOffset)}</dd></>}
        {seconds !== null && <><dt>Duração</dt><dd>{Math.floor(seconds / 60)} min {seconds % 60} s</dd></>}
      </dl>
      {!correcting && <button type="button" onClick={() => setCorrecting(true)}>Corrigir horários</button>}
      {correcting && (
        <form className="session-form" onSubmit={(event) => void submit(event, async () => {
          await correctSession(database, session.id, start === originalStart ? null : start, end === originalEnd ? null : end);
          onClose();
        })}>
          <IntervalFields start={start} end={end} onStart={setStart} onEnd={setEnd} />
          {error && <p role="alert" className="error">{error}</p>}
          <button className="primary" disabled={saving}>Salvar horários</button>
        </form>
      )}
    </Modal>
  );
}

export function SessionHistory({ workspace }: { workspace: Workspace }) {
  const [topic, setTopic] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [date, setDate] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);
  const history = workspace.sessions.filter((session) => session.status === 'concluida').sort(historyOrder);
  const disciplineNames = [...new Set(history.map((session) => sessionDiscipline(session, workspace)))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const results = history.filter((session) =>
    normalizeSearch(session.topic).includes(normalizeSearch(topic.trim())) &&
    (!discipline || sessionDiscipline(session, workspace) === discipline) &&
    (!date || localDateTime(session.startedAt, session.startOffset).slice(0, 10) === date),
  );
  const detail = history.find((session) => session.id === detailId);

  return (
    <section className="card history" aria-labelledby="history-title">
      <h2 id="history-title">Histórico</h2>
      {history.length > 0 && (
        <div className="history-filters">
          <label>Buscar tópico<input type="search" value={topic} onChange={(event) => setTopic(event.target.value)} /></label>
          <label>Disciplina estudada
            <select value={discipline} onChange={(event) => setDiscipline(event.target.value)}>
              <option value="">Todas</option>
              {disciplineNames.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>Data de início<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
        </div>
      )}
      {results.length === 0 && <p className="muted" role="status">{history.length ? 'Nenhuma sessão corresponde aos filtros.' : 'Suas sessões concluídas aparecerão aqui.'}</p>}
      <div className="records">
        {results.map((session) => {
          const list = workspace.lists.find((item) => item.id === session.listId);
          const subject = workspace.disciplines.find((item) => item.id === session.disciplineId);
          const listColor = list?.color ?? session.deletedListColor;
          const stripe = listColor && subject ? `linear-gradient(90deg, ${listColor} 25%, ${subject.color} 25%)` : '#727780';
          return (
            <button className="history-record" type="button" key={session.id} onClick={() => setDetailId(session.id)}>
              {session.topic}
              <span aria-hidden="true" className="history-stripe" style={{ background: stripe }} />
            </button>
          );
        })}
      </div>
      {detail && <HistoryDetail key={detail.id} session={detail} workspace={workspace} onClose={() => setDetailId(null)} />}
    </section>
  );
}
