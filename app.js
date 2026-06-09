const boardElement = document.getElementById('sudoku-board');
const statusElement = document.getElementById('status');
const newPuzzleButton = document.getElementById('new-puzzle');
const validateButton = document.getElementById('validate');
const solveButton = document.getElementById('solve');
const resetButton = document.getElementById('reset');
const hintButton = document.getElementById('hint');
const clearHistoryButton = document.getElementById('clear-history');
const historyList = document.getElementById('history-list');
const difficultySelect = document.getElementById('difficulty');
const timerElement = document.getElementById('timer');
const bestTimeElement = document.getElementById('best-time');
const hintsUsedElement = document.getElementById('hints-used');

const DIFFICULTY_SETTINGS = {
  easy: { label: 'Easy', removeCount: 44 },
  medium: { label: 'Medium', removeCount: 52 },
  hard: { label: 'Hard', removeCount: 56 },
};

const cells = [];
let puzzle = [];
let solution = [];
let fixed = [];
let startTime = null;
let timerInterval = null;
let hintsUsed = 0;

function createBoard() {
  boardElement.innerHTML = '';
  cells.length = 0;

  for (let i = 0; i < 81; i += 1) {
    const cell = document.createElement('div');
    cell.className = 'cell';

    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 1;
    input.inputMode = 'numeric';
    input.pattern = '[1-9]';
    input.autocomplete = 'off';
    input.placeholder = '';

    input.addEventListener('input', () => {
      input.value = input.value.replace(/[^1-9]/g, '');
      validateCurrentBoard(false);
      checkForCompletion();
    });

    cell.appendChild(input);
    boardElement.appendChild(cell);
    cells.push({ cell, input });
  }
}

function setPuzzle(puzzleData, solutionData) {
  puzzle = puzzleData.slice();
  solution = solutionData.slice();
  fixed = puzzle.map((value) => value !== 0);

  cells.forEach((entry, index) => {
    const value = puzzle[index];
    entry.input.value = value === 0 ? '' : value;
    entry.input.disabled = fixed[index];
    entry.cell.classList.toggle('readonly', fixed[index]);
    entry.cell.classList.remove('invalid', 'hinted');
  });

  updateBestTimeDisplay();
  setStatus(`New ${DIFFICULTY_SETTINGS[difficultySelect.value].label} puzzle ready!`);
}

function getBoard() {
  return cells.map((entry) => {
    const value = entry.input.value;
    return value === '' ? 0 : Number(value);
  });
}

function validateCurrentBoard(showMessage = true) {
  const board = getBoard();
  let valid = true;
  cells.forEach((entry) => entry.cell.classList.remove('invalid'));

  for (let i = 0; i < 81; i += 1) {
    const value = board[i];
    if (value === 0) continue;

    const row = Math.floor(i / 9);
    const col = i % 9;
    const boxRow = Math.floor(row / 3) * 3;
    const boxCol = Math.floor(col / 3) * 3;

    for (let j = 0; j < 9; j += 1) {
      if (j !== col && board[row * 9 + j] === value) {
        valid = false;
        cells[i].cell.classList.add('invalid');
        cells[row * 9 + j].cell.classList.add('invalid');
      }
      if (j !== row && board[j * 9 + col] === value) {
        valid = false;
        cells[i].cell.classList.add('invalid');
        cells[j * 9 + col].cell.classList.add('invalid');
      }
    }

    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        const cellIndex = (boxRow + r) * 9 + (boxCol + c);
        if (cellIndex !== i && board[cellIndex] === value) {
          valid = false;
          cells[i].cell.classList.add('invalid');
          cells[cellIndex].cell.classList.add('invalid');
        }
      }
    }
  }

  if (showMessage) {
    setStatus(valid
      ? 'No rule violations found. Keep going!'
      : 'Invalid placement detected. Conflicting cells are highlighted.');
  }

  return valid;
}

