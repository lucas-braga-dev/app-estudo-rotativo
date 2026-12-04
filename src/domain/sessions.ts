import type { StudySession } from './models';

export function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR');
}

export function localDateTime(instant: string, offset: number) {
  return new Date(Date.parse(instant) - offset * 60_000).toISOString().slice(0, 23);
}

export function parseLocalDateTime(value: string) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime()) ||
    !localDateTime(date.toISOString(), date.getTimezoneOffset()).startsWith(value)) {
    throw new Error('Informe uma data e hora válidas.');
  }
  return { instant: date.toISOString(), offset: date.getTimezoneOffset() };
}

export function historyOrder(first: StudySession, second: StudySession) {
  return second.registeredAt - first.registeredAt || second.id.localeCompare(first.id);
}
