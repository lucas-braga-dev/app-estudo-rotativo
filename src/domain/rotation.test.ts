import { describe, expect, it } from 'vitest';
import type { Discipline, DisciplineCategory, ListItem, StudyList } from './models';
import {
  nextPendingItemId,
  pendingAfterRemoval,
  reorderListItems,
  rotationAfterCompletion,
  suggestCircularOrder,
} from './rotation';

function discipline(name: string, category: DisciplineCategory, createdAt: number): Discipline {
  return { id: name.toLowerCase(), name, category, createdAt, color: '#165944' };
}

function items(ids: string[]): ListItem[] {
  return ids.map((id, position) => ({ id, listId: 'lista', disciplineId: id, position, originalPosition: position }));
}

describe('sugestão circular', () => {
  it('distribui 7 Humanas e 3 Exatas em trechos de 2, 2 e 3', () => {
    const disciplines = [
      discipline('H1', 'humanas', 1),
      discipline('E1', 'exatas', 2),
      discipline('H2', 'humanas', 3),
      discipline('H3', 'humanas', 4),
      discipline('E2', 'exatas', 5),
      discipline('H4', 'humanas', 6),
      discipline('H5', 'humanas', 7),
      discipline('H6', 'humanas', 8),
      discipline('E3', 'exatas', 9),
      discipline('H7', 'humanas', 10),
    ];

    expect(suggestCircularOrder(disciplines).map((item) => item.name)).toEqual([
      'H1', 'H2', 'E1',
      'H3', 'H4', 'E2',
      'H5', 'H6', 'H7', 'E3',
    ]);
  });

  it('mantém os trechos equilibrados quando há mais de um item de resto', () => {
    const disciplines = [
      ...Array.from({ length: 8 }, (_, index) => discipline(`H${index + 1}`, 'humanas', index)),
      ...Array.from({ length: 3 }, (_, index) => discipline(`E${index + 1}`, 'exatas', index + 8)),
    ];

    expect(suggestCircularOrder(disciplines).map((item) => item.name)).toEqual([
      'H1', 'H2', 'E1',
      'H3', 'H4', 'H5', 'E2',
      'H6', 'H7', 'H8', 'E3',
    ]);
  });

  it('preserva a ordem de cadastro com categoria única ou um item minoritário', () => {
    const humanas = ['H1', 'H2', 'H3', 'H4', 'H5'].map((name, index) =>
      discipline(name, 'humanas', index),
    );
    expect(suggestCircularOrder(humanas).map((item) => item.name)).toEqual(['H1', 'H2', 'H3', 'H4', 'H5']);

    const exatas = discipline('E1', 'exatas', 5);
    expect(suggestCircularOrder([...humanas, exatas]).map((item) => item.name)).toEqual([
      'H1', 'H2', 'H3', 'H4', 'H5', 'E1',
    ]);
  });

  it('aplica a mesma regra quando Exatas é a categoria majoritária', () => {
    const disciplines = [
      discipline('H1', 'humanas', 1),
      discipline('E1', 'exatas', 2),
      discipline('E2', 'exatas', 3),
      discipline('E3', 'exatas', 4),
    ];

    expect(suggestCircularOrder(disciplines).map((item) => item.name)).toEqual(['E1', 'E2', 'E3', 'H1']);
  });
});

describe('rotação por identidade', () => {
  it('percorre o ciclo completo e retorna ao primeiro item', () => {
    const ordered = items(['A', 'B', 'C']);
    const second = nextPendingItemId(ordered, 'A');
    const third = nextPendingItemId(ordered, second);
    const first = nextPendingItemId(ordered, third);

    expect([second, third, first]).toEqual(['B', 'C', 'A']);
    expect(nextPendingItemId(ordered, null)).toBe('A');
    expect(nextPendingItemId([], null)).toBeNull();
  });

  it('reordena sem alterar a identidade do pendente', () => {
    const pending = 'B';
    const reordered = reorderListItems(items(['A', 'B', 'C']), ['C', 'B', 'A']);

    expect(reordered.map((item) => item.id)).toEqual(['C', 'B', 'A']);
    expect(reordered.find((item) => item.id === pending)?.position).toBe(1);
    expect(pending).toBe('B');
  });

  it('usa o sucessor na ordem atual e rejeita um segundo avanço da mesma vez', () => {
    const list: StudyList = { id: 'lista', name: 'Lista', color: '#165944', createdAt: 1, pendingItemId: 'B' };
    const reordered = items(['C', 'B', 'A']);
    const completion = { generation: list.id, step: 0, itemId: 'B' };
    const changes = rotationAfterCompletion(list, reordered, completion);

    expect(changes).toEqual({ pendingItemId: 'A', rotationTurn: { generation: list.id, step: 1 } });
    expect(rotationAfterCompletion({ ...list, ...changes }, reordered, completion)).toBeUndefined();
    expect(rotationAfterCompletion(list, items(['C', 'A']), completion)).toBeUndefined();
  });

  it('rejeita uma ordem que omita ou duplique itens', () => {
    expect(() => reorderListItems(items(['A', 'B']), ['A', 'A'])).toThrow('não corresponde');
    expect(() => reorderListItems(items(['A', 'B']), ['A'])).toThrow('não corresponde');
  });

  it('mantém o pendente ao remover outro item', () => {
    expect(pendingAfterRemoval(items(['A', 'B', 'C']), 'B', 'A')).toBe('B');
  });

  it('usa o sucessor circular ao remover o pendente, inclusive no fechamento do ciclo', () => {
    expect(pendingAfterRemoval(items(['A', 'B', 'C']), 'B', 'B')).toBe('C');
    expect(pendingAfterRemoval(items(['A', 'B', 'C']), 'C', 'C')).toBe('A');
    expect(pendingAfterRemoval(items(['A']), 'A', 'A')).toBeNull();
  });
});