function generatePuzzle(difficulty) {
  const board = Array(81).fill(0);
  generateFullSolution(board);
  const solutionBoard = board.slice();
  const puzzleBoard = removeCells(solutionBoard.slice(), DIFFICULTY_SETTINGS[difficulty].removeCount);
  return { puzzleBoard, solutionBoard };
}

function generateFullSolution(board) {
  return fillCell(board, 0);
}

function fillCell(board, index) {
  if (index === 81) return true;

  const row = Math.floor(index / 9);
  const candidates = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);

  for (const value of candidates) {
    if (canPlace(board, row, index % 9, value)) {
      board[index] = value;
      if (fillCell(board, index + 1)) return true;
      board[index] = 0;
    }
  }

  return false;
}

function removeCells(board, removeCount) {
  const positions = Array.from({ length: 81 }, (_, index) => index).sort(() => Math.random() - 0.5);
  let removed = 0;

  for (const position of positions) {
    if (removed >= removeCount) break;
    const saved = board[position];
    board[position] = 0;

    if (countSolutions(board, 0, 2) === 1) {
      removed += 1;
    } else {
      board[position] = saved;
    }
  }

  return board;
}

function countSolutions(board, startIndex, limit) {
  const nextEmpty = board.findIndex((value, index) => value === 0 && index >= startIndex);
  if (nextEmpty === -1) return 1;

  const row = Math.floor(nextEmpty / 9);
  const col = nextEmpty % 9;
  let count = 0;

  for (let value = 1; value <= 9; value += 1) {
    if (canPlace(board, row, col, value)) {
      board[nextEmpty] = value;
      count += countSolutions(board, nextEmpty + 1, limit - count);
      board[nextEmpty] = 0;
      if (count >= limit) {
        return count;
      }
    }
  }

  return count;
}

function shuffleArray(array) {
  return array
    .map((value) => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map((item) => item.value);
}

function canPlace(board, row, col, value) {
  for (let i = 0; i < 9; i += 1) {
    if (board[row * 9 + i] === value) return false;
    if (board[i * 9 + col] === value) return false;
  }

  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;

  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      if (board[(boxRow + r) * 9 + boxCol + c] === value) {
        return false;
      }
    }
  }

  return true;
}

