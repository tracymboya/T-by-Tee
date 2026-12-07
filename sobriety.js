const SOBER_START_DATE = "2026-12-06";

const STORAGE_KEYS = {
    start: "teeSoberStartDate",
    best: "teeSoberBestStreak",
    checkins: "teeSoberCheckins",
    journals: "teeSoberJournals",
    reasons: "teeSoberReasons",
    slips: "teeSoberSlipHistory"
};

function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function parseLocalDate(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function getDayDifference(firstDate, secondDate) {
    const first = parseLocalDate(firstDate);
    const second = parseLocalDate(secondDate);

    return Math.floor((second - first) / 86400000);
}

function formatDate(dateString) {
    return parseLocalDate(dateString).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

const today = getLocalDateString();

let startDate = localStorage.getItem(STORAGE_KEYS.start);

if (!startDate) {
    startDate = SOBER_START_DATE;
    localStorage.setItem(STORAGE_KEYS.start, startDate);
}

let bestStreak = Number(
    localStorage.getItem(STORAGE_KEYS.best) || 0
);

let checkins = JSON.parse(
    localStorage.getItem(STORAGE_KEYS.checkins) || "{}"
);

let journals = JSON.parse(
    localStorage.getItem(STORAGE_KEYS.journals) || "[]"
);

let slipHistory = JSON.parse(
    localStorage.getItem(STORAGE_KEYS.slips) || "[]"
);

let selectedMood = "";


function getCurrentStreak() {
    const difference = getDayDifference(startDate, today);

    // Protect against a device date set before the start date.
    return Math.max(1, difference + 1);
}

function updateBestStreak() {
    const currentStreak = getCurrentStreak();

    if (currentStreak > bestStreak) {
        bestStreak = currentStreak;

        localStorage.setItem(
            STORAGE_KEYS.best,
            bestStreak
        );
    }
}


function updateCounter() {
    const days = getCurrentStreak();

    updateBestStreak();

    document.getElementById("soberDays").textContent = days;

    document.getElementById("dayLabel").textContent =
        days === 1 ? "DAY" : "DAYS";

    document.getElementById("startDateDisplay").textContent =
        formatDate(startDate);

    document.getElementById("bestStreak").textContent =
        bestStreak + (bestStreak === 1 ? " day" : " days");

    const message = document.getElementById("soberMessage");
    const subMessage = document.getElementById("soberSubMessage");

    if (days === 1) {
        message.textContent = "A fresh beginning.";
        subMessage.textContent =
            "Today, you are choosing a different path.";
    } else if (days < 3) {
        message.textContent = "Keep showing up.";
        subMessage.textContent =
            "You are building something new, one choice at a time.";
    } else if (days < 7) {
        message.textContent = "Look at you, still going.";
        subMessage.textContent =
            "Every day is another opportunity to choose yourself.";
    } else if (days < 14) {
        message.textContent = "One week and beyond.";
        subMessage.textContent =
            "You are creating space for a new chapter.";
    } else if (days < 30) {
        message.textContent = "Your progress is growing.";
        subMessage.textContent =
            "Be proud of the effort you keep putting in.";
    } else {
        message.textContent = "Look how far you've come.";
        subMessage.textContent =
            "Keep protecting the life you are building.";
    }
}


function updateMilestones() {
    const days = getCurrentStreak();

    document.querySelectorAll(".milestone-card").forEach(card => {
        const target = Number(card.dataset.milestone);
        const status = card.querySelector(".milestone-status");

        if (days >= target) {
            card.classList.add("unlocked");
            status.textContent = "UNLOCKED ✦";
        } else {
            card.classList.remove("unlocked");

            const remaining = target - days;

            status.textContent =
                remaining === 1
                    ? "1 DAY TO GO"
                    : `${remaining} DAYS TO GO`;
        }
    });
}


const moodButtons = document.querySelectorAll(".mood-button");

function selectMood(mood) {
    selectedMood = mood;

    moodButtons.forEach(button => {
        button.classList.toggle(
            "selected",
            button.dataset.mood === mood
        );
    });
}

moodButtons.forEach(button => {
    button.addEventListener("click", () => {
        selectMood(button.dataset.mood);
    });
});



const dailyReflection = document.getElementById("dailyReflection");

function loadTodayCheckin() {
    const saved = checkins[today];

    if (!saved) return;

    dailyReflection.value = saved.reflection || "";

    if (saved.mood) {
        selectMood(saved.mood);
    }
}

document.getElementById("saveCheckin").addEventListener("click", () => {

    if (!selectedMood) {
        document.getElementById("checkinFeedback").textContent =
            "Choose how you are feeling first.";

        return;
    }

    checkins[today] = {
        mood: selectedMood,
        reflection: dailyReflection.value.trim()
    };

    localStorage.setItem(
        STORAGE_KEYS.checkins,
        JSON.stringify(checkins)
    );

    document.getElementById("checkinFeedback").textContent =
        "Your check-in has been saved. Keep going. ✦";

    updateWeeklyProgress();
});


const myReasons = document.getElementById("myReasons");

myReasons.value = localStorage.getItem(
    STORAGE_KEYS.reasons
) || "";

document.getElementById("saveReasons").addEventListener("click", () => {

    localStorage.setItem(
        STORAGE_KEYS.reasons,
        myReasons.value
    );

    document.getElementById("reasonsFeedback").textContent =
        "Your reasons have been saved. Remember them. ✦";
});


const journalEntry = document.getElementById("journalEntry");

function loadJournalHistory() {
    const history = document.getElementById("journalHistory");

    history.innerHTML = "";

    if (journals.length === 0) {
        history.innerHTML =
            '<p class="empty-message">Your saved entries will appear here.</p>';
        return;
    }

    [...journals].reverse().forEach(entry => {
        const card = document.createElement("div");
        card.className = "journal-entry-card";

        const date = document.createElement("small");
        date.textContent = formatDate(entry.date);

        const content = document.createElement("p");
        content.textContent = entry.text;

        card.appendChild(date);
        card.appendChild(content);

        history.appendChild(card);
    });
}

document.getElementById("saveJournal").addEventListener("click", () => {

    const text = journalEntry.value.trim();

    if (!text) {
        alert("Write something in your journal first.");
        return;
    }

    journals.push({
        date: today,
        text: text
    });

    localStorage.setItem(
        STORAGE_KEYS.journals,
        JSON.stringify(journals)
    );

    journalEntry.value = "";

    loadJournalHistory();
});


function updateWeeklyProgress() {
    const container = document.getElementById("weekProgress");

    container.innerHTML = "";

    const currentDate = parseLocalDate(today);

    // Monday is the first day of the week.
    const weekday = (currentDate.getDay() + 6) % 7;

    const monday = new Date(currentDate);
    monday.setDate(currentDate.getDate() - weekday);

    const names = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

    for (let i = 0; i < 7; i++) {
        const date = new Date(monday);
        date.setDate(monday.getDate() + i);

        const dateString = getLocalDateString(date);
        const checkedIn = Boolean(checkins[dateString]);
        const isToday = dateString === today;

        const day = document.createElement("div");
        day.className = "week-day";

        if (checkedIn) day.classList.add("completed");
        if (isToday) day.classList.add("today");

        const name = document.createElement("span");
        name.textContent = names[i];

        const circle = document.createElement("span");
        circle.className = "week-day-circle";
        circle.textContent = checkedIn ? "✓" : "·";

        const number = document.createElement("span");
        number.textContent = date.getDate();

        day.appendChild(name);
        day.appendChild(circle);
        day.appendChild(number);

        container.appendChild(day);
    }
}


document.getElementById("recordSlip").addEventListener("click", () => {

    const confirmed = confirm(
        "Would you like to record a slip and begin a new streak today?\n\n" +
        "Your previous streak and journal entries will be preserved."
    );

    if (!confirmed) return;

    const previousStreak = getCurrentStreak();

    slipHistory.push({
        date: today,
        previousStreak: previousStreak
    });

    localStorage.setItem(
        STORAGE_KEYS.slips,
        JSON.stringify(slipHistory)
    );

    bestStreak = Math.max(bestStreak, previousStreak);

    localStorage.setItem(
        STORAGE_KEYS.best,
        bestStreak
    );

    startDate = today;

    localStorage.setItem(
        STORAGE_KEYS.start,
        startDate
    );

    updateCounter();
    updateMilestones();

    alert(
        "Your new start date is today.\n\n" +
        "Your previous progress is still saved. Be kind to yourself."
    );
});


document.getElementById("journalDate").textContent =
    "Today's entry · " + formatDate(today);

loadTodayCheckin();
loadJournalHistory();
updateCounter();
updateMilestones();
updateWeeklyProgress();