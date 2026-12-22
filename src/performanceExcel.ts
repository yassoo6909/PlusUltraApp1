import type { WorkoutSession, RestLogEntry } from './context/AppContext';
import type { Workbook } from 'exceljs';

// Excel's serial dates use local wall time, so preserve the same day as the journal.
function stamp(iso: string) {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000);
}
function number(v?: string) {
  if (!v?.trim()) return null;
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
export async function makeExcel(history: WorkoutSession[], rests: RestLogEntry[]) {
  // Use the browser distribution on native as well, without Node's fs and stream modules.
  const Excel = require('exceljs/dist/exceljs.min.js') as typeof import('exceljs');
  const book: Workbook = new Excel.Workbook();
  book.creator = 'PlusUltra';
  function sheet(name: string, headers: string[], widths: number[]) {
    const ws = book.addWorksheet(name, {
      views: [{ state: 'frozen', ySplit: 1, xSplit: 1, showGridLines: false }],
    });
    ws.columns = headers.map((header, i) => ({ header, width: widths[i] }));
    const header = ws.getRow(1);
    header.height = 31;
    header.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF22232B' } };
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFA16A' } };
      cell.alignment = { vertical: 'middle', indent: 1 };
    });
    return ws;
  }
  const keys = ['Fin de séance', 'Programme', 'Séance'];
  const widths = [23, 29, 39];
  const sessions = sheet(
    'Séances',
    [
      ...keys,
      'Début',
      'Durée (min)',
      'Exercices',
      'Séries validées',
      'Tonnage (kg)',
      'RPE moyen',
      'Référence',
    ],
    [...widths, 23, 17, 15, 20, 19, 17, 38]
  );
  const exercises = sheet(
    'Exercices',
    [
      ...keys,
      'Exercice',
      'Muscle',
      'Prise ou consigne',
      'Séries validées',
      'Séries au total',
      'Tonnage (kg)',
      'RPE moyen',
      'Référence',
    ],
    [...widths, 52, 25, 42, 21, 21, 19, 17, 38]
  );
  const sets = sheet(
    'Séries',
    [
      ...keys,
      'Exercice',
      'Muscle',
      'Série',
      'Charge (kg)',
      'Répétitions',
      'Durée (s)',
      'RPE',
      'Tonnage (kg)',
      'Référence',
    ],
    [...widths, 52, 25, 12, 17, 17, 15, 11, 18, 38]
  );
  const blocks = sheet(
    'Activités',
    [...keys, 'Activité terminée', 'Durée (s)', 'Référence'],
    [...widths, 28, 16, 38]
  );
  const off = sheet('Repos', ['Date', 'Programme', 'Jour', 'Type'], [23, 29, 38, 24]);
  const order = (a: { date: string }, b: { date: string }) => Date.parse(b.date) - Date.parse(a.date);
  for (const x of [...history].sort(order)) {
    const base = [stamp(x.date), x.programName, x.dayLabel];
    const duration = x.startedAt ? (Date.parse(x.date) - Date.parse(x.startedAt)) / 60000 : null;
    const logged = x.exercises.filter((ex) => ex.validatedSets > 0);
    sessions.addRow([
      ...base,
      x.startedAt ? stamp(x.startedAt) : null,
      duration === null ? null : Math.round(duration * 100) / 100,
      logged.length,
      x.totalValidatedSets,
      x.totalTonnage,
      x.averageRpe,
      x.id,
    ]);
    for (const ex of logged) {
      const desc = [...base, ex.name, ex.muscleGroup];
      exercises.addRow([
        ...desc,
        ex.grip ?? '',
        ex.validatedSets,
        ex.totalSets,
        ex.tonnage,
        ex.averageRpe,
        x.id,
      ]);
      ex.sets?.forEach((set, i) => {
        const w = number(set.weight),
          n = number(set.reps);
        sets.addRow([
          ...desc,
          set.ordinal ?? i + 1,
          ex.hold ? null : w,
          ex.hold ? null : n,
          ex.hold ? n : null,
          number(set.rpe),
          ex.hold || w === null || n === null ? null : Math.round(w * n * 100) / 100,
          x.id,
        ]);
      });
    }
    for (const b of x.blocks ?? []) blocks.addRow([...base, b.name, b.seconds ?? null, x.id]);
  }
  for (const rest of [...rests].sort(order))
    off.addRow([stamp(rest.date), rest.programName, rest.dayLabel, rest.planned ? 'Prévu' : 'Imprévu']);
  for (const ws of book.worksheets) {
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: ws.rowCount, column: ws.columnCount } };
    ws.eachRow((row, i) => {
      if (i === 1) return;
      row.height = 32;
      row.eachCell({ includeEmpty: true }, (cell, col) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: i % 2 ? 'FFF2F4F7' : 'FFFFFFFF' },
        };
        cell.font = { name: 'Calibri', size: 11, color: { argb: col === 1 ? 'FF93441E' : 'FF212631' } };
        cell.alignment = { vertical: 'middle', wrapText: true };
        if (cell.value instanceof Date) cell.numFmt = 'dd/mm/yyyy hh:mm';
      });
    });
  }
  return new Uint8Array(await book.xlsx.writeBuffer());
}
