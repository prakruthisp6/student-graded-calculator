const sqlite = require('node:sqlite');
const path = require('path');

const Database = sqlite.Database || sqlite.DatabaseSync;
const dbPath = path.resolve(__dirname, 'grade_calculator.db');
const db = new Database(dbPath);

db.exec(
  'CREATE TABLE IF NOT EXISTS grade_reports (' +
    'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
    'student_name TEXT NOT NULL, ' +
    'semester TEXT NOT NULL, ' +
    'subjects_json TEXT NOT NULL, ' +
    'total_obtained REAL NOT NULL, ' +
    'total_max REAL NOT NULL, ' +
    'percentage REAL NOT NULL, ' +
    'gpa REAL NOT NULL, ' +
    'letter_grade TEXT NOT NULL, ' +
    'status TEXT NOT NULL, ' +
    'created_at DATETIME DEFAULT CURRENT_TIMESTAMP' +
  ')'
);

console.log('Connected to SQLite database (grade_calculator.db)');
module.exports = db;
