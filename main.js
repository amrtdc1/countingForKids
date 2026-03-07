const grid = document.getElementById("grid");
const groupsDiv = document.getElementById("groups");
const resetBtn = document.getElementById("resetBtn");
const themeSelect = document.getElementById("themeSelect");
const gameModeBtn = document.getElementById("gameModeBtn");
const repeatNumberBtn = document.getElementById("repeatNumberBtn");
const rangePreset = document.getElementById("rangePreset");
const rangeStartInput = document.getElementById("rangeStartInput");
const rangeEndInput = document.getElementById("rangeEndInput");
const applyRangeBtn = document.getElementById("applyRangeBtn");
const rangeStatus = document.getElementById("rangeStatus");
const gameRangeStatusDisplay = document.getElementById("gameRangeStatusDisplay");

const MIN_NUMBER = 1;
const MAX_NUMBER = 1000;
const GROUP_SIZE = 10;

// Hide Repeat Number button initially
repeatNumberBtn.style.display = "none";

let savedProgress = JSON.parse(localStorage.getItem("checkedNumbers")) || [];
let checkedNumbersSet = new Set(savedProgress);
let currentFocusIndex = 0; 
let gameMode = false;
let currentTargetNumber = null;
let currentViewStart = MIN_NUMBER;
let currentViewEnd = MAX_NUMBER;
let previousView = {
  start: MIN_NUMBER,
  end: MAX_NUMBER,
  activeButton: null,
};
let gameRangeStart = MIN_NUMBER;
let gameRangeEnd = MAX_NUMBER;

function updateGameModeLayout() {
  document.body.classList.toggle("in-game-mode", gameMode);
}

// Sounds
const correctSound = new Audio("sounds/correct.mp3");
const wrongSound = new Audio("sounds/wrong.mp3");

// ---------------------- THEME HANDLING ---------------------- //
const savedTheme = localStorage.getItem("theme") || "auto";
applyTheme(savedTheme);
themeSelect.value = savedTheme;

themeSelect.addEventListener("change", () => {
  const choice = themeSelect.value;
  localStorage.setItem("theme", choice);
  applyTheme(choice);
});

function applyTheme(choice) {
  document.body.classList.remove("dark");
  if (choice === "dark") {
    document.body.classList.add("dark");
  } else if (choice === "auto") {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (prefersDark) {
      document.body.classList.add("dark");
    }
  }
}

window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
  if (localStorage.getItem("theme") === "auto") {
    applyTheme("auto");
  }
});

// ---------------------- GROUP BUTTONS ---------------------- //
const showAllBtn = document.createElement("button");
showAllBtn.textContent = "Show All";
showAllBtn.classList.add("group-btn", "active");
previousView.activeButton = showAllBtn;
showAllBtn.addEventListener("click", () => {
  if (gameMode) return;
  setActiveGroupButton(showAllBtn);
  currentViewStart = MIN_NUMBER;
  currentViewEnd = MAX_NUMBER;
  renderGrid(currentViewStart, currentViewEnd);
});
groupsDiv.appendChild(showAllBtn);

for (let g = 0; g < Math.ceil((MAX_NUMBER - MIN_NUMBER + 1) / GROUP_SIZE); g++) {
  const start = MIN_NUMBER + g * GROUP_SIZE;
  const end = Math.min(start + GROUP_SIZE - 1, MAX_NUMBER);
  const btn = document.createElement("button");
  btn.textContent = `${start}–${end}`;
  btn.classList.add("group-btn");
  btn.addEventListener("click", () => {
    if (gameMode) return;
    setActiveGroupButton(btn);
    currentViewStart = start;
    currentViewEnd = end;
    renderGrid(currentViewStart, currentViewEnd);
  });
  groupsDiv.appendChild(btn);
}

function setActiveGroupButton(activeBtn) {
  document.querySelectorAll(".group-btn").forEach(b => b.classList.remove("active"));
  if (activeBtn) activeBtn.classList.add("active");
}

