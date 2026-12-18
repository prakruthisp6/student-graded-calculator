const express = require('express');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Check if an older grade_reports table still has a user_id column
function hasUserIdColumn() {
  const cols = db.prepare('PRAGMA table_info(grade_reports)').all();
  return cols.some((c) => c.name === 'user_id');
}

// GET all saved grade reports
app.get('/api/reports', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM grade_reports ORDER BY id DESC').all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST save a new grade report
app.post('/api/reports', (req, res) => {
  const {
    student_name,
    semester,
    subjects,
    total_obtained,
    total_max,
    percentage,
    gpa,
    letter_grade,
    status
  } = req.body;

  if (!student_name || !semester || !Array.isArray(subjects) || subjects.length === 0) {
    return res.status(400).json({ error: 'Student name, semester, and at least one subject are required.' });
  }

  try {
    let result;
    if (hasUserIdColumn()) {
      const stmt = db.prepare(
        'INSERT INTO grade_reports ' +
        '(user_id, student_name, semester, subjects_json, total_obtained, total_max, percentage, gpa, letter_grade, status) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      );
      result = stmt.run(
        0,
        student_name.trim(),
        semester.trim(),
        JSON.stringify(subjects),
        Number(total_obtained),
        Number(total_max),
        Number(percentage),
        Number(gpa),
        letter_grade,
        status
      );
    } else {
      const stmt = db.prepare(
        'INSERT INTO grade_reports ' +
        '(student_name, semester, subjects_json, total_obtained, total_max, percentage, gpa, letter_grade, status) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      );
      result = stmt.run(
        student_name.trim(),
        semester.trim(),
        JSON.stringify(subjects),
        Number(total_obtained),
        Number(total_max),
        Number(percentage),
        Number(gpa),
        letter_grade,
        status
      );
    }

    res.status(201).json({ id: Number(result.lastInsertRowid), message: 'Report saved!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE a saved grade report
app.delete('/api/reports/:id', (req, res) => {
  const { id } = req.params;
  try {
    const result = db.prepare('DELETE FROM grade_reports WHERE id = ?').run(Number(id));
    if (result.changes === 0) return res.status(404).json({ error: 'Report not found.' });
    res.json({ message: 'Report deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log('Student Grade Calculator running at http://localhost:' + PORT);
});
