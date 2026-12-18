const subjectsContainer = document.getElementById('subjectsContainer');
const gradeForm = document.getElementById('gradeForm');
const saveMessage = document.getElementById('saveMessage');
const reportsList = document.getElementById('reportsList');
const emptyReports = document.getElementById('emptyReports');

function getGradeInfo(pct) {
  if (pct >= 90) return { letter: 'A+', points: 10 };
  if (pct >= 80) return { letter: 'A', points: 9 };
  if (pct >= 70) return { letter: 'B+', points: 8 };
  if (pct >= 60) return { letter: 'B', points: 7 };
  if (pct >= 50) return { letter: 'C', points: 6 };
  if (pct >= 40) return { letter: 'D', points: 5 };
  return { letter: 'F', points: 0 };
}

function createSubjectRow(name, credits, obtained, maxMarks) {
  const row = document.createElement('div');
  row.className = 'subject-row';

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.placeholder = 'Subject (e.g., Math)';
  nameInput.className = 'subj-name';
  nameInput.required = true;
  nameInput.value = name || '';

  const creditInput = document.createElement('input');
  creditInput.type = 'number';
  creditInput.min = '1';
  creditInput.max = '20';
  creditInput.className = 'subj-credit';
  creditInput.required = true;
  creditInput.value = credits !== undefined ? credits : 4;

  const obtInput = document.createElement('input');
  obtInput.type = 'number';
  obtInput.min = '0';
  obtInput.step = '0.5';
  obtInput.placeholder = '85';
  obtInput.className = 'subj-obt';
  obtInput.required = true;
  obtInput.value = obtained !== undefined ? obtained : '';

  const maxInput = document.createElement('input');
  maxInput.type = 'number';
  maxInput.min = '1';
  maxInput.step = '0.5';
  maxInput.className = 'subj-max';
  maxInput.required = true;
  maxInput.value = maxMarks !== undefined ? maxMarks : 100;

  const gradeBadge = document.createElement('div');
  gradeBadge.className = 'row-grade';
  gradeBadge.textContent = '-';

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'btn-remove no-print';
  removeBtn.textContent = 'X';
  removeBtn.onclick = () => {
    if (subjectsContainer.children.length > 1) {
      row.remove();
      calculateAll();
    }
  };

  [creditInput, obtInput, maxInput].forEach((el) => {
    el.addEventListener('input', calculateAll);
  });

  row.append(nameInput, creditInput, obtInput, maxInput, gradeBadge, removeBtn);
  subjectsContainer.appendChild(row);
  calculateAll();
}

function calculateAll() {
  const rows = subjectsContainer.querySelectorAll('.subject-row');
  let totalObtained = 0;
  let totalMax = 0;
  let totalCredits = 0;
  let weightedPoints = 0;
  let hasEnteredMarks = false;
  let anyFail = false;

  const subjectsData = [];

  rows.forEach((row) => {
    const name = row.querySelector('.subj-name').value.trim();
    const credits = Number(row.querySelector('.subj-credit').value) || 0;
    const obtRaw = row.querySelector('.subj-obt').value;
    const maxMarks = Number(row.querySelector('.subj-max').value) || 0;
    const gradeEl = row.querySelector('.row-grade');

    if (obtRaw === '' || maxMarks <= 0) {
      gradeEl.textContent = '-';
      return;
    }

    hasEnteredMarks = true;
    const obtained = Number(obtRaw);
    const pct = (obtained / maxMarks) * 100;
    const info = getGradeInfo(pct);

    gradeEl.textContent = info.letter;
    if (pct < 40) anyFail = true;

    totalObtained += obtained;
    totalMax += maxMarks;
    totalCredits += credits;
    weightedPoints += info.points * credits;

    subjectsData.push({
      name: name || 'Subject',
      credits: credits,
      obtained: obtained,
      maxMarks: maxMarks,
      grade: info.letter
    });
  });

  if (!hasEnteredMarks || totalMax <= 0) {
    document.getElementById('totalMarksDisplay').textContent = '0 / 0';
    document.getElementById('percentageDisplay').textContent = '0.00%';
    document.getElementById('gradeDisplay').textContent = '-';
    document.getElementById('gpaDisplay').textContent = '0.00';
    const statusEl = document.getElementById('statusDisplay');
    statusEl.textContent = '-';
    statusEl.className = '';
    return null;
  }

  const overallPct = (totalObtained / totalMax) * 100;
  const gpa = totalCredits > 0 ? weightedPoints / totalCredits : 0;
  const overallInfo = getGradeInfo(overallPct);
  const status = anyFail || overallPct < 40 ? 'FAIL' : 'PASS';

  document.getElementById('totalMarksDisplay').textContent = totalObtained + ' / ' + totalMax;
  document.getElementById('percentageDisplay').textContent = overallPct.toFixed(2) + '%';
  document.getElementById('gradeDisplay').textContent = overallInfo.letter;
  document.getElementById('gpaDisplay').textContent = gpa.toFixed(2);

  const statusEl = document.getElementById('statusDisplay');
  statusEl.textContent = status;
  statusEl.className = status === 'PASS' ? 'pass-text' : 'fail-text';

  return {
    subjects: subjectsData,
    total_obtained: totalObtained,
    total_max: totalMax,
    percentage: Number(overallPct.toFixed(2)),
    gpa: Number(gpa.toFixed(2)),
    letter_grade: overallInfo.letter,
    status: status
  };
}

