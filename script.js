let tasks = [];

try {
  const savedTasks = JSON.parse(localStorage.getItem("focusflowTasks"));
  tasks = Array.isArray(savedTasks) ? savedTasks : [];
} catch {
  tasks = [];
}

// Give older tasks safe defaults.
tasks = tasks.map(task => ({
  ...task,
  completed: Boolean(task.completed),
  priority: task.priority || "Medium",
  createdAt: task.createdAt || new Date().toISOString(),
  completedAt: task.completedAt || null
}));

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const priorityInput = document.getElementById("priorityInput");
const deadlineInput = document.getElementById("deadlineInput");
const taskList = document.getElementById("taskList");
const searchInput = document.getElementById("searchInput");
const filterInput = document.getElementById("filterInput");

function saveTasks() {
  localStorage.setItem("focusflowTasks", JSON.stringify(tasks));
  updateDashboard();
  updateAnalytics();
}

function updateDashboard() {
  const completed = tasks.filter(task => task.completed).length;
  const pending = tasks.length - completed;
  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  document.getElementById("totalTasks").textContent = tasks.length;
  document.getElementById("completedTasks").textContent = completed;
  document.getElementById("pendingTasks").textContent = pending;
  document.getElementById("progressPercent").textContent = progress + "%";
}

function renderTasks() {
  taskList.innerHTML = "";

  const search = searchInput.value.toLowerCase();
  const filter = filterInput.value;

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.name.toLowerCase().includes(search);

    const matchesFilter =
      filter === "All" ||
      (filter === "Completed" && task.completed) ||
      (filter === "Pending" && !task.completed);

    return matchesSearch && matchesFilter;
  });

  document.getElementById("emptyMessage").style.display =
    filteredTasks.length ? "none" : "block";

  filteredTasks.forEach(task => {
    const item = document.createElement("div");
    item.className = "task-item" + (task.completed ? " completed" : "");

    const info = document.createElement("div");
    info.className = "task-info";

    const heading = document.createElement("h3");
    heading.textContent = task.name;

    const details = document.createElement("p");
    details.textContent = task.deadline
      ? "Deadline: " + task.deadline
      : "No deadline set";

    const priority = document.createElement("span");
    priority.className = "priority " + task.priority;
    priority.textContent = task.priority + " Priority";

    info.append(heading, details, priority);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const completeButton = document.createElement("button");
    completeButton.className = "primary-btn";
    completeButton.textContent = task.completed ? "Undo" : "Complete";
    completeButton.addEventListener("click", () => toggleTask(task.id));

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    actions.append(completeButton, deleteButton);
    item.append(info, actions);
    taskList.appendChild(item);
  });
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const name = taskInput.value.trim();
  if (!name) return;

  tasks.unshift({
    id: Date.now().toString() + Math.random().toString(16).slice(2),
    name,
    priority: priorityInput.value,
    deadline: deadlineInput.value,
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null
  });

  taskInput.value = "";
  deadlineInput.value = "";

  saveTasks();
  renderTasks();
});

function toggleTask(id) {
  const task = tasks.find(task => task.id === id);
  if (!task) return;

  task.completed = !task.completed;
  task.completedAt = task.completed
    ? new Date().toISOString()
    : null;

  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  renderTasks();
}

searchInput.addEventListener("input", renderTasks);
filterInput.addEventListener("change", renderTasks);

// DATE

document.getElementById("todayDate").textContent =
  new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

// DARK MODE

const themeToggle = document.getElementById("themeToggle");

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  const dark = document.body.classList.contains("dark");
  themeToggle.textContent = dark ? "☀️ Light Mode" : "🌙 Dark Mode";
  localStorage.setItem("focusflowTheme", dark ? "dark" : "light");
});

if (localStorage.getItem("focusflowTheme") === "dark") {
  document.body.classList.add("dark");
  themeToggle.textContent = "☀️ Light Mode";
}

// POMODORO TIMER

let timerSeconds = 25 * 60;
let timerInterval = null;

const timerDisplay = document.getElementById("timerDisplay");
const timerStatus = document.getElementById("timerStatus");

function updateTimerDisplay() {
  const minutes = Math.floor(timerSeconds / 60);
  const seconds = timerSeconds % 60;

  timerDisplay.textContent =
    String(minutes).padStart(2, "0") + ":" +
    String(seconds).padStart(2, "0");
}

document.getElementById("startTimer").addEventListener("click", () => {
  if (timerInterval !== null) return;

  timerStatus.textContent = "Stay focused. You've got this!";

  timerInterval = setInterval(() => {
    timerSeconds--;
    updateTimerDisplay();

    if (timerSeconds <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      timerStatus.textContent = "Focus session complete! Take a short break. 🎉";
      alert("Great work! Your 25-minute focus session is complete.");
    }
  }, 1000);
});

document.getElementById("pauseTimer").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
  timerStatus.textContent = "Timer paused.";
});

document.getElementById("resetTimer").addEventListener("click", () => {
  clearInterval(timerInterval);
  timerInterval = null;
  timerSeconds = 25 * 60;
  updateTimerDisplay();
  timerStatus.textContent = "Ready for a productive session?";
});

// WEEKLY ANALYTICS

let weeklyChart = null;

function updateAnalytics() {
  const completedTasks = tasks.filter(task => task.completed);

  const completionRate = tasks.length
    ? Math.round((completedTasks.length / tasks.length) * 100)
    : 0;

  document.getElementById("analyticsCompleted").textContent =
    completedTasks.length;

  document.getElementById("analyticsRate").textContent =
    completionRate + "%";

  const today = new Date();
  const days = [];
  const counts = [];
  const fullDayNames = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setHours(0, 0, 0, 0);
    date.setDate(today.getDate() - i);

    const nextDate = new Date(date);
    nextDate.setDate(date.getDate() + 1);

    const count = completedTasks.filter(task => {
      if (!task.completedAt) return false;
      const completedDate = new Date(task.completedAt);
      return completedDate >= date && completedDate < nextDate;
    }).length;

    days.push(date.toLocaleDateString("en-IN", { weekday: "short" }));
    fullDayNames.push(
      date.toLocaleDateString("en-IN", { weekday: "long" })
    );
    counts.push(count);
  }

  const maxCount = Math.max(...counts);

  let productiveDay = "--";

  if (maxCount > 0) {
    const bestIndex = counts.lastIndexOf(maxCount);
    productiveDay = fullDayNames[bestIndex];
  }

  document.getElementById("productiveDay").textContent = productiveDay;

  const canvas = document.getElementById("weeklyChart");

  if (weeklyChart) {
    weeklyChart.destroy();
  }

  weeklyChart = new Chart(canvas, {
    type: "bar",

    data: {
      labels: days,
      datasets: [{
        label: "Tasks Completed",
        data: counts,
        backgroundColor: "#6478eb",
        borderRadius: 7,
        maxBarThickness: 45
      }]
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          display: true
        }
      },

      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0,
            stepSize: 1
          }
        }
      }
    }
  });
}

// INITIALIZE

renderTasks();
updateDashboard();
updateTimerDisplay();
updateAnalytics();