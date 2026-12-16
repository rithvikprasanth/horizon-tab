// Made-up courses, laid out the ways different portals do it.
import assert from 'node:assert/strict';
import { readAttendance, overall, percent, advice } from '../js/attendance.js';

// serial number, slot type, a Total row that spans columns
const spanned = [
  ['Sr.', 'Slot Type', 'Course', 'Conducted', 'Present', 'Absent', 'Attendance %'],
  ['1', 'Theory', 'AB101 - TOTAL QUALITY MANAGEMENT', '40', '30', '10', '75.00 %'],
  ['2', 'Practical', 'AB101 - TOTAL QUALITY MANAGEMENT', '10', '5', '5', '50.00 %'],
  ['Total', '', '', '50', '35', '15', '70.00 %'],
];
const rows = readAttendance([[['Menu', 'Home']], spanned]);
assert.deepEqual(rows, [
  { name: 'AB101 - TOTAL QUALITY MANAGEMENT', type: 'Theory', held: 40, present: 30 },
  { name: 'AB101 - TOTAL QUALITY MANAGEMENT', type: 'Practical', held: 10, present: 5 },
]);
assert.deepEqual(overall(rows), { held: 50, present: 35 });

// a title row first, code and name apart, other words, "Total Present" isn't the total
assert.deepEqual(readAttendance([[['Attendance 2026', '', '', '', ''], ['Subject Code', 'Subject Name', 'Total Present', 'Total Classes', 'Absent %'], ['X1', 'Physics', '9', '12', '25']]]), [{ name: 'Physics', type: '', held: 12, present: 9 }]);
assert.deepEqual(readAttendance([[['Subject', 'Attendance'], ['Maths', '18/20 (90%)']]]), [{ name: 'Maths', type: '', held: 20, present: 18 }]);
assert.deepEqual(readAttendance([[['Paper', 'Attendance Percentage'], ['Law', '81.5%'], ['Average', '81.5%']]]), [{ name: 'Law', type: '', pct: 81.5 }]);
// not attendance: marks, a list of absent days, nonsense counts
assert.deepEqual(readAttendance([[['Subject', 'Total', 'Percentage'], ['Maths', '80', '80%']], [['Date', 'Course', 'Slot'], ['1 Dec', 'Maths', '2']], [['Course', 'Held', 'Present'], ['Maths', '5', '9']]]), []);
assert.deepEqual(readAttendance([]), []);

const say = (present, held, target = 75) => advice({ present, held }, target);
assert.equal(say(130, 180), 'Attend next 20'); // 150 of 200 is exactly 75%
assert.equal(say(3, 4), 'Can’t miss any');
assert.equal(say(10, 10), 'Can miss 3'); // 10 of 13 is 76.9%, 10 of 14 is 71.4%
assert.equal(say(0, 0), '');
assert.equal(say(9, 10, 100), 'Can’t reach 100%');
assert.equal(say(10, 10, 100), 'Can’t miss any');
assert.equal(percent({ held: 0, present: 0 }), null);
console.log('ok');