// ---------------------- GRID RENDER ---------------------- //
function renderGrid(start, end) {
  currentViewStart = start;
  currentViewEnd = end;
  grid.innerHTML = "";
  for (let i = start; i <= end; i++) {
    const btn = document.createElement("button"); 
    btn.classList.add("number");
    btn.textContent = i;
    btn.setAttribute("tabindex", "-1");

    if (checkedNumbersSet.has(i)) {
      btn.classList.add("checked");
    }

    btn.addEventListener("click", () => toggleNumber(btn));

    grid.appendChild(btn);
  }

  currentFocusIndex = 0;
  focusButtonAtIndex(currentFocusIndex);
}

// ---------------------- TOGGLE NUMBER ---------------------- //
function toggleNumber(btn) {
  const num = parseInt(btn.textContent);

  if (gameMode) {
    if (num !== currentTargetNumber) {
      btn.classList.add("wrong");
      wrongSound.play();
      if ("vibrate" in navigator) navigator.vibrate([50, 30, 50]);
      setTimeout(() => btn.classList.remove("wrong"), 500);
      return;
    }
    currentTargetNumber = null;
    correctSound.play();
    if ("vibrate" in navigator) navigator.vibrate(50);
  } else {
    correctSound.play();
    if ("vibrate" in navigator) navigator.vibrate(50);
    const msg = new SpeechSynthesisUtterance(num.toString());
    msg.lang = "en-US";
    window.speechSynthesis.speak(msg);
  }

  btn.classList.toggle("checked");
  if (btn.classList.contains("checked")) {
    checkedNumbersSet.add(num);
  } else {
    checkedNumbersSet.delete(num);
  }
  savedProgress = Array.from(checkedNumbersSet).sort((a, b) => a - b);
  localStorage.setItem("checkedNumbers", JSON.stringify(savedProgress));

  if (gameMode) {
    setTimeout(() => {
      startGameMode();
      updateRepeatButton();
    }, 600);
  }
}

// ---------------------- KEYBOARD NAV ---------------------- //
document.addEventListener("keydown", e => {
  const buttons = Array.from(document.querySelectorAll(".number"));
  if (buttons.length === 0) return;

  const cols = Math.floor(grid.offsetWidth / buttons[0].offsetWidth);

  switch (e.key) {
    case "ArrowRight":
      e.preventDefault();
      currentFocusIndex = (currentFocusIndex + 1) % buttons.length;
      break;
    case "ArrowLeft":
      e.preventDefault();
      currentFocusIndex = (currentFocusIndex - 1 + buttons.length) % buttons.length;
      break;
    case "ArrowDown":
      e.preventDefault();
      currentFocusIndex = (currentFocusIndex + cols) % buttons.length;
      break;
    case "ArrowUp":
      e.preventDefault();
      currentFocusIndex = (currentFocusIndex - cols + buttons.length) % buttons.length;
      break;
    case " ":
    case "Enter":
      e.preventDefault();
      toggleNumber(buttons[currentFocusIndex]);
      break;
    default:
      return;
  }

  focusButtonAtIndex(currentFocusIndex);
});

function focusButtonAtIndex(index) {
  const buttons = document.querySelectorAll(".number");
  if (buttons[index]) {
    buttons.forEach(b => b.blur());
    buttons[index].focus();
  }
}

// ---------------------- RESET BUTTON ---------------------- //
resetBtn.addEventListener("click", () => {
  savedProgress = [];
  checkedNumbersSet.clear();
  localStorage.removeItem("checkedNumbers");
  document.querySelectorAll(".number").forEach(btn => btn.classList.remove("checked"));

  if (gameMode) {
    startGameMode();
    updateRepeatButton();
  }
});

// ---------------------- INITIAL RENDER ---------------------- //
renderGrid(MIN_NUMBER, MAX_NUMBER);

