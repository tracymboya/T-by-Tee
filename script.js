const STORAGE_KEY = "tByTeeDataV1";

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            return JSON.parse(saved);
        }
    } catch (error) {
        console.error("Could not load saved data:", error);
    }

    return {
        habits: [
            {
                id: 1,
                name: "Drink enough water",
                category: "Health",
                completions: []
            },
            {
                id: 2,
                name: "Read for 20 minutes",
                category: "Learning",
                completions: []
            },
            {
                id: 3,
                name: "Exercise or stretch",
                category: "Fitness",
                completions: []
            },
            {
                id: 4,
                name: "Plan my day",
                category: "Personal",
                completions: []
            }
        ],

        goals: []
    };
}

let appData = loadData();


function saveData() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(appData)
        );
    } catch (error) {
        console.error("Could not save data:", error);
    }
}


/* 2. DATE FUNCTIONS */

function getLocalDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function addDays(dateString, amount) {
    const date = new Date(`${dateString}T12:00:00`);

    date.setDate(date.getDate() + amount);

    return getLocalDate(date);
}


function formatDate(dateString) {
    const date = new Date(`${dateString}T12:00:00`);

    return date.toLocaleDateString("en", {
        day: "numeric",
        month: "short"
    });
}


/* HABIT TRACKER */

const habitList = document.getElementById("habitList");
const habitForm = document.getElementById("habitForm");
const habitName = document.getElementById("habitName");
const habitCategory = document.getElementById("habitCategory");

const today = getLocalDate();


function isHabitComplete(habit, date) {
    return habit.completions.includes(date);
}


function toggleHabit(habitId, date) {
    const habit = appData.habits.find(
        item => item.id === habitId
    );

    if (!habit) return;

    if (isHabitComplete(habit, date)) {
        habit.completions = habit.completions.filter(
            item => item !== date
        );
    } else {
        habit.completions.push(date);
    }

    saveData();
    renderHabits();
}


function deleteHabit(habitId) {
    const confirmed = confirm(
        "Are you sure you want to remove this habit?"
    );

    if (!confirmed) return;

    appData.habits = appData.habits.filter(
        habit => habit.id !== habitId
    );

    saveData();
    renderHabits();
}


function renderHabits() {
    if (!habitList) return;

    habitList.innerHTML = "";

    if (appData.habits.length === 0) {
        habitList.innerHTML = `
            <p class="muted-label">
                No habits yet. Add your first habit to get started.
            </p>
        `;
    }

    appData.habits.forEach(habit => {
        const completed = isHabitComplete(habit, today);

        const item = document.createElement("div");

        item.className = `habit-item ${completed ? "completed" : ""}`;

        const details = document.createElement("div");
        details.className = "habit-details";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "habit-check";
        checkbox.checked = completed;

        checkbox.addEventListener("change", () => {
            toggleHabit(habit.id, today);
        });

        const textContainer = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = habit.name;

        const category = document.createElement("p");
        category.textContent = habit.category;

        textContainer.append(title, category);
        details.append(checkbox, textContainer);

        const deleteButton = document.createElement("button");
        deleteButton.className = "habit-delete";
        deleteButton.innerHTML = '<i class="bx bx-trash"></i>';
        deleteButton.setAttribute("aria-label", "Delete habit");

        deleteButton.addEventListener("click", () => {
            deleteHabit(habit.id);
        });

        item.append(details, deleteButton);

        habitList.appendChild(item);
    });

    updateHabitStatistics();
    renderWeeklyCalendar();
}



const openHabitForm = document.getElementById("openHabitForm");
const cancelHabit = document.getElementById("cancelHabit");

if (openHabitForm && habitForm) {
    openHabitForm.addEventListener("click", () => {
        habitForm.classList.remove("hidden");
        habitName?.focus();
    });
}

if (cancelHabit && habitForm) {
    cancelHabit.addEventListener("click", () => {
        habitForm.classList.add("hidden");
    });
}

if (habitForm) {
    habitForm.addEventListener("submit", event => {
        event.preventDefault();

        const name = habitName.value.trim();
        const category = habitCategory.value;

        if (!name) return;

        const newHabit = {
            id: Date.now(),
            name: name,
            category: category,
            completions: []
        };

        appData.habits.push(newHabit);

        saveData();
        renderHabits();

        habitForm.reset();
        habitForm.classList.add("hidden");
    });
}


/* STREAK CALCULATIONS */

