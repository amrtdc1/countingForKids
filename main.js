const grid = document.getElementById("grid");
const groupsDiv = document.getElementById("groups");
const resetBtn = document.getElementById("resetBtn");
const themeSelect = document.getElementById("themeSelect");
const gameModeBtn = document.getElementById("gameModeBtn");
const repeatNumberBtn = document.getElementById("repeatNumberBtn");

const MIN_NUMBER = 1;
const MAX_NUMBER = 1000;
const GROUP_SIZE = 10;

// Hide Repeat Number button initially
repeatNumberBtn.style.display = "none";

let savedProgress = JSON.parse(localStorage.getItem("checkedNumbers")) || [];
let currentFocusIndex = 0; 
let gameMode = false;
let currentTargetNumber = null;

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
showAllBtn.addEventListener("click", () => {
  document.querySelectorAll(".group-btn").forEach(b => b.classList.remove("active"));
  showAllBtn.classList.add("active");
  renderGrid(MIN_NUMBER, MAX_NUMBER);
});
groupsDiv.appendChild(showAllBtn);

for (let g = 0; g < Math.ceil((MAX_NUMBER - MIN_NUMBER + 1) / GROUP_SIZE); g++) {
  const start = MIN_NUMBER + g * GROUP_SIZE;
  const end = Math.min(start + GROUP_SIZE - 1, MAX_NUMBER);
  const btn = document.createElement("button");
  btn.textContent = `${start}–${end}`;
  btn.classList.add("group-btn");
  btn.addEventListener("click", () => {
    document.querySelectorAll(".group-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderGrid(start, end);
  });
  groupsDiv.appendChild(btn);
}

// ---------------------- GRID RENDER ---------------------- //
function renderGrid(start, end) {
  grid.innerHTML = "";
  for (let i = start; i <= end; i++) {
    const btn = document.createElement("button"); 
    btn.classList.add("number");
    btn.textContent = i;
    btn.setAttribute("tabindex", "-1");

    if (savedProgress.includes(i)) {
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
  savedProgress = Array.from(document.querySelectorAll(".number.checked")).map(b => parseInt(b.textContent));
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
  localStorage.removeItem("checkedNumbers");
  document.querySelectorAll(".number").forEach(btn => btn.classList.remove("checked"));
});

// ---------------------- INITIAL RENDER ---------------------- //
renderGrid(MIN_NUMBER, MAX_NUMBER);

// ---------------------- GAME MODE ---------------------- //
gameModeBtn.addEventListener("click", () => {
  gameMode = !gameMode;

  if (gameMode) {
    gameModeBtn.textContent = "Exit Game Mode";
    startGameMode();
  } else {
    gameModeBtn.textContent = "Start Game Mode";
    currentTargetNumber = null;
  }

  updateRepeatButton();
});

function startGameMode() {
  const uncheckedNumbers = Array.from(document.querySelectorAll(".number"))
    .filter(btn => !btn.classList.contains("checked"))
    .map(btn => parseInt(btn.textContent));

  if (uncheckedNumbers.length === 0) {
    alert("🎉 All numbers completed! Great job!");
    gameMode = false;
    gameModeBtn.textContent = "Start Game Mode";
    currentTargetNumber = null;
    updateRepeatButton();
    return;
  }

  currentTargetNumber = uncheckedNumbers[Math.floor(Math.random() * uncheckedNumbers.length)];

  const utter = new SpeechSynthesisUtterance(currentTargetNumber.toString());
  utter.lang = "en-US";  
  window.speechSynthesis.speak(utter);
}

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
