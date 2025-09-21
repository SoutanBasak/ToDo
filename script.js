// -----------------------------
// DOM Elements
// -----------------------------
const input = document.getElementById("todo-input");
const finishDateInput = document.getElementById("finish-date");
const addBtn = document.getElementById("add-btn");
const todoList = document.getElementById("todo-list");
const prioritySelect = document.getElementById("priority-select");
const tabs = document.querySelectorAll(".tab-btn");
const searchInput = document.getElementById("search-input");
const monthFilter = document.getElementById("month-filter");
const sortSelect = document.getElementById("sort-select");
const calendarViewBtn = document.getElementById("calendar-view-btn");
const calendarContainer = document.getElementById("calendar-container");
const currentMonthYear = document.getElementById("current-month-year");
const prevMonthBtn = document.getElementById("prev-month");
const nextMonthBtn = document.getElementById("next-month");
const listView = document.getElementById("list-view");
const calendarView = document.getElementById("calendar-view");
const taskCount = document.getElementById("task-count");
const emptyState = document.getElementById("empty-state");
const editModal = document.getElementById("edit-modal");
const editName = document.getElementById("edit-name");
const editFinish = document.getElementById("edit-finish");
const editPriority = document.getElementById("edit-priority");
const saveEdit = document.getElementById("save-edit");
const closeModal = document.querySelector(".close-modal");

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let holidays = JSON.parse(localStorage.getItem("holidays")) || [];
let isCalendarView = false;
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
let currentEditId = null;
let dragTask = null;

// Set minimum datetime for finish date input
window.addEventListener('DOMContentLoaded', () => {
  const now = new Date();
  const localDatetime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  finishDateInput.min = localDatetime;
});

// -----------------------------
// Save Functions
// -----------------------------
function saveTasks() { 
  localStorage.setItem("tasks", JSON.stringify(tasks)); 
}

function saveHolidays() { 
  localStorage.setItem("holidays", JSON.stringify(holidays)); 
}

// -----------------------------
// Add Task
// -----------------------------
addBtn.addEventListener("click", addTask);
input.addEventListener("keypress", e => { 
  if(e.key === "Enter") addTask(); 
});

function addTask() {
  const name = input.value.trim();
  const finishDate = finishDateInput.value;
  const priority = prioritySelect.value;
  
  if(!name) {
    showNotification("Please enter a task name", "error");
    return;
  }

  const task = { 
    id: Date.now(), 
    name, 
    priority, 
    added: new Date(), 
    finish: finishDate ? new Date(finishDate) : null, 
    status: "Pending"
  };
  
  tasks.push(task);
  saveTasks();
  input.value = "";
  finishDateInput.value = "";
  
  showNotification("Task added successfully", "success");
  renderTasks();
}

// -----------------------------
// Notification System
// -----------------------------
function showNotification(message, type) {
  // Remove any existing notifications
  const existingNotification = document.querySelector('.notification');
  if (existingNotification) {
    existingNotification.remove();
  }
  
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  
  // Add styles dynamically
  notification.style.position = 'fixed';
  notification.style.top = '20px';
  notification.style.right = '20px';
  notification.style.padding = '12px 20px';
  notification.style.borderRadius = 'var(--border-radius)';
  notification.style.color = 'white';
  notification.style.fontWeight = '500';
  notification.style.zIndex = '1000';
  notification.style.boxShadow = 'var(--box-shadow)';
  notification.style.opacity = '0';
  notification.style.transform = 'translateX(100px)';
  notification.style.transition = 'all 0.3s ease';
  
  if (type === 'success') {
    notification.style.background = 'var(--success)';
  } else {
    notification.style.background = 'var(--danger)';
  }
  
  document.body.appendChild(notification);
  
  // Animate in
  setTimeout(() => {
    notification.style.opacity = '1';
    notification.style.transform = 'translateX(0)';
  }, 10);
  
  // Remove after 3 seconds
  setTimeout(() => {
    notification.style.opacity = '0';
    notification.style.transform = 'translateX(100px)';
    setTimeout(() => {
      notification.remove();
    }, 300);
  }, 3000);
}

// -----------------------------
// Tabs
// -----------------------------
tabs.forEach(tab => { 
  tab.addEventListener("click", () => {
    tabs.forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    renderTasks();
  });
});

// -----------------------------
// Filters & Controls
// -----------------------------
searchInput.addEventListener("input", renderTasks);
monthFilter.addEventListener("change", renderTasks);
sortSelect.addEventListener("change", renderTasks);

calendarViewBtn.addEventListener("click", () => {
  isCalendarView = !isCalendarView;
  
  if (isCalendarView) {
    listView.classList.add("hidden");
    calendarView.classList.remove("hidden");
    calendarViewBtn.innerHTML = '<i class="fas fa-list"></i> List View';
  } else {
    listView.classList.remove("hidden");
    calendarView.classList.add("hidden");
    calendarViewBtn.innerHTML = '<i class="fas fa-calendar-alt"></i> Calendar View';
  }
  
  renderTasks();
});

