// ===== Crossword model =====
let currentPuzzleIndex = 0;
let model, rows, cols, solution, isBlack, numbers, cellAcrossNum, cellDownNum, acrossWords, downWords;

// userGrid holds what's currently typed into each cell
let userGrid;

let currentDir = "across"; // 'across' | 'down'
let currentCell = null; // [r, c]

function setPuzzle(index) {
  currentPuzzleIndex = index;
  model = buildModel(PUZZLES[index]);
  ({ rows, cols, solution, isBlack, numbers, cellAcrossNum, cellDownNum, acrossWords, downWords } = model);
  userGrid = Array.from({ length: rows }, () => Array(cols).fill(""));
  currentCell = null;
  currentDir = "across";
}
setPuzzle(currentPuzzleIndex);

// ===== Networking state =====
let peer = null;
let conn = null;
let isHost = false;
let myName = "";
let peerName = "";
const MY_COLOR = "#FF8C66"; // coral
const PEER_COLOR = "#3FBFB5"; // teal

// ===== DOM refs =====
const el = (id) => document.getElementById(id);
const lobby = el("lobby");
const gameScreen = el("game");
const winOverlay = el("winOverlay");

// ---------- Lobby tabs ----------
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const tab = btn.dataset.tab;
    el("hostPanel").classList.toggle("hidden", tab !== "host");
    el("joinPanel").classList.toggle("hidden", tab !== "join");
  });
});

// Restore saved name
const savedName = localStorage.getItem("cozyCrosswordName");
if (savedName) el("nameInput").value = savedName;

// ---------- Responsive cell sizing ----------
function updateCellSize() {
  const grid = el("grid");
  if (!grid) return;
  const gap = 4;
  const padding = 16; // grid's own padding
  const boardPadding = 48; // surrounding card padding
  const availableWidth = window.innerWidth - boardPadding - padding;
  const availableHeight = window.innerHeight * 0.5;
  const maxByWidth = Math.floor((availableWidth - gap * (cols - 1)) / cols);
  const maxByHeight = Math.floor((availableHeight - gap * (rows - 1)) / rows);
  const size = Math.max(28, Math.min(50, maxByWidth, maxByHeight));
  grid.style.setProperty("--cell-size", size + "px");
}
window.addEventListener("resize", updateCellSize);

// ---------- Build the grid UI ----------
function buildGrid() {
  const grid = el("grid");
  grid.style.setProperty("--cols", cols);
  grid.style.setProperty("--rows", rows);
  updateCellSize();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = document.createElement("div");
      cell.classList.add("cell");

      if (isBlack(r, c)) {
        cell.classList.add("black");
        grid.appendChild(cell);
        continue;
      }

      if (numbers[r][c]) {
        const num = document.createElement("span");
        num.className = "cell-number";
        num.textContent = numbers[r][c];
        cell.appendChild(num);
      }

      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 1;
      input.autocomplete = "off";
      input.dataset.r = r;
      input.dataset.c = c;
      input.addEventListener("focus", () => onCellFocus(r, c));
      input.addEventListener("keydown", (e) => onCellKeydown(e, r, c));
      input.addEventListener("input", (e) => onCellInput(e, r, c));

      cell.appendChild(input);
      grid.appendChild(cell);
    }
  }
}

function inputAt(r, c) {
  return el("grid").querySelector(`input[data-r="${r}"][data-c="${c}"]`);
}

// ---------- Clue lists ----------
function buildClues() {
  const acrossList = el("acrossClues");
  const downList = el("downClues");

  Object.keys(acrossWords)
    .map(Number)
    .sort((a, b) => a - b)
    .forEach((num) => {
      const li = document.createElement("li");
      li.dataset.num = num;
      li.dataset.dir = "across";
      li.innerHTML = `<strong>${num}.</strong> ${acrossWords[num].clue}`;
      li.addEventListener("click", () => jumpToClue(num, "across"));
      acrossList.appendChild(li);
    });

  Object.keys(downWords)
    .map(Number)
    .sort((a, b) => a - b)
    .forEach((num) => {
      const li = document.createElement("li");
      li.dataset.num = num;
      li.dataset.dir = "down";
      li.innerHTML = `<strong>${num}.</strong> ${downWords[num].clue}`;
      li.addEventListener("click", () => jumpToClue(num, "down"));
      downList.appendChild(li);
    });
}

function jumpToClue(num, dir) {
  const word = dir === "across" ? acrossWords[num] : downWords[num];
  currentDir = dir;
  const [r, c] = word.cells[0];
  inputAt(r, c).focus();
}

// ---------- Selection / highlighting ----------
function onCellFocus(r, c) {
  // toggle direction if this cell was already focused & has both a word
  if (currentCell && currentCell[0] === r && currentCell[1] === c) {
    if (cellAcrossNum[r][c] && cellDownNum[r][c]) {
      currentDir = currentDir === "across" ? "down" : "across";
    }
  } else {
    // pick a sensible default direction for this cell
    if (currentDir === "across" && !cellAcrossNum[r][c] && cellDownNum[r][c]) currentDir = "down";
    if (currentDir === "down" && !cellDownNum[r][c] && cellAcrossNum[r][c]) currentDir = "across";
  }
  currentCell = [r, c];
  highlight();
}