function isSuccessfulDay(date) {
    if (appData.habits.length === 0) return false;

    return appData.habits.every(habit =>
        isHabitComplete(habit, date)
    );
}


function calculateCurrentStreak() {
    if (appData.habits.length === 0) return 0;

    let date = today;

    if (!isSuccessfulDay(date)) {
        date = addDays(date, -1);
    }

    let streak = 0;

    while (isSuccessfulDay(date)) {
        streak++;
        date = addDays(date, -1);
    }

    return streak;
}


function calculateLongestStreak() {
    if (appData.habits.length === 0) return 0;

    const dates = [];

    appData.habits.forEach(habit => {
        habit.completions.forEach(date => {
            if (!dates.includes(date)) {
                dates.push(date);
            }
        });
    });

    if (dates.length === 0) return 0;

    dates.sort();

    let longest = 0;
    let current = 0;
    let previousDate = null;

    dates.forEach(date => {
        if (isSuccessfulDay(date)) {
            if (
                previousDate &&
                addDays(previousDate, 1) === date
            ) {
                current++;
            } else {
                current = 1;
            }

            longest = Math.max(longest, current);
            previousDate = date;
        } else {
            current = 0;
            previousDate = null;
        }
    });

    return longest;
}



function updateHabitStatistics() {
    const total = appData.habits.length;

    const completed = appData.habits.filter(habit =>
        isHabitComplete(habit, today)
    ).length;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    const currentStreak = calculateCurrentStreak();
    const longestStreak = calculateLongestStreak();

    const currentElement = document.getElementById("currentStreak");
    const longestElement = document.getElementById("longestStreak");
    const completedElement = document.getElementById("completedCount");
    const percentageElement = document.getElementById("progressPercentage");
    const progressBar = document.getElementById("progressBar");
    const progressMessage = document.getElementById("progressMessage");

    if (currentElement) {
        currentElement.textContent = currentStreak;
    }

    if (longestElement) {
        longestElement.textContent = longestStreak;
    }

    if (completedElement) {
        completedElement.textContent = `${completed}/${total}`;
    }

    if (percentageElement) {
        percentageElement.textContent = `${percentage}%`;
    }

    if (progressBar) {
        progressBar.style.width = `${percentage}%`;
    }

    if (progressMessage) {
        if (total === 0) {
            progressMessage.textContent = "Add a habit to begin your progress.";
        } else if (percentage === 100) {
            progressMessage.textContent = "Everything completed. Well done!";
        } else {
            progressMessage.textContent =
                `${completed} of ${total} habits completed today. Keep going.`;
        }
    }

    const dateElement = document.getElementById("currentDate");

    if (dateElement) {
        dateElement.textContent = new Date().toLocaleDateString(
            "en",
            {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }
        );
    }
}



function renderWeeklyCalendar() {
    const calendar = document.getElementById("weeklyCalendar");

    if (!calendar) return;

    calendar.innerHTML = "";

    const currentDate = new Date();
    const dayNumber = currentDate.getDay();


    const mondayOffset = dayNumber === 0 ? -6 : 1 - dayNumber;

    const monday = addDays(today, mondayOffset);

    const dayNames = [
        "Mon",
        "Tue",
        "Wed",
        "Thu",
        "Fri",
        "Sat",
        "Sun"
    ];

    for (let i = 0; i < 7; i++) {
        const date = addDays(monday, i);
        const dateObject = new Date(`${date}T12:00:00`);

        const completed = isSuccessfulDay(date);
        const isToday = date === today;

        const day = document.createElement("div");

        day.className = `week-day ${completed ? "completed-day" : ""}`;

        day.innerHTML = `
            <span>${dayNames[i]}</span>
            <strong>${dateObject.getDate()}</strong>
            <i class="bx ${
                completed
                    ? "bx-check-circle"
                    : "bx-circle"
            }"></i>
        `;

        if (isToday) {
            day.style.borderColor = "#aaa";
        }

        calendar.appendChild(day);
    }
}


const goalForm = document.getElementById("goalForm");
const goalInput = document.getElementById("goalInput");
const goalList = document.getElementById("goalList");