prevMonthBtn.addEventListener("click", () => {
  currentMonth--; 
  if (currentMonth < 0) {
    currentMonth = 11; 
    currentYear--;
  }
  renderTasks();
});

nextMonthBtn.addEventListener("click", () => {
  currentMonth++; 
  if (currentMonth > 11) {
    currentMonth = 0; 
    currentYear++;
  }
  renderTasks();
});

// -----------------------------
// Modal Functions
// -----------------------------
closeModal.addEventListener('click', () => {
  editModal.classList.add('hidden');
});

saveEdit.addEventListener('click', () => {
  if (!currentEditId) return;
  
  const task = tasks.find(t => t.id === currentEditId);
  if (!task) return;
  
  const newName = editName.value.trim();
  if (!newName) {
    showNotification("Task name cannot be empty", "error");
    return;
  }
  
  task.name = newName;
  
  const newFinish = editFinish.value;
  if (newFinish) {
    const inputDate = new Date(newFinish);
    if (isNaN(inputDate.getTime())) {
      showNotification("Invalid date format", "error");
      return;
    }
    task.finish = inputDate;
  } else {
    task.finish = null;
  }
  
  task.priority = editPriority.value;
  
  saveTasks();
  showNotification("Task updated successfully", "success");
  renderTasks();
  editModal.classList.add('hidden');
});

// -----------------------------
// Render Tasks
// -----------------------------
function renderTasks() {
  todoList.innerHTML = "";
  calendarContainer.innerHTML = "";
  
  let filteredTasks = tasks.slice();
  const activeTab = document.querySelector(".tab-btn.active").dataset.tab;
  
  if (activeTab === "pending") filteredTasks = filteredTasks.filter(t => t.status === "Pending");
  if (activeTab === "completed") filteredTasks = filteredTasks.filter(t => t.status === "Completed");

  const searchText = searchInput.value.toLowerCase();
  if (searchText) filteredTasks = filteredTasks.filter(t => t.name.toLowerCase().includes(searchText));

  const monthVal = monthFilter.value;
  if (monthVal) {
    filteredTasks = filteredTasks.filter(t => {
      const taskDate = new Date(t.added);
      return taskDate.getFullYear() === parseInt(monthVal.split("-")[0]) && 
             (taskDate.getMonth() + 1) === parseInt(monthVal.split("-")[1]);
    });
  }

  const sortBy = sortSelect.value;
  if (sortBy === "priority") {
    const priorityOrder = { High: 1, Medium: 2, Low: 3 };
    filteredTasks.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
  } else if (sortBy === "finish") {
    filteredTasks.sort((a, b) => {
      if (!a.finish) return 1;
      if (!b.finish) return -1;
      return new Date(a.finish) - new Date(b.finish);
    });
  } else {
    filteredTasks.sort((a, b) => new Date(b.added) - new Date(a.added));
  }

  // Update task count
  taskCount.textContent = `${filteredTasks.length} task${filteredTasks.length !== 1 ? 's' : ''}`;
  
  // Show empty state if no tasks
  if (filteredTasks.length === 0) {
    emptyState.style.display = 'block';
  } else {
    emptyState.style.display = 'none';
  }

  if (isCalendarView) {
    renderCalendar(filteredTasks);
  } else {
    filteredTasks.forEach(t => createTaskElement(t));
  }
}