function highlight() {
  document.querySelectorAll(".cell").forEach((c) => c.classList.remove("active", "in-word"));
  document.querySelectorAll(".clue-list li").forEach((li) => li.classList.remove("active-clue"));
  if (!currentCell) return;
  const [r, c] = currentCell;

  let num = currentDir === "across" ? cellAcrossNum[r][c] : cellDownNum[r][c];
  if (!num) {
    num = currentDir === "across" ? cellDownNum[r][c] : cellAcrossNum[r][c];
    currentDir = currentDir === "across" ? "down" : "across";
  }
  if (num) {
    const word = (currentDir === "across" ? acrossWords : downWords)[num];
    word.cells.forEach(([rr, cc]) => {
      cellDiv(rr, cc).classList.add("in-word");
    });
    const clueLi = document.querySelector(`.clue-list li[data-num="${num}"][data-dir="${currentDir}"]`);
    if (clueLi) {
      clueLi.classList.add("active-clue");
      clueLi.scrollIntoView({ block: "nearest" });
    }
  }
  cellDiv(r, c).classList.add("active");
}

function cellDiv(r, c) {
  return inputAt(r, c).parentElement;
}

// ---------- Keyboard navigation ----------
function onCellKeydown(e, r, c) {
  switch (e.key) {
    case "ArrowRight":
      e.preventDefault();
      currentDir = "across";
      moveTo(r, findNext(r, c, 0, 1));
      break;
    case "ArrowLeft":
      e.preventDefault();
      currentDir = "across";
      moveTo(r, findNext(r, c, 0, -1));
      break;
    case "ArrowDown":
      e.preventDefault();
      currentDir = "down";
      moveTo(r, findNext(r, c, 1, 0));
      break;
    case "ArrowUp":
      e.preventDefault();
      currentDir = "down";
      moveTo(r, findNext(r, c, -1, 0));
      break;
    case "Backspace":
      if (!inputAt(r, c).value) {
        e.preventDefault();
        const prev = stepCell(r, c, currentDir, -1);
        if (prev) {
          setCellValue(prev[0], prev[1], "", true);
          inputAt(prev[0], prev[1]).focus();
        }
      }
      break;
    default:
      break;
  }
}

function moveTo(_r, target) {
  if (target) inputAt(target[0], target[1]).focus();
}

function findNext(r, c, dr, dc) {
  let rr = r + dr;
  let cc = c + dc;
  while (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
    if (!isBlack(rr, cc)) return [rr, cc];
    rr += dr;
    cc += dc;
  }
  return [r, c];
}

function stepCell(r, c, dir, delta) {
  const [dr, dc] = dir === "across" ? [0, delta] : [delta, 0];
  const nr = r + dr;
  const nc = c + dc;
  if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || isBlack(nr, nc)) return null;
  return [nr, nc];
}

// ---------- Cell input ----------
function onCellInput(e, r, c) {
  let val = e.target.value.toUpperCase().replace(/[^A-Z]/g, "");
  val = val.slice(-1);
  e.target.value = val;
  setCellValue(r, c, val, true);

  if (val) {
    const next = stepCell(r, c, currentDir, 1);
    if (next) inputAt(next[0], next[1]).focus();
  }
}

function setCellValue(r, c, val, broadcast, remote) {
  userGrid[r][c] = val;
  const input = inputAt(r, c);
  input.value = val;

  const cell = cellDiv(r, c);
  cell.classList.remove("filled-me", "filled-peer", "correct", "incorrect");
  if (val) {
    cell.classList.add(remote ? "filled-peer" : "filled-me");
    cell.classList.add(val.toUpperCase() === solution[r][c] ? "correct" : "incorrect");
  }

  if (broadcast) {
    sendData({ type: "cell", r, c, value: val });
  }
  checkWin();
}

// ---------- Win check ----------
function checkWin() {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (isBlack(r, c)) continue;
      if ((userGrid[r][c] || "").toUpperCase() !== solution[r][c]) return false;
    }
  }
  showWin();
  return true;
}

function showWin() {
  winOverlay.classList.remove("hidden");
}
el("closeWin").addEventListener("click", () => winOverlay.classList.add("hidden"));

// ===== Networking (PeerJS) =====
function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

el("hostBtn").addEventListener("click", () => {
  myName = (el("nameInput").value || "Player 1").trim();
  localStorage.setItem("cozyCrosswordName", myName);
  isHost = true;

  const code = genCode();
  el("hostStatus").textContent = "Connecting…";
  peer = new Peer("cozycw-" + code, { debug: 1 });

  peer.on("open", () => {
    el("hostStatus").innerHTML = `Room code: <strong>${code}</strong> — share it with your friend.<br/>Waiting for them to join…`;
  });

  peer.on("connection", (c) => {
    conn = c;
    setupConnection(code);
  });

  peer.on("error", (err) => {
    el("hostStatus").textContent = "Connection error: " + err.type;
  });
});

