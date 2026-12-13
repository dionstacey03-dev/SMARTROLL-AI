import assert from 'node:assert/strict';
import {test} from 'node:test';
import {exportStudentAttendanceCsv} from '../src/utils/csvExport';
import type {StudentRecord} from '../src/data/attendanceData';

const sampleStudent: StudentRecord = {
  id: 'student-1',
  name: 'Doe, "Jane"',
  studentCode: '=HYPERLINK("https://example.com","open")',
  grade: '10',
  classId: 'class-10a',
  className: '10A',
  guardianName: 'Alex Doe',
  guardianContact: '+94770000000',
  status: 'present',
  checkInTime: '08:15',
  termAttendanceRate: 79.5,
  extracurricularCategory: 'None',
  extracurricularActivities: [],
  extracurricularHoursPerWeek: 0,
  note: 'First line\nSecond line',
};

async function captureCsv(run: () => void): Promise<{csv: string; filename: string}> {
  let capturedBlob: Blob | undefined;
  let filename = '';
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;

  URL.createObjectURL = (blob: Blob) => {
    capturedBlob = blob;
    return 'blob:smartroll-test';
  };
  URL.revokeObjectURL = () => undefined;

  const link = {
    href: '',
    setAttribute: (name: string, value: string) => {
      if (name === 'download') filename = value;
    },
    click: () => undefined,
  };
  globalThis.document = {
    createElement: () => link,
    body: {appendChild: () => undefined, removeChild: () => undefined},
  } as unknown as Document;
  globalThis.window = {
    setTimeout: (callback: () => void) => {
      callback();
      return 1;
    },
  } as unknown as Window & typeof globalThis;

  try {
    run();
    assert.ok(capturedBlob, 'CSV export should create a Blob');
    return {csv: new TextDecoder('utf-8', {ignoreBOM: true}).decode(await capturedBlob.arrayBuffer()), filename};
  } finally {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
    globalThis.document = originalDocument;
    globalThis.window = originalWindow;
  }
}

test('exports attendance rows with spreadsheet-safe escaping and UTF-8 BOM', async () => {
  const result = await captureCsv(() => exportStudentAttendanceCsv([sampleStudent], 80, 'attendance.csv'));

  assert.equal(result.filename, 'attendance.csv');
  assert.ok(result.csv.startsWith('\uFEFF'));
  assert.ok(result.csv.includes("'=HYPERLINK"));
  assert.ok(result.csv.includes('"Doe, ""Jane"""'));
  assert.ok(result.csv.includes('"First line\nSecond line"'));
  assert.ok(result.csv.includes('Below 80% Threshold'));
});

test('marks attendance exactly at the threshold as nominal', async () => {
  const student = {...sampleStudent, termAttendanceRate: 80};
  const result = await captureCsv(() => exportStudentAttendanceCsv([student], 80, 'threshold.csv'));

  assert.ok(result.csv.includes('Nominal'));
  assert.ok(!result.csv.includes('Below 80% Threshold'));
});