// -----------------------------
// Create Task Element (List)
// -----------------------------
function createTaskElement(task) {
  const li = document.createElement("li");
  if (task.status === "Completed") li.classList.add("completed");

  const header = document.createElement("div");
  header.classList.add("task-header");
  
  const taskName = document.createElement("span");
  taskName.textContent = task.name;
  taskName.classList.add("task-name");
  header.appendChild(taskName);

  const taskActions = document.createElement("div");
  taskActions.classList.add("task-actions");
  
  const editBtn = document.createElement("button");
  editBtn.innerHTML = '<i class="fas fa-edit"></i> Edit';
  editBtn.classList.add("task-btn", "btn-edit");
  editBtn.addEventListener("click", e => {
    e.stopPropagation(); 
    currentEditId = task.id;
    editName.value = task.name;
    editFinish.value = task.finish ? new Date(task.finish).toISOString().slice(0, 16) : "";
    editPriority.value = task.priority;
    editModal.classList.remove('hidden');
  });
  taskActions.appendChild(editBtn);

  const removeBtn = document.createElement("button");
  removeBtn.innerHTML = '<i class="fas fa-trash"></i> Remove';
  removeBtn.classList.add("task-btn", "btn-remove");
  removeBtn.addEventListener("click", e => {
    e.stopPropagation(); 
    if (confirm("Are you sure you want to remove this task?")) {
      tasks = tasks.filter(t => t.id !== task.id); 
      saveTasks(); 
      showNotification("Task removed", "success");
      renderTasks();
    }
  });
  taskActions.appendChild(removeBtn);

  header.appendChild(taskActions);
  li.appendChild(header);

  const info = document.createElement("div"); 
  info.classList.add("task-info");
  
  const dateSpan = document.createElement("span"); 
  dateSpan.innerHTML = `<i class="fas fa-calendar-plus"></i> Added: ${formatDate(task.added)}`;
  
  const finishSpan = document.createElement("span"); 
  finishSpan.innerHTML = `<i class="fas fa-flag"></i> Finish: ${task.finish ? formatDate(task.finish) : "N/A"}`;
  
  const prioritySpan = document.createElement("span"); 
  prioritySpan.innerHTML = `<i class="fas fa-exclamation-circle"></i> Priority: ${task.priority}`;
  prioritySpan.classList.add(`priority-${task.priority}`);
  
  const statusSpan = document.createElement("span"); 
  statusSpan.innerHTML = `<i class="fas fa-status"></i> Status: ${task.status}`;
  
  info.append(dateSpan, finishSpan, prioritySpan, statusSpan);
  li.appendChild(info);

  taskName.addEventListener("click", () => {
    task.status = task.status === "Pending" ? "Completed" : "Pending"; 
    saveTasks(); 
    renderTasks();
    
    const statusMsg = task.status === "Completed" ? "marked as complete" : "marked as pending";
    showNotification(`Task "${task.name}" ${statusMsg}`, "success");
  });

  todoList.appendChild(li);
}

