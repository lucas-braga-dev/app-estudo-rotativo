export type DisciplineCategory = 'humanas' | 'exatas';
export type SessionType = 'teorica' | 'pratica';
export type SessionStatus = 'aberta' | 'concluida';

export interface Discipline {
  id: string;
  name: string;
  category: DisciplineCategory;
  color: string;
  createdAt: number;
}

export interface StudyList {
  id: string;
  name: string;
  color: string;
  pendingItemId: string | null;
  createdAt: number;
  rotationTurn?: RotationTurn;
}

export interface RotationTurn {
  generation: string;
  step: number;
}

export interface RotationCompletion extends RotationTurn {
  itemId: string;
}

export interface ListItem {
  id: string;
  listId: string;
  disciplineId: string;
  position: number;
  originalPosition: number;
}

export interface StudySession {
  id: string;
  status: SessionStatus;
  topic: string;
  type: SessionType | null;
  startedAt: string;
  startOffset: number;
  endedAt: string | null;
  endOffset: number | null;
  notes: string;
  registeredAt: number;
  listId: string | null;
  disciplineId: string | null;
  freeDiscipline: string | null;
  deletedListColor?: string;
  rotationCompletion?: RotationCompletion;
}

export interface Preference {
  key: string;
  value: string | number | boolean | null;
}
