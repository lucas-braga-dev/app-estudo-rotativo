import { useEffect, useState, type DragEvent, type FormEvent } from 'react';
import {
  BookPlus,
  ChevronDown,
  ChevronUp,
  GripVertical,
  ListRestart,
  Pencil,
  RotateCcw,
  Settings,
  Trash2,
  WandSparkles,
} from 'lucide-react';
import Modal from './Modal';
import OnboardingGuide, { type OnboardingStep } from './OnboardingGuide';
import type { Discipline, DisciplineCategory, ListItem, StudyList } from '../domain/models';
import { orderedListItems, pendingAfterRemoval, suggestCircularOrder } from '../domain/rotation';
import { database } from '../storage/database';
import {
  createList,
  deleteList,
  randomColor,
  saveListConfiguration,
  selectList,
  type Workspace,
} from '../storage/workspace';

interface ListManagerProps {
  workspace: Workspace;
  onChange: () => Promise<void>;
  onConfirm?: () => Promise<void>;
  onboarding?: boolean;
}

function ListEditor({ activeList, workspace, onChange, onboarding, onAddPanelOpened, onDisciplineAdded, onSaved }: Pick<ListManagerProps, 'workspace' | 'onChange' | 'onboarding'> & {
  activeList: StudyList;
  onAddPanelOpened?: () => void;
  onDisciplineAdded?: () => void;
  onSaved?: () => void;
}) {
  const [listName, setListName] = useState(activeList.name);
  const [listColor, setListColor] = useState(activeList.color);
  const [draftItems, setDraftItems] = useState(() => orderedListItems(
    workspace.listItems.filter((item) => item.listId === activeList.id),
  ));
  const [draftDisciplines, setDraftDisciplines] = useState<Discipline[]>(workspace.disciplines);
  const [pendingItemId, setPendingItemId] = useState(activeList.pendingItemId);
  const [restartRotation, setRestartRotation] = useState(false);
  const [disciplineName, setDisciplineName] = useState('');
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [disciplineNames, setDisciplineNames] = useState(new Map<string, string>());
  const [category, setCategory] = useState<DisciplineCategory>('humanas');
  const [reuseId, setReuseId] = useState('');
  const [activePanel, setActivePanel] = useState<'add' | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  const items = orderedListItems(draftItems);
  const itemRows = items.map((item) => ({
    item,
    discipline: draftDisciplines.find((discipline) => discipline.id === item.disciplineId),
  }));
  const reusable = draftDisciplines.filter(
    (discipline) => !items.some((item) => item.disciplineId === discipline.id),
  );

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 2000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function notify(text: string) {
    setToast({ id: Date.now(), text });
  }

  function setManualOrder(ordered: ListItem[]) {
    setDraftItems(ordered.map((item, position) => ({
      ...item,
      position,
      originalPosition: position,
    })));
  }

  function appendDiscipline(discipline: Discipline) {
    const item: ListItem = {
      id: crypto.randomUUID(),
      listId: activeList.id,
      disciplineId: discipline.id,
      position: items.length,
      originalPosition: items.length,
    };
    setDraftItems([...items, item]);
    if (!pendingItemId) setPendingItemId(item.id);
    setActivePanel(null);
    setError('');
    onDisciplineAdded?.();
  }

  function submitNewDiscipline(event: FormEvent) {
    event.preventDefault();
    const name = disciplineName.trim();
    if (!name) {
      setError('Informe o nome da disciplina.');
      return;
    }
    const createdAt = Math.max(Date.now(), ...draftDisciplines.map((discipline) => discipline.createdAt + 1));
    const discipline: Discipline = {
      id: crypto.randomUUID(),
      name,
      category,
      color: randomColor(),
      createdAt,
    };
    setDraftDisciplines([...draftDisciplines, discipline]);
    appendDiscipline(discipline);
    setDisciplineName('');
  }

  function dropListItem(event: DragEvent<HTMLTableRowElement>, destinationId: string) {
    event.preventDefault();
    const sourceId = draggedId ?? event.dataTransfer.getData('text/plain');
    setDraggedId(null);
    if (!sourceId || sourceId === destinationId) return;

    const orderedIds = items.map((item) => item.id);
    const sourceIndex = orderedIds.indexOf(sourceId);
    const destinationIndex = orderedIds.indexOf(destinationId);
    if (sourceIndex === -1 || destinationIndex === -1) return;
    orderedIds.splice(sourceIndex, 1);
    orderedIds.splice(destinationIndex, 0, sourceId);
    const byId = new Map(items.map((item) => [item.id, item]));
    setManualOrder(orderedIds.map((id) => byId.get(id)!));
    notify('Ordem da lista alterada.');
  }

  function moveItem(itemId: string, direction: -1 | 1) {
    const ordered = [...items];
    const index = ordered.findIndex((item) => item.id === itemId);
    const destination = index + direction;
    if (index === -1 || destination < 0 || destination >= ordered.length) return;
    [ordered[index], ordered[destination]] = [ordered[destination], ordered[index]];
    setManualOrder(ordered);
    notify('Ordem da lista alterada.');
  }

  function applySuggestion() {
    const itemByDiscipline = new Map(items.map((item) => [item.disciplineId, item]));
    const ordered = suggestCircularOrder(itemRows.map(({ discipline }) => discipline!)).map((discipline, position) => ({
      ...itemByDiscipline.get(discipline.id)!,
      position,
    }));
    setDraftItems(ordered);
    notify('Ordem sugerida aplicada.');
  }

  function restoreOriginal() {
    setDraftItems([...items]
      .sort((first, second) => first.originalPosition - second.originalPosition)
      .map((item, position) => ({ ...item, position })));
    notify('Ordem original restaurada.');
  }

  function removeItem(itemId: string) {
    setPendingItemId(pendingAfterRemoval(items, pendingItemId, itemId));
    setManualOrder(items.filter((item) => item.id !== itemId));
  }

  async function saveChanges() {
    setBusy(true);
    setError('');
    try {
      await saveListConfiguration(
        database, activeList.id, listName, listColor, items, draftDisciplines, pendingItemId, disciplineNames,
        restartRotation,
      );
      setRestartRotation(false);
      setDraftDisciplines(draftDisciplines.map((discipline) => {
        const name = disciplineNames.get(discipline.id);
        return name !== undefined && items.some((item) => item.disciplineId === discipline.id)
          ? { ...discipline, name: name.trim() }
          : discipline;
      }));
      setDisciplineNames(new Map());
      setEditingNameId(null);
      await onChange();
      onSaved?.();
      notify('Alterações salvas.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar as alterações.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="list-manager">
      <section className="panel" aria-labelledby="list-details-title">
        <div className="section-heading">
          <div>
            <h2 id="list-details-title">Sobre a lista</h2>
          </div>
        </div>
        <div className="inline-form about-list-fields">
          <input aria-label="Nome da lista" title="Nome da lista" placeholder="Nome da lista"
            value={listName} onChange={(event) => setListName(event.target.value)} required disabled={busy} />
          <input className="list-color-input" aria-label="Cor da lista" title="Cor da lista" type="color"
            data-tour={onboarding ? 'colors' : undefined}
            value={listColor} onChange={(event) => setListColor(event.target.value)} disabled={busy} />
        </div>
      </section>

      <div className="editor-grid">
        <section className="panel discipline-panel" aria-labelledby="new-discipline-title">
          <div className="section-heading">
            <div>
              <h2 id="new-discipline-title">Disciplinas</h2>
              <p className="muted-text">Cadastre, organize e edite as disciplinas desta lista.</p>
            </div>
            <span className="status-badge">{items.length} {items.length === 1 ? 'disciplina' : 'disciplinas'}</span>
          </div>

          <div className="discipline-toolbar" aria-label="Ações das disciplinas">
            <button type="button" className="icon-button toolbar-icon" aria-label="Adicionar a disciplina" title="Adicionar a disciplina"
              data-tour={onboarding ? 'add' : undefined}
              aria-expanded={activePanel === 'add'} aria-controls="add-discipline-panel"
              onClick={() => {
                if (activePanel !== 'add') onAddPanelOpened?.();
                setActivePanel((panel) => panel === 'add' ? null : 'add');
              }}>
              <BookPlus aria-hidden="true" />
            </button>
            <button type="button" className="icon-button toolbar-icon" aria-label="Ordem sugerida" title="Ordem sugerida"
              onClick={applySuggestion} disabled={busy || items.length < 2}>
              <WandSparkles aria-hidden="true" />
            </button>
            <button type="button" className="icon-button toolbar-icon" aria-label="Voltar à ordem original" title="Voltar à ordem original"
              onClick={restoreOriginal} disabled={busy || items.length < 2}>
              <RotateCcw aria-hidden="true" />
            </button>
            <button type="button" className="icon-button toolbar-icon" aria-label="Reiniciar rotação pelo primeiro" title="Reiniciar rotação pelo primeiro"
              onClick={() => {
                setPendingItemId(items[0]?.id ?? null);
                setRestartRotation(true);
                notify('Rotação reiniciada pelo primeiro item.');
              }} disabled={busy || items.length === 0}>
              <ListRestart aria-hidden="true" />
            </button>
          </div>

          {activePanel === 'add' && (
            <div className="discipline-subpanel" id="add-discipline-panel">
              <form className="stacked-form" aria-label="Cadastrar disciplina" data-tour={onboarding ? 'details' : undefined} onSubmit={submitNewDiscipline}>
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
                    const discipline = draftDisciplines.find((candidate) => candidate.id === reuseId);
                    if (discipline) {
                      appendDiscipline(discipline);
                      setReuseId('');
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
            </div>
          )}

          {itemRows.length === 0 ? (
            <div className="empty-state">
              <strong>Esta lista ainda não tem disciplinas.</strong>
              <p>Use “Adicionar a disciplina” para cadastrar uma nova ou reutilizar uma existente.</p>
            </div>
          ) : (
            <div className="discipline-table-scroll">
              <table className="discipline-table">
                <thead>
                  <tr>
                    <th scope="col">Ordem</th>
                    <th scope="col">Disciplina</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Cor</th>
                    <th scope="col"><span className="visually-hidden">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {itemRows.map(({ item, discipline }, index) => {
                    if (!discipline) return null;
                    const pending = item.id === pendingItemId;
                    return (
                      <tr
                        key={item.id}
                        data-testid="sequence-item"
                        className={`${pending ? 'pending-row' : ''} ${draggedId === item.id ? 'dragging-row' : ''}`.trim()}
                        draggable={!busy}
                        onDragStart={(event) => {
                          setDraggedId(item.id);
                          event.dataTransfer.effectAllowed = 'move';
                          event.dataTransfer.setData('text/plain', item.id);
                        }}
                        onDragEnd={() => setDraggedId(null)}
                        onDragOver={(event) => {
                          event.preventDefault();
                          event.dataTransfer.dropEffect = 'move';
                        }}
                        onDrop={(event) => dropListItem(event, item.id)}
                      >
                        <td>
                          <div className="order-cell" title="Arraste a linha para reordenar">
                            <GripVertical aria-hidden="true" />
                            <span>{index + 1}</span>
                          </div>
                        </td>
                        <td>
                          <div className="discipline-info">
                            {editingNameId === discipline.id ? (
                              <input aria-label={`Novo nome de ${discipline.name}`} autoFocus disabled={busy}
                                value={disciplineNames.get(discipline.id) ?? discipline.name}
                                onChange={(event) => {
                                  const name = event.target.value;
                                  setDisciplineNames((draft) => new Map(draft).set(discipline.id, name));
                                }} />
                            ) : <strong>{disciplineNames.get(discipline.id) ?? discipline.name}</strong>}
                            {pending && <span className="pending-badge">Próxima</span>}
                          </div>
                        </td>
                        <td>{discipline.category === 'humanas' ? 'Humanas' : 'Exatas'}</td>
                        <td>
                          <label className="discipline-color">
                            <span>Cor de {discipline.name}</span>
                            <input
                              type="color"
                              data-tour={onboarding && index === 0 ? 'colors' : undefined}
                              value={discipline.color}
                              onChange={(event) => setDraftDisciplines(draftDisciplines.map((candidate) => candidate.id === discipline.id
                                ? { ...candidate, color: event.target.value }
                                : candidate))}
                              disabled={busy}
                            />
                          </label>
                        </td>
                        <td>
                          <div className="item-actions">
                            <button type="button" className="icon-button" disabled={busy}
                              aria-label={`Renomear ${discipline.name}`} title="Renomear disciplina"
                              onClick={() => setEditingNameId(discipline.id)}>
                              <Pencil aria-hidden="true" />
                            </button>
                            <button type="button" className="icon-button" onClick={() => moveItem(item.id, -1)} disabled={busy || index === 0} aria-label={`Mover ${discipline.name} para cima`} title="Mover para cima">
                              <ChevronUp aria-hidden="true" />
                            </button>
                            <button type="button" className="icon-button" onClick={() => moveItem(item.id, 1)} disabled={busy || index === itemRows.length - 1} aria-label={`Mover ${discipline.name} para baixo`} title="Mover para baixo">
                              <ChevronDown aria-hidden="true" />
                            </button>
                            <button type="button" className="icon-button danger" onClick={() => removeItem(item.id)} disabled={busy} aria-label={`Remover ${discipline.name} da lista`} title="Remover da lista">
                              <Trash2 aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {error && <div className="feedback"><p className="error" role="alert">{error}</p></div>}
      <div className="editor-footer">
        <button className="primary" type="button" disabled={busy} data-tour={onboarding ? 'save' : undefined} onClick={() => void saveChanges()}>
          Salvar alterações
        </button>
      </div>
      {toast && <p className="toast" role="status" key={toast.id}>{toast.text}</p>}
    </div>
  );
}

type ListAction = { type: 'select' | 'edit' | 'delete'; listId: string };

export default function ListManager({ workspace, onChange, onConfirm, onboarding }: ListManagerProps) {
  const [name, setName] = useState('');
  const [action, setAction] = useState<ListAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tourStep, setTourStep] = useState<OnboardingStep>(() => {
    if (workspace.lists.length === 0) return 'create';
    if (!workspace.activeListId) return 'select';
    return workspace.listItems.some((item) => item.listId === workspace.activeListId) ? 'finish' : 'configure';
  });
  const activeList = workspace.lists.find((list) => list.id === workspace.activeListId);
  const actionList = workspace.lists.find((list) => list.id === action?.listId);

  useEffect(() => {
    if (!onboarding) return;
    if (tourStep === 'create' && workspace.lists.length > 0) setTourStep('select');
    if (tourStep === 'select' && activeList) setTourStep('configure');
  }, [activeList, onboarding, tourStep, workspace.lists.length]);

  function openAction(next: ListAction | null) {
    setError('');
    if (onboarding && next?.type === 'edit' && tourStep !== 'finish') setTourStep('add');
    if (onboarding && !next && action?.type === 'edit') setTourStep(tourStep === 'close' ? 'finish' : 'configure');
    setAction(next);
  }

  async function perform(operation: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await operation();
      await onChange();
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
      await createList(database, name, randomColor(), undefined, { activate: false });
    }).then((saved) => {
      if (saved) setName('');
    });
  }

  return (
    <div className="list-manager">
      <form className="panel create-list-form" aria-label="Criar lista" data-tour={onboarding ? 'create' : undefined} onSubmit={submitNewList}>
        <label>Nome da lista
          <input value={name} onChange={(event) => setName(event.target.value)}
            placeholder="Ex.: Concursos" required disabled={busy} />
        </label>
        <button className="primary" type="submit" disabled={busy}>Criar</button>
      </form>
      {!action && error && <p className="error" role="alert">{error}</p>}

      <section aria-labelledby="saved-lists-title">
        <h2 id="saved-lists-title">Suas listas</h2>
        {workspace.lists.length === 0 ? <p className="muted">Você ainda não criou uma lista.</p> : (
          <div className="saved-lists" role="group" aria-label="Selecionar lista ativa">
            {workspace.lists.map((list) => (
              <div className="panel saved-list" key={list.id}>
                <label className="saved-list-choice">
                  <input type="radio" name="active-list" checked={list.id === activeList?.id} disabled={busy}
                    data-tour={onboarding ? 'select' : undefined}
                    onChange={() => openAction({ type: 'select', listId: list.id })} />
                  <span>{list.name}</span>
                </label>
                <button type="button" className="list-icon" aria-label={`Configurar ${list.name}`}
                  data-tour={onboarding ? 'configure' : undefined}
                  title="Configurar lista" onClick={() => openAction({ type: 'edit', listId: list.id })} disabled={busy}>
                  <Settings aria-hidden="true" />
                </button>
                <button type="button" className="list-icon danger" aria-label={`Excluir ${list.name}`}
                  title="Excluir lista" onClick={() => openAction({ type: 'delete', listId: list.id })} disabled={busy}>
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {onboarding && (
        <button className="primary" type="button" data-tour="finish" onClick={() => void perform(async () => { await onConfirm?.(); })}
          disabled={busy || !workspace.listItems.some((item) => item.listId === activeList?.id)}>
          Concluir configuração e abrir o Início
        </button>
      )}
      {action?.type === 'edit' && actionList && (
        <Modal title={`Configurar ${actionList.name}`} onClose={() => openAction(null)} className="list-editor-modal">
          <ListEditor key={actionList.id} activeList={actionList} workspace={workspace} onChange={onChange} onboarding={onboarding}
            onAddPanelOpened={() => setTourStep('details')} onDisciplineAdded={() => setTourStep('colors')} onSaved={() => setTourStep('close')} />
          {onboarding && <OnboardingGuide step={tourStep} onSkip={() => setTourStep('save')} />}
        </Modal>
      )}
      {action && action.type !== 'edit' && actionList && (
        <Modal title={action.type === 'select' ? 'Selecionar lista' : 'Excluir lista'} onClose={() => openAction(null)}>
          <p>{action.type === 'select'
            ? `Usar “${actionList.name}” como lista ativa?`
            : `Excluir “${actionList.name}” e sua sequência? As disciplinas cadastradas e o histórico serão preservados.`}</p>
          {error && <p className="error" role="alert">{error}</p>}
          <button className={action.type === 'select' ? 'primary' : 'danger'} type="button" disabled={busy}
            onClick={() => void perform(() => action.type === 'select'
              ? selectList(database, actionList.id)
              : deleteList(database, actionList.id)).then((saved) => { if (saved) openAction(null); })}>
            {action.type === 'select' ? 'OK' : 'Excluir'}
          </button>
        </Modal>
      )}
      {onboarding && !action && <OnboardingGuide step={tourStep} />}
    </div>
  );
}
