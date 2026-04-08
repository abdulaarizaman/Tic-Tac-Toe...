"use strict";

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const ui = {
  modeText: document.querySelector("#mode-text"),
  statusText: document.querySelector("#status-text"),
  scoreText: document.querySelector("#score-text"),
  cells: Array.from(document.querySelectorAll(".cell")),
  newGameBtn: document.querySelector("#new-game-btn"),
  changeModeBtn: document.querySelector("#change-mode-btn"),
  modeModal: document.querySelector("#mode-modal"),
  modeOptions: Array.from(document.querySelectorAll(".mode-option")),
};

const state = {
  mode: null,
  board: Array(9).fill(null),
  turn: "X",
  active: false,
  winningLine: null,
  aiRounds: 0,
  score: { x: 0, o: 0, draw: 0 },
};

let aiTimer = null;

init();

function init() {
  ui.cells.forEach((cell) => {
    cell.addEventListener("click", () => {
      const index = Number(cell.dataset.index);
      onCellClick(index);
    });
  });

  ui.modeOptions.forEach((btn) => {
    btn.addEventListener("click", () => {
      setMode(btn.dataset.mode);
    });
  });

  ui.newGameBtn.addEventListener("click", startNewRound);
  ui.changeModeBtn.addEventListener("click", openModeModal);

  registerServiceWorker();
  render();
  openModeModal();
}

function registerServiceWorker() {
  const hasServiceWorker = "serviceWorker" in navigator;
  const isLocalhost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "::1";
  const isSecure = window.location.protocol === "https:" || isLocalhost;

  if (!hasServiceWorker || !isSecure) {
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch((error) => {
      console.error("Service worker registration failed:", error);
    });
  });
}

function setMode(mode) {
  state.mode = mode === "ai" ? "ai" : "pvp";
  state.score = { x: 0, o: 0, draw: 0 };
  state.aiRounds = 0;
  closeModeModal();
  startNewRound();
}

function startNewRound() {
  clearAiTimer();
  state.board = Array(9).fill(null);
  state.turn = "X";
  state.active = !!state.mode;
  state.winningLine = null;
  render();

  if (isAiTurn()) {
    scheduleAiMove();
  }
}

function onCellClick(index) {
  if (!state.active || state.board[index] !== null || isAiTurn()) {
    return;
  }

  playMove(index);
}

function playMove(index) {
  state.board[index] = state.turn;
  const result = evaluateBoard(state.board);

  if (result.winner || result.draw) {
    finishRound(result);
    return;
  }

  state.turn = opposite(state.turn);
  render();

  if (isAiTurn()) {
    scheduleAiMove();
  }
}

function finishRound(result) {
  state.active = false;
  state.winningLine = result.line;

  if (result.winner === "X") {
    state.score.x += 1;
  } else if (result.winner === "O") {
    state.score.o += 1;
  } else {
    state.score.draw += 1;
  }

  if (state.mode === "ai") {
    state.aiRounds += 1;
  }

  render();
}

function scheduleAiMove() {
  clearAiTimer();
  aiTimer = window.setTimeout(() => {
    if (!isAiTurn()) {
      return;
    }
    const move = pickAiMove();
    playMove(move);
  }, 380);
}

function clearAiTimer() {
  if (aiTimer !== null) {
    window.clearTimeout(aiTimer);
    aiTimer = null;
  }
}

function pickAiMove() {
  const open = availableMoves(state.board);
  if (!open.length) {
    return 0;
  }

  const level = getAiLevel();
  const tactical = findWinningOrBlockingMove(state.board);

  if (level === 1) {
    if (tactical !== null && Math.random() > 0.55) {
      return tactical;
    }
    return randomFrom(open);
  }

  if (level === 2) {
    if (tactical !== null) {
      return tactical;
    }
    if (state.board[4] === null) {
      return 4;
    }
    return randomFrom(open);
  }

  const best = minimaxBestMove(state.board.slice());
  return best === null ? randomFrom(open) : best;
}