function startTimer() {
  stopTimer();
  startTime = Date.now();
  updateTimer();
  timerInterval = setInterval(updateTimer, 250);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimer() {
  if (!startTime) return;
  timerElement.textContent = formatTime(Math.floor((Date.now() - startTime) / 1000));
}

function getElapsedSeconds() {
  return startTime ? Math.floor((Date.now() - startTime) / 1000) : 0;
}

function formatTime(seconds) {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remainder = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function saveBestTime() {
  const difficulty = difficultySelect.value;
  const key = `sudoku-best-${difficulty}`;
  const elapsed = getElapsedSeconds();
  const previous = Number(localStorage.getItem(key));

  if (!previous || elapsed < previous) {
    localStorage.setItem(key, String(elapsed));
    updateBestTimeDisplay();
    return true;
  }

  return false;
}

function getHistory() {
  const raw = localStorage.getItem('sudoku-history');
  try {
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setHistory(history) {
  localStorage.setItem('sudoku-history', JSON.stringify(history));
}

function addHistoryEntry(result) {
  const history = getHistory();
  const entry = {
    date: new Date().toISOString(),
    difficulty: difficultySelect.value,
    time: getElapsedSeconds(),
    hints: hintsUsed,
    result,
  };

  history.unshift(entry);
  setHistory(history.slice(0, 12));
  renderHistory();
}

function renderHistory() {
  const history = getHistory();
  historyList.innerHTML = '';

  if (history.length === 0) {
    historyList.innerHTML = '<li class="history-item"><span>No games played yet.</span></li>';
    return;
  }

  history.forEach((entry) => {
    const item = document.createElement('li');
    item.className = 'history-item';
    item.innerHTML = `
      <span>${formatHistoryDate(entry.date)} — ${entry.difficulty}</span>
      <div class="history-meta">
        <span>${entry.result}</span>
        <span>${formatTime(entry.time)}</span>
        <span>Hints: ${entry.hints}</span>
      </div>
    `;
    historyList.appendChild(item);
  });
}

function formatHistoryDate(isoDate) {
  const date = new Date(isoDate);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function clearHistory() {
  localStorage.removeItem('sudoku-history');
  renderHistory();
}

function updateBestTimeDisplay() {
  const difficulty = difficultySelect.value;
  const stored = localStorage.getItem(`sudoku-best-${difficulty}`);
  bestTimeElement.textContent = stored ? formatTime(Number(stored)) : '--:--';
}

function setStatus(message) {
  statusElement.textContent = message;
}

function checkForCompletion() {
  const board = getBoard();
  if (board.includes(0)) return false;
  if (!validateCurrentBoard(false)) return false;

  stopTimer();
  const elapsed = getElapsedSeconds();
  const isNewRecord = saveBestTime();
  addHistoryEntry('Completed');

  setStatus(`Puzzle complete in ${formatTime(elapsed)}${isNewRecord ? ' — new best time!' : '.'}`);
  return true;
}

function solveCurrentBoard() {
  if (solution.length === 81) {
    solution.forEach((value, index) => {
      if (!fixed[index]) {
        cells[index].input.value = value;
      }
      cells[index].cell.classList.remove('invalid');
    });
    stopTimer();
    setStatus('Solution revealed. Try another puzzle to improve your time.');
    return;
  }

  const board = getBoard();

  if (!validateCurrentBoard(false)) {
    setStatus('Current board has invalid placements; solve may fail.');
  }

  const attempt = board.slice();
  const solved = solveBoard(attempt);

  if (solved) {
    attempt.forEach((value, index) => {
      cells[index].input.value = value === 0 ? '' : value;
      cells[index].cell.classList.remove('invalid');
    });
    stopTimer();
    addHistoryEntry('Solved');
    setStatus('Solved! You can review or challenge yourself with another puzzle.');
  } else {
    setStatus('Unable to solve the current board. There may be a contradiction.');
  }
}

function giveHint() {
  const board = getBoard();
  const emptyIndexes = board
    .map((value, index) => (value === 0 ? index : -1))
    .filter((index) => index >= 0);

  if (emptyIndexes.length === 0) {
    setStatus('Board is already complete.');
    return;
  }

  const randomIndex = emptyIndexes[Math.floor(Math.random() * emptyIndexes.length)];
  cells[randomIndex].input.value = solution[randomIndex];
  cells[randomIndex].cell.classList.add('hinted');
  hintsUsed += 1;
  hintsUsedElement.textContent = String(hintsUsed);
  validateCurrentBoard(false);
  checkForCompletion();
  setStatus('Hint applied. Keep going!');
}

function resetBoard() {
  cells.forEach((entry, index) => {
    if (!fixed[index]) {
      entry.input.value = '';
      entry.cell.classList.remove('invalid', 'hinted');
    }
  });

  hintsUsed = 0;
  hintsUsedElement.textContent = '0';
  setStatus('Board reset. Continue solving the same puzzle.');
}

function loadNewGame() {
  setStatus('Generating puzzle...');
  const difficulty = difficultySelect.value;
  const { puzzleBoard, solutionBoard } = generatePuzzle(difficulty);
  setPuzzle(puzzleBoard, solutionBoard);
  hintsUsed = 0;
  hintsUsedElement.textContent = '0';
  startTimer();
}

newPuzzleButton.addEventListener('click', loadNewGame);
validateButton.addEventListener('click', () => validateCurrentBoard(true));
hintButton.addEventListener('click', giveHint);
solveButton.addEventListener('click', solveCurrentBoard);
resetButton.addEventListener('click', resetBoard);
clearHistoryButton.addEventListener('click', clearHistory);
difficultySelect.addEventListener('change', () => {
  updateBestTimeDisplay();
  renderHistory();
});

createBoard();
renderHistory();
loadNewGame();
