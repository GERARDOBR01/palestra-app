// La bitácora del jiu jitsu: qué se trabajó, con quién, una nota y lo que te falta mejorar. Se guarda como texto en
// `bjj_sessions.note`, que ya existe en la nube: se lee bien tal cual (en Diario o en la base) y se vuelve a separar para
// corregirlo.
//   «Se trabajó: guardia cerrada, raspados.
//    Con: Ana, Luis.
//    Me costó salir de la montada.
//    Para la próxima: salir de la montada con el puente.»
// Lo de «Para la próxima» vuelve a salir en Hoy el día antes de tu siguiente clase y ese mismo día (matHomework).
import { dateOf, newestFirst, type Activity } from './activity';
import { addDays, daysBetween } from './dates';
import { isPlannedMat, type MatPlan } from './mat';

/** Lo de todos los días en una clase. Texto libre en la nota para lo demás. */
export const BJJ_TOPICS = [
  'derribos',
  'guardia cerrada',
  'media guardia',
  'guardia abierta',
  'pasajes',
  'raspados',
  'control lateral',
  'montada',
  'espalda',
  'escapes',
  'sumisiones',
] as const;

export interface BjjLog {
  topics: string[];
  /** Con quién, separado por comas. */
  partners: string;
  text: string;
  /** Lo que te falta mejorar, en una línea. */
  next: string;
}

const TOPICS = 'Se trabajó: ';
const WITH = 'Con: ';
const NEXT = 'Para la próxima: ';
const strip = (s: string) => s.trim().replace(/\.$/, '').trim();
/** Una sola línea: lo de la próxima se lee de un vistazo en Hoy. */
const oneLine = (s: string) => strip(s.replace(/\s+/g, ' '));

/** El texto que se guarda, o null si no hay nada. */
export function composeBjjNote(log: BjjLog): string | null {
  const lines: string[] = [];
  const topics = BJJ_TOPICS.filter((t) => log.topics.includes(t));
  if (topics.length) lines.push(`${TOPICS}${topics.join(', ')}.`);
  const partners = log.partners
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (partners.length) lines.push(`${WITH}${partners.join(', ')}.`);
  const text = log.text.trim();
  if (text) lines.push(text);
  const next = oneLine(log.next);
  if (next) lines.push(`${NEXT}${next}${/[.!?]$/.test(next) ? '' : '.'}`);
  return lines.length ? lines.join('\n') : null;
}

/** Al revés: para abrir una nota y corregirla. Lo que no tiene forma conocida queda como texto. */
export function parseBjjNote(note: string | null | undefined): BjjLog {
  const out: BjjLog = { topics: [], partners: '', text: '', next: '' };
  const rest: string[] = [];
  for (const line of (note ?? '').split('\n')) {
    if (line.startsWith(TOPICS) && !out.topics.length) {
      const topics = strip(line.slice(TOPICS.length)).split(',').map((t) => t.trim());
      if (topics.every((t) => (BJJ_TOPICS as readonly string[]).includes(t))) {
        out.topics = topics;
        continue;
      }
    }
    if (line.startsWith(WITH) && !out.partners) {
      out.partners = strip(line.slice(WITH.length));
      continue;
    }
    if (line.startsWith(NEXT) && !out.next) {
      out.next = strip(line.slice(NEXT.length));
      continue;
    }
    rest.push(line);
  }
  out.text = rest.join('\n').trim();
  return out;
}

/** Hasta cuándo vale lo de «Para la próxima»: después de seis semanas ya no es la próxima. */
export const HOMEWORK_DAYS = 42;

/**
 * Lo que dijiste que te falta mejorar: el «Para la próxima» de tu última clase que lo diga, de hoy o antes.
 * Una clase nueva sin «Para la próxima» no lo borra: sigue pendiente hasta que escribas otro.
 */
export function matHomework(activities: Activity[], today: string): { text: string; date: string } | null {
  for (const a of newestFirst(activities)) {
    if (a.type !== 'bjj') continue;
    const date = dateOf(a);
    if (date > today) continue;
    if (daysBetween(date, today) > HOMEWORK_DAYS) return null;
    const next = parseBjjNote(a.note).next;
    if (next) return { text: next, date };
  }
  return null;
}

/**
 * Lo de la próxima, en Hoy: el día de tu clase (si todavía no la anotas) o el día antes. Otros días no estorba.
 */
export function matReminder(activities: Activity[], plan: MatPlan, today: string): { when: 'today' | 'tomorrow'; text: string } | null {
  const homework = matHomework(activities, today);
  if (!homework) return null;
  const loggedToday = activities.some((a) => a.type === 'bjj' && dateOf(a) === today);
  if (isPlannedMat(today, today, plan) && !loggedToday) return { when: 'today', text: homework.text };
  if (isPlannedMat(addDays(today, 1), today, plan)) return { when: 'tomorrow', text: homework.text };
  return null;
}