// ---------------------- GAME MODE ---------------------- //
gameModeBtn.addEventListener("click", () => {
  gameMode = !gameMode;
  updateGameModeLayout();

  if (gameMode) {
    previousView = {
      start: currentViewStart,
      end: currentViewEnd,
      activeButton: document.querySelector(".group-btn.active"),
    };
    gameModeBtn.textContent = "Exit Game Mode";
    setActiveGroupButton(null);
    renderGrid(gameRangeStart, gameRangeEnd);
    grid.scrollIntoView({ behavior: "smooth", block: "start" });
    startGameMode();
  } else {
    gameModeBtn.textContent = "Start Game Mode";
    currentTargetNumber = null;
    setActiveGroupButton(previousView.activeButton || showAllBtn);
    renderGrid(previousView.start, previousView.end);
  }

  updateRepeatButton();
});

function startGameMode() {
  const numbersInRange = [];
  for (let i = gameRangeStart; i <= gameRangeEnd; i++) {
    numbersInRange.push(i);
  }

  const uncheckedNumbers = numbersInRange.filter(num => !checkedNumbersSet.has(num));

  if (currentViewStart !== gameRangeStart || currentViewEnd !== gameRangeEnd) {
    renderGrid(gameRangeStart, gameRangeEnd);
  }

  if (uncheckedNumbers.length === 0) {
    alert("🎉 All numbers completed! Great job!");
    gameMode = false;
    updateGameModeLayout();
    gameModeBtn.textContent = "Start Game Mode";
    currentTargetNumber = null;
    setActiveGroupButton(previousView.activeButton || showAllBtn);
    renderGrid(previousView.start, previousView.end);
    updateRepeatButton();
    return;
  }

  currentTargetNumber = uncheckedNumbers[Math.floor(Math.random() * uncheckedNumbers.length)];

  const utter = new SpeechSynthesisUtterance(currentTargetNumber.toString());
  utter.lang = "en-US";  
  window.speechSynthesis.speak(utter);
}

// ---------------------- GAME RANGE ---------------------- //
function updateRangeStatus() {
  rangeStatus.textContent = `Current: ${gameRangeStart}-${gameRangeEnd}`;
  gameRangeStatusDisplay.textContent = `Range: ${gameRangeStart}-${gameRangeEnd}`;
}

function updateRangeInputsVisibility() {
  const isCustom = rangePreset.value === "custom";
  rangeStartInput.style.display = isCustom ? "inline-block" : "none";
  rangeEndInput.style.display = isCustom ? "inline-block" : "none";
}

function applySelectedRange() {
  let start;
  let end;

  if (rangePreset.value === "custom") {
    start = parseInt(rangeStartInput.value, 10);
    end = parseInt(rangeEndInput.value, 10);
  } else {
    const parts = rangePreset.value.split("-").map(v => parseInt(v, 10));
    start = parts[0];
    end = parts[1];
    rangeStartInput.value = String(start);
    rangeEndInput.value = String(end);
  }

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    alert("Please enter a valid number range.");
    return;
  }

  start = Math.max(MIN_NUMBER, Math.min(start, MAX_NUMBER));
  end = Math.max(MIN_NUMBER, Math.min(end, MAX_NUMBER));

  if (start > end) {
    alert("Range start must be less than or equal to range end.");
    return;
  }

  gameRangeStart = start;
  gameRangeEnd = end;
  updateRangeStatus();

  if (gameMode) {
    currentTargetNumber = null;
    renderGrid(gameRangeStart, gameRangeEnd);
    startGameMode();
    updateRepeatButton();
  }
}

rangePreset.addEventListener("change", () => {
  updateRangeInputsVisibility();
  if (rangePreset.value !== "custom") {
    applySelectedRange();
  }
});

applyRangeBtn.addEventListener("click", () => {
  applySelectedRange();
});

updateRangeInputsVisibility();
updateRangeStatus();

// ---------------------- REPEAT NUMBER BUTTON ---------------------- //
function updateRepeatButton() {
  repeatNumberBtn.style.display = (gameMode && currentTargetNumber !== null) ? "inline-block" : "none";
}

repeatNumberBtn.addEventListener("click", () => {
  if (gameMode && currentTargetNumber !== null) {
    const utter = new SpeechSynthesisUtterance(currentTargetNumber.toString());
    utter.lang = "en-US";
    window.speechSynthesis.speak(utter);
  }
});
