import { useEffect, useState, type FormEvent } from 'react';
import type { DisciplineCategory } from '../domain/models';
import { orderedListItems } from '../domain/rotation';
import { database } from '../storage/database';
import {
  addDisciplineToList,
  applySuggestedOrder,
  createDiscipline,
  createList,
  moveListItem,
  randomColor,
  removeListItem,
  restartListRotation,
  selectList,
  updateDisciplineColor,
  updateListDetails,
  type Workspace,
} from '../storage/workspace';

interface ListManagerProps {
  workspace: Workspace;
  onChange: () => Promise<void>;
  onConfirm: () => Promise<void>;
  onboarding?: boolean;
}

export default function ListManager({
  workspace,
  onChange,
  onConfirm,
  onboarding = false,
}: ListManagerProps) {
  const activeList = workspace.lists.find((list) => list.id === workspace.activeListId);
  const [listName, setListName] = useState('');
  const [listColor, setListColor] = useState(randomColor);
  const [newListColor, setNewListColor] = useState(randomColor);
  const [newListName, setNewListName] = useState('');
  const [disciplineName, setDisciplineName] = useState('');
  const [category, setCategory] = useState<DisciplineCategory>('humanas');
  const [reuseId, setReuseId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setListName(activeList?.name ?? '');
    setListColor(activeList?.color ?? randomColor());
    setReuseId('');
    setError('');
    setMessage('');
  }, [activeList?.id]);

  const items = activeList
    ? orderedListItems(workspace.listItems.filter((item) => item.listId === activeList.id))
    : [];
  const itemRows = items.map((item) => ({
    item,
    discipline: workspace.disciplines.find((discipline) => discipline.id === item.disciplineId),
  }));
  const reusable = workspace.disciplines.filter(
    (discipline) => !items.some((item) => item.disciplineId === discipline.id),
  );

  async function perform(operation: () => Promise<void>, success?: string) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await operation();
      await onChange();
      if (success) setMessage(success);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível concluir a alteração.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  function submitNewList(event: FormEvent) {
    event.preventDefault();
    if (navigator.storage?.persist) void navigator.storage.persist().catch(() => false);
    void perform(async () => {
      await createList(database, newListName, newListColor);
    }, 'Lista criada e selecionada.').then((saved) => {
      if (saved) {
        setNewListName('');
        setNewListColor(randomColor());
      }
    });
  }

  function submitNewDiscipline(event: FormEvent) {
    event.preventDefault();
    if (!activeList) return;
    const listId = activeList.id;
    void perform(async () => {
      const discipline = await createDiscipline(database, disciplineName, category);
      await addDisciplineToList(database, listId, discipline.id);
    }, 'Disciplina cadastrada e incluída na ordem sugerida.').then((saved) => {
      if (saved) setDisciplineName('');
    });
  }

  function submitListDetails(event: FormEvent) {
    event.preventDefault();
    if (!activeList) return;
    void perform(
      () => updateListDetails(database, activeList.id, listName, listColor),
      'Nome e cor da lista salvos.',
    );
  }

  async function confirm() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await onConfirm();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível concluir a configuração.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="list-manager">
      <section className="panel" aria-labelledby="new-list-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Listas reutilizáveis</p>
            <h2 id="new-list-title">{activeList ? 'Criar outra lista' : 'Crie sua primeira lista'}</h2>
          </div>
          {!onboarding && workspace.lists.length > 0 && (
            <span className="muted-text">{workspace.lists.length} listas neste aparelho</span>
          )}
        </div>
        <form className="inline-form" aria-label="Criar lista" onSubmit={submitNewList}>
          <label>
            Nome da lista
            <input
              value={newListName}
              onChange={(event) => setNewListName(event.target.value)}
              placeholder="Ex.: Concursos"
              required
              disabled={busy}
            />
          </label>
          <label className="color-field">
            Cor da lista
            <input
              type="color"
              value={newListColor}
              onChange={(event) => setNewListColor(event.target.value)}
              disabled={busy}
            />
          </label>
          <button className="primary" type="submit" disabled={busy}>
            Criar e selecionar
          </button>
        </form>
      </section>

      {(workspace.lists.length > 1 || !activeList) && workspace.lists.length > 0 && (
        <section className="list-selector" aria-label="Selecionar lista ativa">
          {workspace.lists.map((list) => (
            <button
              key={list.id}
              type="button"
              className={list.id === workspace.activeListId ? 'selected' : ''}
              aria-pressed={list.id === workspace.activeListId}
              onClick={() => void perform(() => selectList(database, list.id), 'Lista ativa alterada.')}
              disabled={busy}
            >
              <span className="color-dot" style={{ backgroundColor: list.color }} aria-hidden="true" />
              {list.name}
              <span className="list-count">
                {workspace.listItems.filter((item) => item.listId === list.id).length} itens
              </span>
            </button>
          ))}
        </section>
      )}

      {activeList && (
        <>
          <section className="panel" aria-labelledby="list-details-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Lista ativa</p>
                <h2 id="list-details-title">{activeList.name}</h2>
              </div>
              <span className="status-badge">Selecionada</span>
            </div>
            <form className="inline-form" aria-label="Detalhes da lista" onSubmit={submitListDetails}>
              <label>
                Nome da lista
                <input value={listName} onChange={(event) => setListName(event.target.value)} required disabled={busy} />
              </label>
              <label className="color-field">
                Cor da lista
                <input type="color" value={listColor} onChange={(event) => setListColor(event.target.value)} disabled={busy} />
              </label>
              <button type="submit" disabled={busy}>Salvar detalhes</button>
            </form>
          </section>

          <div className="editor-grid">
            <section className="panel" aria-labelledby="new-discipline-title">
              <p className="eyebrow">Cadastro compartilhado</p>
              <h2 id="new-discipline-title">Adicionar disciplina</h2>
              <p className="muted-text">A mesma disciplina pode ser reutilizada em outras listas, mantendo identidade e cor.</p>
              <form className="stacked-form" aria-label="Cadastrar disciplina" onSubmit={submitNewDiscipline}>
                <label>
                  Nome da disciplina
                  <input
                    value={disciplineName}
                    onChange={(event) => setDisciplineName(event.target.value)}
                    placeholder="Ex.: Português"
                    required
                    disabled={busy}
                  />
                </label>
                <label>
                  Categoria
                  <select value={category} onChange={(event) => setCategory(event.target.value as DisciplineCategory)} disabled={busy}>
                    <option value="humanas">Humanas</option>
                    <option value="exatas">Exatas</option>
                  </select>
                </label>
                <button className="primary" type="submit" disabled={busy}>Cadastrar e adicionar</button>
              </form>

              {reusable.length > 0 && (
                <form
                  className="reuse-form"
                  aria-label="Reutilizar disciplina"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (reuseId) {
                      void perform(
                        () => addDisciplineToList(database, activeList.id, reuseId),
                        'Disciplina reutilizada sem criar um novo cadastro.',
                      ).then((saved) => {
                        if (saved) setReuseId('');
                      });
                    }
                  }}
                >
                  <label>
                    Reutilizar disciplina cadastrada
                    <select value={reuseId} onChange={(event) => setReuseId(event.target.value)} required disabled={busy}>
                      <option value="">Selecione</option>
                      {reusable.map((discipline) => (
                        <option key={discipline.id} value={discipline.id}>{discipline.name} · {discipline.category === 'humanas' ? 'Humanas' : 'Exatas'}</option>
                      ))}
                    </select>
                  </label>
                  <button type="submit" disabled={busy || !reuseId}>Adicionar à lista</button>
                </form>
              )}
            </section>

            <section className="panel sequence-panel" aria-labelledby="sequence-title">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Rotação circular</p>
                  <h2 id="sequence-title">Revise a sequência</h2>
                </div>
                <span className="status-badge">{items.length} {items.length === 1 ? 'disciplina' : 'disciplinas'}</span>
              </div>
              <p className="muted-text">A sugestão distribui Humanas e Exatas. Subir ou descer preserva a disciplina que está na vez.</p>
              <div className="sequence-actions">
                <button type="button" onClick={() => void perform(() => applySuggestedOrder(database, activeList.id), 'Ordem sugerida aplicada.')} disabled={busy || items.length < 2}>
                  Aplicar ordem sugerida
                </button>
                <button type="button" onClick={() => void perform(() => restartListRotation(database, activeList.id), 'Rotação reiniciada pelo primeiro item.')} disabled={busy || items.length === 0}>
                  Reiniciar pelo primeiro
                </button>
              </div>

              {itemRows.length === 0 ? (
                <div className="empty-state">
                  <strong>Esta lista ainda não tem disciplinas.</strong>
                  <p>{onboarding ? 'Cadastre ao menos uma para liberar o Início.' : 'Cadastre uma nova ou reutilize uma disciplina já existente.'}</p>
                </div>
              ) : (
                <ol className="sequence-list">
                  {itemRows.map(({ item, discipline }, index) => {
                    if (!discipline) return null;
                    const pending = item.id === activeList.pendingItemId;
                    return (
                      <li key={item.id} data-testid="sequence-item">
                        <span className="sequence-number" aria-hidden="true">{index + 1}</span>
                        <div className="discipline-info">
                          <strong>{discipline.name}</strong>
                          <span>{discipline.category === 'humanas' ? 'Humanas' : 'Exatas'}</span>
                          {pending && <span className="pending-badge">Próxima</span>}
                        </div>
                        <label className="discipline-color">
                          <span>Cor de {discipline.name}</span>
                          <input
                            type="color"
                            value={discipline.color}
                            onChange={(event) => void perform(() => updateDisciplineColor(database, discipline.id, event.target.value), 'Cor da disciplina salva em todas as listas.')}
                            disabled={busy}
                          />
                        </label>
                        <div className="item-actions">
                          <button type="button" onClick={() => void perform(() => moveListItem(database, activeList.id, item.id, -1))} disabled={busy || index === 0} aria-label={`Mover ${discipline.name} para cima`}>
                            Subir
                          </button>
                          <button type="button" onClick={() => void perform(() => moveListItem(database, activeList.id, item.id, 1))} disabled={busy || index === itemRows.length - 1} aria-label={`Mover ${discipline.name} para baixo`}>
                            Descer
                          </button>
                          <button type="button" className="danger" onClick={() => void perform(() => removeListItem(database, activeList.id, item.id), 'Disciplina removida da lista. O cadastro compartilhado foi mantido.')} disabled={busy} aria-label={`Remover ${discipline.name} da lista`}>
                            Remover
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>

          <div className="feedback" aria-live="polite">
            {message && <p className="success" role="status">{message}</p>}
            {error && <p className="error" role="alert">{error}</p>}
          </div>

          <div className="confirm-bar">
            <div>
              <strong>{onboarding ? 'Tudo pronto para começar?' : 'Confirmar uso desta lista'}</strong>
              <p>{onboarding ? 'Uma disciplina é suficiente. Você poderá editar a lista depois.' : 'A disciplina “Próxima” será mantida ao abrir o Início.'}</p>
            </div>
            <button className="primary" type="button" onClick={() => void confirm()} disabled={busy || (onboarding && items.length === 0)}>
              {onboarding ? 'Concluir configuração e abrir o Início' : 'Confirmar lista e ir ao Início'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