function getAiLevel() {
  if (state.aiRounds < 3) {
    return 1;
  }
  if (state.aiRounds < 7) {
    return 2;
  }
  return 3;
}

function findWinningOrBlockingMove(board) {
  return findCriticalMove(board, "O") ?? findCriticalMove(board, "X");
}

function findCriticalMove(board, symbol) {
  const open = availableMoves(board);
  for (let i = 0; i < open.length; i += 1) {
    const move = open[i];
    board[move] = symbol;
    const result = evaluateBoard(board);
    board[move] = null;
    if (result.winner === symbol) {
      return move;
    }
  }
  return null;
}

function minimaxBestMove(board) {
  const result = minimax(board, "O");
  return typeof result.index === "number" ? result.index : null;
}

function minimax(board, player) {
  const result = evaluateBoard(board);
  if (result.winner === "O") {
    return { score: 10 };
  }
  if (result.winner === "X") {
    return { score: -10 };
  }
  if (result.draw) {
    return { score: 0 };
  }

  const open = availableMoves(board);
  const maximizing = player === "O";
  let best = { score: maximizing ? -Infinity : Infinity, index: open[0] };

  for (let i = 0; i < open.length; i += 1) {
    const move = open[i];
    board[move] = player;
    const child = minimax(board, opposite(player));
    board[move] = null;

    if (maximizing && child.score > best.score) {
      best = { score: child.score, index: move };
    }
    if (!maximizing && child.score < best.score) {
      best = { score: child.score, index: move };
    }
  }

  return best;
}

function evaluateBoard(board) {
  for (let i = 0; i < WIN_LINES.length; i += 1) {
    const [a, b, c] = WIN_LINES[i];
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: WIN_LINES[i], draw: false };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: null, line: null, draw: true };
  }
  return { winner: null, line: null, draw: false };
}

function render() {
  renderBoard();
  renderText();
}

function renderBoard() {
  ui.cells.forEach((cell, index) => {
    const value = state.board[index];
    const isWin = state.winningLine?.includes(index);

    cell.textContent = value || "";
    cell.classList.toggle("x", value === "X");
    cell.classList.toggle("o", value === "O");
    cell.classList.toggle("win", !!isWin);
    cell.disabled = !state.active || value !== null || isAiTurn();
  });
}

function renderText() {
  const modeLabel =
    state.mode === "ai" ? "AI vs Human" : state.mode === "pvp" ? "Player vs Player" : "Not selected";
  ui.modeText.textContent = `Mode: ${modeLabel}`;

  const result = evaluateBoard(state.board);
  if (!state.mode) {
    ui.statusText.textContent = "Choose a mode to start.";
  } else if (!state.active && result.winner) {
    const label = state.mode === "ai" && result.winner === "O" ? "AI" : `Player ${result.winner}`;
    ui.statusText.textContent = `${label} wins!`;
  } else if (!state.active && result.draw) {
    ui.statusText.textContent = "It's a draw.";
  } else if (isAiTurn()) {
    ui.statusText.textContent = "AI is thinking...";
  } else if (state.mode === "ai") {
    ui.statusText.textContent = "Your turn (X).";
  } else {
    ui.statusText.textContent = `Player ${state.turn}'s turn.`;
  }

  ui.scoreText.textContent = `X: ${state.score.x} | O: ${state.score.o} | Draw: ${state.score.draw}`;
}

function openModeModal() {
  clearAiTimer();
  ui.modeModal.classList.remove("hidden");
}

function closeModeModal() {
  ui.modeModal.classList.add("hidden");
}

function isAiTurn() {
  return state.mode === "ai" && state.active && state.turn === "O";
}

function availableMoves(board) {
  return board.flatMap((cell, index) => (cell === null ? [index] : []));
}

function randomFrom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function opposite(symbol) {
  return symbol === "X" ? "O" : "X";
}