document.getElementById('addSubjectBtn').addEventListener('click', () => {
  createSubjectRow('', 4, '', 100);
});

document.getElementById('resetBtn').addEventListener('click', () => {
  gradeForm.reset();
  subjectsContainer.innerHTML = '';
  saveMessage.textContent = '';
  createSubjectRow('Mathematics', 4, '', 100);
  createSubjectRow('Science', 4, '', 100);
  createSubjectRow('English', 3, '', 100);
});

document.getElementById('printBtn').addEventListener('click', () => {
  window.print();
});

gradeForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const summary = calculateAll();
  if (!summary || summary.subjects.length === 0) {
    saveMessage.textContent = 'Please enter marks for at least one subject.';
    return;
  }

  const payload = {
    student_name: document.getElementById('studentName').value,
    semester: document.getElementById('semester').value,
    subjects: summary.subjects,
    total_obtained: summary.total_obtained,
    total_max: summary.total_max,
    percentage: summary.percentage,
    gpa: summary.gpa,
    letter_grade: summary.letter_grade,
    status: summary.status
  };

  try {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      saveMessage.textContent = 'Report saved to database!';
      fetchReports();
    } else {
      const err = await res.json();
      saveMessage.textContent = err.error || 'Failed to save report.';
    }
  } catch (error) {
    saveMessage.textContent = 'Error connecting to server.';
  }
});

async function fetchReports() {
  try {
    const res = await fetch('/api/reports');
    const reports = await res.json();
    reportsList.innerHTML = '';

    if (reports.length === 0) {
      emptyReports.style.display = 'block';
      return;
    }

    emptyReports.style.display = 'none';

    reports.forEach((rep) => {
      const li = document.createElement('li');
      li.className = 'report-item';

      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = rep.student_name + ' — ' + rep.semester;

      const meta = document.createElement('div');
      meta.className = 'report-meta';
      meta.textContent =
        'Marks: ' + rep.total_obtained + '/' + rep.total_max +
        ' | ' + rep.percentage + '%' +
        ' | Grade: ' + rep.letter_grade +
        ' | SGPA: ' + rep.gpa +
        ' | ' + rep.status;

      info.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'report-actions';

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'btn-load';
      loadBtn.textContent = 'Load';
      loadBtn.onclick = () => {
        document.getElementById('studentName').value = rep.student_name;
        document.getElementById('semester').value = rep.semester;
        subjectsContainer.innerHTML = '';
        const subs = JSON.parse(rep.subjects_json);
        subs.forEach((s) => createSubjectRow(s.name, s.credits, s.obtained, s.maxMarks));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-del';
      delBtn.textContent = 'Delete';
      delBtn.onclick = async () => {
        await fetch('/api/reports/' + rep.id, { method: 'DELETE' });
        fetchReports();
      };

      actions.append(loadBtn, delBtn);
      li.append(info, actions);
      reportsList.appendChild(li);
    });
  } catch (error) {
    console.error('Failed to load reports:', error);
  }
}

document.getElementById('calcTargetBtn').addEventListener('click', () => {
  const current = Number(document.getElementById('currentScore').value);
  const weight = Number(document.getElementById('finalWeight').value);
  const desired = Number(document.getElementById('desiredScore').value);
  const resultEl = document.getElementById('targetResult');

  if (!weight || weight <= 0 || weight >= 100 || isNaN(current) || isNaN(desired)) {
    resultEl.textContent = 'Please enter valid numbers (Final Weight between 1 and 99).';
    return;
  }

  const w = weight / 100;
  const needed = (desired - current * (1 - w)) / w;

  if (needed <= 0) {
    resultEl.textContent = 'You already reached your target! Even 0% on the final keeps you above ' + desired + '%.';
  } else if (needed > 100) {
    resultEl.textContent = 'You would need ' + needed.toFixed(1) + '% (above 100%), so aim slightly lower or check extra credit.';
  } else {
    resultEl.textContent = 'You need ' + needed.toFixed(1) + '% on your final exam to get ' + desired + '% overall.';
  }
});

createSubjectRow('Mathematics', 4, '', 100);
createSubjectRow('Science', 4, '', 100);
createSubjectRow('English', 3, '', 100);
fetchReports();