el("joinBtn").addEventListener("click", () => {
  myName = (el("nameInput").value || "Player 2").trim();
  localStorage.setItem("cozyCrosswordName", myName);
  isHost = false;

  const code = (el("codeInput").value || "").trim().toUpperCase();
  if (code.length !== 4) {
    el("joinStatus").textContent = "Enter the 4-character room code.";
    return;
  }

  el("joinStatus").textContent = "Connecting…";
  peer = new Peer();

  peer.on("open", () => {
    conn = peer.connect("cozycw-" + code);
    conn.on("open", () => setupConnection(code));
    conn.on("error", (err) => {
      el("joinStatus").textContent = "Couldn't connect: " + err;
    });
  });

  peer.on("error", (err) => {
    if (err.type === "peer-unavailable") {
      el("joinStatus").textContent = "Room not found. Check the code and try again.";
    } else {
      el("joinStatus").textContent = "Connection error: " + err.type;
    }
  });
});

function setupConnection(code) {
  conn.on("data", handleData);
  conn.on("close", () => {
    el("peerChip").querySelector(".pname").textContent = "Disconnected";
    el("peerChip").classList.remove("online");
  });

  const start = () => {
    sendData({ type: "hello", name: myName });
    if (isHost) {
      sendData({ type: "state", grid: userGrid, puzzleIndex: currentPuzzleIndex });
    }
    enterGame(code);
  };

  if (conn.open) start();
  else conn.on("open", start);
}

function sendData(obj) {
  if (conn && conn.open) conn.send(obj);
}

function handleData(data) {
  switch (data.type) {
    case "hello":
      peerName = data.name;
      const peerChip = el("peerChip");
      peerChip.querySelector(".pname").textContent = peerName;
      peerChip.classList.add("online");
      break;
    case "state":
      if (typeof data.puzzleIndex === "number" && data.puzzleIndex !== currentPuzzleIndex) {
        switchPuzzle(data.puzzleIndex, false);
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (data.grid[r][c]) setCellValue(r, c, data.grid[r][c], false, true);
        }
      }
      break;
    case "cell":
      setCellValue(data.r, data.c, data.value, false, true);
      break;
    case "chat":
      addChatMessage(peerName || "Friend", data.text, false);
      break;
    case "puzzle":
      switchPuzzle(data.index, false);
      break;
  }
}

// ---------- Puzzle switching ----------
function populatePuzzleSelect() {
  const select = el("puzzleSelect");
  select.innerHTML = "";
  PUZZLES.forEach((p, i) => {
    const opt = document.createElement("option");
    opt.value = i;
    opt.textContent = p.title;
    select.appendChild(opt);
  });
  select.value = currentPuzzleIndex;
}

el("puzzleSelect").addEventListener("change", (e) => {
  switchPuzzle(Number(e.target.value), true);
});

function switchPuzzle(index, broadcast) {
  setPuzzle(index);
  el("grid").innerHTML = "";
  el("acrossClues").innerHTML = "";
  el("downClues").innerHTML = "";
  buildGrid();
  buildClues();
  el("puzzleSelect").value = index;
  winOverlay.classList.add("hidden");

  if (broadcast) sendData({ type: "puzzle", index });

  const first = inputAt(...findFirstCell());
  if (first) first.focus();
}

// ---------- Enter game screen ----------
function enterGame(code) {
  lobby.classList.add("hidden");
  gameScreen.classList.remove("hidden");

  el("meChip").querySelector(".pname").textContent = myName;
  el("meChip").classList.add("online");
  el("meChip").style.setProperty("--chip-color", MY_COLOR);
  el("peerChip").style.setProperty("--chip-color", PEER_COLOR);

  el("roomCodeDisplay").textContent = "Room: " + code;

  populatePuzzleSelect();
  buildGrid();
  buildClues();

  // focus first cell
  const first = inputAt(...findFirstCell());
  if (first) first.focus();
}

function findFirstCell() {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!isBlack(r, c)) return [r, c];
    }
  }
  return [0, 0];
}

// ===== Chat =====
el("chatForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = el("chatInput");
  const text = input.value.trim();
  if (!text) return;
  addChatMessage(myName, text, true);
  sendData({ type: "chat", text });
  input.value = "";
});

function addChatMessage(name, text, isMe) {
  const wrap = document.createElement("div");
  wrap.className = "chat-msg" + (isMe ? " me" : " peer");
  wrap.innerHTML = `<span class="chat-name">${escapeHtml(name)}</span><span class="chat-text">${escapeHtml(text)}</span>`;
  const messages = el("chatMessages");
  messages.appendChild(wrap);
  messages.scrollTop = messages.scrollHeight;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