function renderGoals() {
    if (!goalList) return;

    goalList.innerHTML = "";

    if (appData.goals.length === 0) {
        goalList.innerHTML = `
            <p class="muted-label">
                No goals added yet. What would you like to accomplish today?
            </p>
        `;
        return;
    }

    appData.goals.forEach(goal => {
        const item = document.createElement("div");

        item.className = `goal-item ${goal.completed ? "done" : ""}`;

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = goal.completed;

        checkbox.addEventListener("change", () => {
            goal.completed = checkbox.checked;

            saveData();
            renderGoals();
        });

        const text = document.createElement("span");
        text.textContent = goal.name;

        const deleteButton = document.createElement("button");
        deleteButton.className = "goal-delete";
        deleteButton.innerHTML = '<i class="bx bx-trash"></i>';
        deleteButton.setAttribute("aria-label", "Delete goal");

        deleteButton.addEventListener("click", () => {
            appData.goals = appData.goals.filter(
                item => item.id !== goal.id
            );

            saveData();
            renderGoals();
        });

        item.append(checkbox, text, deleteButton);

        goalList.appendChild(item);
    });
}


if (goalForm) {
    goalForm.addEventListener("submit", event => {
        event.preventDefault();

        const name = goalInput.value.trim();

        if (!name) return;

        appData.goals.push({
            id: Date.now(),
            name: name,
            completed: false
        });

        saveData();
        renderGoals();

        goalForm.reset();
    });
}


const photoModal = document.getElementById("photoModal");
const modalImage = document.getElementById("modalImage");
const modalTitle = document.getElementById("modalTitle");
const closePhoto = document.getElementById("closePhoto");


function openPhoto(imageSource, title) {
    if (!photoModal || !modalImage) return;

    modalImage.src = imageSource;
    modalImage.alt = title || "Gallery photograph";

    if (modalTitle) {
        modalTitle.textContent = title || "";
    }

    photoModal.classList.add("show");
    document.body.style.overflow = "hidden";
}


function closePhotoViewer() {
    if (!photoModal) return;

    photoModal.classList.remove("show");
    document.body.style.overflow = "";
}


document.querySelectorAll(
    ".photo-card, .family-photo-card"
).forEach(card => {

    card.addEventListener("click", () => {
        const image = card.dataset.image;
        const title = card.dataset.title || "";

        if (image) {
            openPhoto(image, title);
        }
    });

});


if (closePhoto) {
    closePhoto.addEventListener("click", closePhotoViewer);
}

if (photoModal) {
    photoModal.addEventListener("click", event => {
        if (event.target === photoModal) {
            closePhotoViewer();
        }
    });
}


const glassModal = document.getElementById("glassModal");
const openGlass = document.getElementById("openGlass");
const closeGlass = document.getElementById("closeGlass");
const glassPoem = document.getElementById("glassPoem");


function openGlassExperience() {
    if (!glassModal || !glassPoem) return;

    glassPoem.classList.remove("shattering");

    const oldShards = glassPoem.querySelectorAll(".glass-shard");

    oldShards.forEach(shard => shard.remove());

    glassModal.classList.add("show");
    document.body.style.overflow = "hidden";
}


function closeGlassExperience() {
    if (!glassModal) return;

    glassModal.classList.remove("show");
    document.body.style.overflow = "";

    if (glassPoem) {
        glassPoem.classList.remove("shattering");

        glassPoem.querySelectorAll(".glass-shard").forEach(shard => {
            shard.remove();
        });
    }
}


if (openGlass) {
    openGlass.addEventListener("click", openGlassExperience);
}

if (closeGlass) {
    closeGlass.addEventListener("click", closeGlassExperience);
}

if (glassModal) {
    glassModal.addEventListener("click", event => {
        if (event.target === glassModal) {
            closeGlassExperience();
        }
    });
}


function createGlassShards() {
    if (!glassPoem) return;

    const oldShards = glassPoem.querySelectorAll(".glass-shard");

    oldShards.forEach(shard => shard.remove());

    for (let i = 0; i < 12; i++) {
        const shard = document.createElement("div");

        shard.className = "glass-shard";

        const angle = (Math.PI * 2 * i) / 12;
        const distance = 100 + Math.random() * 150;

        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance;

        shard.style.setProperty("--x", `${x}px`);
        shard.style.setProperty("--y", `${y}px`);
        shard.style.setProperty(
            "--rotation",
            `${Math.random() * 180 - 90}deg`
        );

        glassPoem.appendChild(shard);
    }
}


if (glassPoem) {
    glassPoem.addEventListener("click", event => {

        // Only trigger when the poem image or its content is clicked.
        if (event.target.closest(".glass-shard")) return;

        if (glassPoem.classList.contains("shattering")) return;

        createGlassShards();

        glassPoem.classList.add("shattering");

    });
}


document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closePhotoViewer();
        closeGlassExperience();
    }

});


renderHabits();
renderGoals();