// Format date for display
function formatDate(date) {
  const d = new Date(date);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// -----------------------------
// Render Calendar
// -----------------------------
function renderCalendar(tasks) {
  // Create weekday headers
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  weekdays.forEach(day => {
    const header = document.createElement("div");
    header.textContent = day;
    header.style.fontWeight = "bold";
    header.style.textAlign = "center";
    header.style.background = "#f8f9fa";
    header.style.padding = "10px 0";
    header.style.borderRadius = "6px";
    header.style.border = "1px solid var(--light-gray)";
    calendarContainer.appendChild(header);
  });

  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const lastDate = new Date(currentYear, currentMonth + 1, 0).getDate();
  const monthName = new Date(currentYear, currentMonth).toLocaleString('default', { month: 'long', year: 'numeric' });
  
  currentMonthYear.textContent = monthName;

  // Empty slots for days before the first day of the month
  for (let i = 0; i < firstDay; i++) {
    const emptyDay = document.createElement("div");
    emptyDay.classList.add("calendar-day");
    emptyDay.style.visibility = "hidden";
    calendarContainer.appendChild(emptyDay);
  }

  // Create days
  for (let date = 1; date <= lastDate; date++) {
    const dayDiv = document.createElement("div");
    dayDiv.classList.add("calendar-day");
    dayDiv.setAttribute('data-date', `${currentYear}-${currentMonth + 1}-${date}`);

    const fullDate = new Date(currentYear, currentMonth, date);
    const dateStr = fullDate.toISOString().split("T")[0];
    const dayOfWeek = fullDate.getDay();

    // Apply special day styles
    if (dayOfWeek === 0) dayDiv.classList.add("sunday");
    if (holidays.includes(dateStr)) dayDiv.classList.add("holiday");
    if (fullDate.toDateString() === new Date().toDateString()) dayDiv.classList.add("today");

    const strong = document.createElement("strong"); 
    strong.textContent = date; 
    dayDiv.appendChild(strong);

    // Add tasks for this day (based on finish date)
    const dayTasks = tasks.filter(t => {
      if (!t.finish) return false;
      const taskDate = new Date(t.finish);
      return taskDate.getDate() === date && 
             taskDate.getMonth() === currentMonth && 
             taskDate.getFullYear() === currentYear;
    });
    
    // Add visualization for tasks that span across this day
    tasks.forEach(t => {
      if (!t.finish) return;
      
      const finishDate = new Date(t.finish);
      const addedDate = new Date(t.added);
      const currentDate = new Date(currentYear, currentMonth, date);
      
      // Check if this day is between added and finish dates
      if (currentDate >= addedDate && currentDate <= finishDate) {
        const durationDiv = document.createElement("div");
        durationDiv.classList.add("task-duration");
        
        // Calculate color intensity based on proximity to deadline
        const totalDays = (finishDate - addedDate) / (1000 * 60 * 60 * 24);
        const daysFromStart = (currentDate - addedDate) / (1000 * 60 * 60 * 24);
        const intensity = Math.min(100, 100 * (daysFromStart / totalDays));
        
        if (t.priority === "High") {
            durationDiv.style.background = `rgba(255, 59, 48, ${intensity})`; // Red
          } else if (t.priority === "Medium") {
            durationDiv.style.background = `rgba(255, 204, 0, ${intensity})`; // Yellow
          } else {
            durationDiv.style.background = `rgba(52, 199, 89, ${intensity})`; // Green
          }
        
        dayDiv.appendChild(durationDiv);
        
        // Mark start and end dates
        if (currentDate.toDateString() === addedDate.toDateString()) {
          const startMarker = document.createElement("div");
          startMarker.classList.add("task-duration", "task-start-marker");
          startMarker.style.background = "rgba(255, 204, 0, 0.3)";
          startMarker.title = "Task start date";
          dayDiv.appendChild(startMarker);
        }
        
        if (currentDate.toDateString() === finishDate.toDateString()) {
          const endMarker = document.createElement("div");
          endMarker.classList.add("task-duration", "task-end-marker");
          endMarker.style.background = "rgba(255, 59, 48, 0.3)";
          endMarker.title = "Task deadline";
          dayDiv.appendChild(endMarker);
        }
      }
    });
    
    dayTasks.forEach(t => {
      const taskDiv = document.createElement("div");
      taskDiv.classList.add("calendar-task");
      taskDiv.setAttribute('draggable', 'true');
      taskDiv.setAttribute('data-task-id', t.id);
      if (t.status === "Completed") taskDiv.classList.add("completed");
      taskDiv.textContent = t.name.length > 15 ? t.name.substring(0, 15) + "..." : t.name;

      const tooltip = document.createElement("span");
      tooltip.classList.add("tooltip");
      tooltip.textContent = `Priority: ${t.priority} | Status: ${t.status} | Added: ${formatDate(t.added)}`;
      taskDiv.appendChild(tooltip);
      
      // Drag and drop event handlers
      taskDiv.addEventListener('dragstart', handleDragStart);
      taskDiv.addEventListener('dragend', handleDragEnd);
      
      taskDiv.addEventListener("click", () => {
        const task = tasks.find(task => task.id === t.id);
        if (task) {
          task.status = task.status === "Pending" ? "Completed" : "Pending";
          saveTasks();
          renderTasks();
          
          const statusMsg = task.status === "Completed" ? "marked as complete" : "marked as pending";
          showNotification(`Task "${task.name}" ${statusMsg}`, "success");
        }
      });
      
      dayDiv.appendChild(taskDiv);
    });

    // Make day a drop target
    dayDiv.addEventListener('dragover', handleDragOver);
    dayDiv.addEventListener('dragenter', handleDragEnter);
    dayDiv.addEventListener('dragleave', handleDragLeave);
    dayDiv.addEventListener('drop', handleDrop);
    
    // Double-click to mark/unmark as holiday
    dayDiv.addEventListener("dblclick", () => {
      if (holidays.includes(dateStr)) {
        holidays = holidays.filter(h => h !== dateStr);
        showNotification("Day removed from holidays", "success");
      } else {
        holidays.push(dateStr);
        showNotification("Day marked as holiday", "success");
      }
      saveHolidays();
      renderTasks();
    });

    calendarContainer.appendChild(dayDiv);
  }
}

// -----------------------------
// Drag and Drop Functions
// -----------------------------
function handleDragStart(e) {
  dragTask = this;
  this.classList.add('dragging');
  e.dataTransfer.setData('text/plain', this.getAttribute('data-task-id'));
}

function handleDragEnd() {
  this.classList.remove('dragging');
  dragTask = null;
  
  // Remove drop target styles from all days
  document.querySelectorAll('.calendar-day').forEach(day => {
    day.classList.remove('drop-target');
  });
}

function handleDragOver(e) {
  e.preventDefault();
}

function handleDragEnter(e) {
  e.preventDefault();
  this.classList.add('drop-target');
}

function handleDragLeave() {
  this.classList.remove('drop-target');
}

function handleDrop(e) {
  e.preventDefault();
  this.classList.remove('drop-target');
  
  const taskId = parseInt(e.dataTransfer.getData('text/plain'));
  const task = tasks.find(t => t.id === taskId);
  
  if (task) {
    const dateString = this.getAttribute('data-date');
    const [year, month, day] = dateString.split('-').map(Number);
    
    // Get the current finish time and apply it to the new date
    const oldFinish = new Date(task.finish);
    const newFinish = new Date(year, month - 1, day, oldFinish.getHours(), oldFinish.getMinutes());
    
    // Update the task's finish date
    task.finish = newFinish;
    saveTasks();
    showNotification(`Task deadline extended to ${formatDate(newFinish)}`, "success");
    renderTasks();
  }
}

// Initialize the app
renderTasks();