// ------------------- Данные -------------------
let programs = JSON.parse(localStorage.getItem('programs')) || [];
let workoutHistory = JSON.parse(localStorage.getItem("workoutHistory")) || [];
let exerciseLibrary = JSON.parse(localStorage.getItem('exerciseLibrary')) || [];
let historySelectionMode = false;
let selectedHistorySessions = new Set();
let selectedWorkoutIds = new Set();
let selectedProgram = null;
let selectedStartProgramIndex = null;

// ------------------- Текущие индексы упражнения и подхода -------------------
let currentExIndex = 0;
let currentSetIndex = 0;

// Таймеры
let overallWorkoutSeconds = 0;
let overallWorkoutInterval = null;

// ------------------- Навигация -------------------
function showScreen(screenId) {
    document.querySelectorAll(".screen").forEach(s => s.classList.add("hidden"));
    document.getElementById(screenId).classList.remove("hidden");
}

function setHeader(title) {
    document.getElementById("headerTitle").innerText = title;
}

// ------------------- Библиотека упражнений -------------------
function goToExerciseLibrary() {
    showScreen("exerciseLibraryScreen");
    setHeader("Упражнения");
    renderExerciseLibrary();
}

function cancelExerciseLibrary() {
    showScreen("homeScreen");
    setHeader("Главный экран");
    hideAddExerciseFormLibrary();
}

function showAddExerciseFormLibrary() {
    document.getElementById("addExerciseFormLibrary").classList.remove("hidden");
}

function hideAddExerciseFormLibrary() {
    document.getElementById("addExerciseFormLibrary").classList.add("hidden");
}

function addExerciseToLibrary() {
    const name = document.getElementById("exerciseLibName").value.trim();
    const muscle = document.getElementById("exerciseLibMuscle").value.trim();
    if (!name) return alert("Введите название упражнения");
    exerciseLibrary.push({ id: Date.now(), name, muscleGroup: muscle });
    localStorage.setItem("exerciseLibrary", JSON.stringify(exerciseLibrary));
    hideAddExerciseFormLibrary();
    renderExerciseLibrary();
}

function renderExerciseLibrary() {
    const container = document.getElementById("exerciseLibraryList");
    container.innerHTML = "";
    exerciseLibrary.forEach((ex, index) => {
        const div = document.createElement("div");
        div.classList.add("exercise-block");
        div.innerHTML = `<b>${ex.name}</b> (${ex.muscleGroup})`;     
    });
}

function addExerciseToProgram(exerciseId) {
    if (!selectedProgram) return alert("Нет выбранной программы!");

    const base = exerciseLibrary.find(e => e.id === exerciseId);
    if (!base) return alert("Упражнение не найдено в библиотеке");

    // Настройка подходов по умолчанию
    const setsCount = 3;        // количество подходов по умолчанию
    const defaultReps = 10;     // повторения по умолчанию
    const defaultWeight = 20;   // вес по умолчанию
    const defaultRest = 60;     // отдых по умолчанию

    const newEx = {
        exerciseId: base.id,
        exerciseName: base.name,
        sets: Array.from({ length: setsCount }, () => ({
            weight: defaultWeight,
            reps: defaultReps,
            rest: defaultRest,
            completed: false
        }))
    };

    selectedProgram.exercises.push(newEx);
    saveTrains();
    renderProgramExerciseList();
}
function showAddExerciseToProgramFormDetail() {
    document.getElementById("addExerciseToProgramFormDetail").classList.remove("hidden");
    renderExerciseLibraryOptions(); // наполняем селект
}

function hideAddExerciseToProgramFormDetail() {
    document.getElementById("addExerciseToProgramFormDetail").classList.add("hidden");
}

// ------------------- Программы -------------------
function goToEditPrograms() {
    showScreen("editProgramScreen");
    setHeader("Программы");
    renderProgramListEdit();
}

function cancelEditPrograms() {
    showScreen("homeScreen");
    setHeader("Главный экран");
    hideAddProgramForm();
}

function showAddProgramForm() {
    document.getElementById("addProgramForm").classList.remove("hidden");
}

function hideAddProgramForm() {
    document.getElementById("addProgramForm").classList.add("hidden");
}

function createProgram() {
    const name = document.getElementById("newProgramName").value.trim();
    const period = document.getElementById("newProgramPeriod").value.trim();
    if (!name) return alert("Введите название программы");
    programs.push({ id: Date.now(), name, period, exercises: [], history: [] });
    localStorage.setItem("programs", JSON.stringify(programs));
    hideAddProgramForm();
    renderProgramListEdit();
}

function renderProgramListEdit() {
    const container = document.getElementById("editProgramList");
    container.innerHTML = "";
    programs.forEach((prog, index) => {
        const div = document.createElement("div");
        div.classList.add("exercise-block");
        div.innerHTML = `<b>${prog.name}</b> (${prog.period})`;

        const editBtn = document.createElement("button");
        editBtn.innerText = "✏️ Редактировать";
        editBtn.classList.add("secondary");
        editBtn.onclick = () => editProgramDetail(index);

        const delBtn = document.createElement("button");
        delBtn.innerText = "Удалить";
        delBtn.classList.add("danger");
        delBtn.onclick = () => {
            if (confirm("Удалить программу?")) {
                programs.splice(index, 1);
                localStorage.setItem("programs", JSON.stringify(programs));
                renderProgramListEdit();
            }
        };

        div.appendChild(editBtn);
        div.appendChild(delBtn);
        container.appendChild(div);
    });
}

function renderExerciseLibraryOptions() {
    const select = document.getElementById("exerciseSelectDetail");
    select.innerHTML = "";

    if (exerciseLibrary.length === 0) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.innerText = "Нет упражнений в библиотеке";
        select.appendChild(opt);
        return;
    }

    exerciseLibrary.forEach(ex => {
        const opt = document.createElement("option");
        opt.value = ex.id;
        opt.innerText = ex.name;
        select.appendChild(opt);
    });
}

// ------------------- Редактирование программы -------------------
function editProgramDetail(index) {
    selectedProgram = programs[index];
    showScreen("programDetailScreen");
    setHeader(selectedProgram.name);
    renderProgramExerciseList();
    renderExerciseLibraryOptions(); // <--- добавлено
}

function cancelProgramDetail() {
    showScreen("editProgramScreen");
    setHeader("Программы");
}

function saveProgramDetail() {
    localStorage.setItem("programs", JSON.stringify(programs));
    alert("Программа сохранена");
    renderProgramListEdit();
}

function deleteExerciseFromProgram(index) {
    if (confirm("Удалить упражнение из программы?")) {
        selectedProgram.exercises.splice(index, 1);
        renderProgramExerciseList();
    }
}

function saveExerciseToProgramDetail() {
    const exerciseId = Number(document.getElementById("exerciseSelectDetail").value);
    const restAfter = Number(document.getElementById("exerciseRestAfterDetail").value) || 90;

    if (!exerciseId) return alert("Выберите упражнение!");

    const base = exerciseLibrary.find(e => e.id === exerciseId);
    if (!base) return alert("Упражнение не найдено");

    const setsCount = 3;
    const defaultReps = 10;
    const defaultWeight = 20;

    const newEx = {
        exerciseId: base.id,
        exerciseName: base.name,
        restAfter: restAfter,
        sets: Array.from({ length: setsCount }, () => ({
            weight: defaultWeight,
            reps: defaultReps,
            rest: 60,
            completed: false
        }))
    };

    selectedProgram.exercises.push(newEx);
    saveTrains();
    renderProgramExerciseList();
    hideAddExerciseToProgramFormDetail();
}

function goToStartWorkout() {
    showScreen("startWorkoutScreen");        // показываем экран выбора программы
    setHeader("Выбор программы");           // меняем заголовок
    renderStartWorkoutProgramList();        // рендерим список программ
    selectedStartProgramIndex = null;       // сбрасываем выбор
}

// ------------------- Старт тренировки -------------------
function startWorkout() {
    if (selectedStartProgramIndex === null) {
        alert("Выберите программу!");
        return;
    }

    const prog = programs[selectedStartProgramIndex];
    selectedProgram = JSON.parse(JSON.stringify(prog)); // 🔥 глубокая копия
    selectedProgram.id = prog.id;          // 🔥 ВАЖНО
    selectedProgram.name = prog.name;
    selectedProgram.period = prog.period;

    // Сбрасываем completed
    selectedProgram.exercises.forEach(ex => {
        ex.sets.forEach(set => set.completed = false);
    });

    // Сбрасываем индексы
    currentExIndex = 0;
    currentSetIndex = 0;

    // Открываем модалку
    document.getElementById("currentWorkoutOverlay").classList.remove("hidden");
    document.getElementById("currentWorkoutModal").classList.remove("hidden");

    renderWorkoutExercisesStep();
    startOverallWorkoutTimer();
}

function cancelStartWorkout() {
    showScreen("homeScreen");
    setHeader("Главный экран");
    selectedStartProgramIndex = null;
}

function renderStartWorkoutProgramList() {
    const container = document.getElementById("startWorkoutProgramList");
    container.innerHTML = "";
    programs.forEach((prog, index) => {
        const div = document.createElement("div");
        div.classList.add("exercise-block");
        div.innerText = `${prog.name} (${prog.period})`;
        div.onclick = () => {
            selectedStartProgramIndex = index;
            Array.from(container.children).forEach(c => c.classList.remove("selected"));
            div.classList.add("selected");
        };
        container.appendChild(div);
    });
}

// ------------------- Навигация к домашнему экрану -------------------
function goHome() {
    showScreen("homeScreen");
    setHeader("Главный экран");
}

// ------------------- Вкладка Прошедшие тренировки -------------------
function goToWorkoutHistory() {
    showScreen("workoutHistoryScreen");
    setHeader("Прошедшие тренировки");
    renderWorkoutHistory();
}

function renderProgramExerciseList() {
    const container = document.getElementById("programExerciseList");
    container.innerHTML = "";

    selectedProgram.exercises.forEach((ex, exIndex) => {
        const base = exerciseLibrary.find(e => e.id === ex.exerciseId);
        const div = document.createElement("div");
        div.classList.add("exercise-block");
        div.style.marginBottom = "12px";

        const header = document.createElement("div");
        header.style.display = "flex";
        header.style.flexDirection = "column";

        header.innerHTML = `<b>${base ? base.name : "Неизвестно"}</b>`;

        // Добавляем кнопку "Добавить подход" сюда
        const addSetBtn = document.createElement("button");
        addSetBtn.innerText = "➕ Добавить подход";
        addSetBtn.classList.add("secondary");
        addSetBtn.onclick = () => {
            const weight = parseInt(prompt("Вес (кг):", 20)) || 0;
            const reps = parseInt(prompt("Повторения:", 10)) || 10;
            const rest = parseInt(prompt("Отдых (сек):", 60)) || 60;

            ex.sets.push({ weight, reps, rest, completed: false });
            renderProgramExerciseList();
        };
        header.appendChild(addSetBtn);

        // Кнопка удалить упражнение
        const delBtn = document.createElement("button");
        delBtn.innerText = "Удалить упражнение";
        delBtn.classList.add("danger");
        delBtn.onclick = () => {
            if (confirm("Удалить упражнение из программы?")) {
                selectedProgram.exercises.splice(exIndex, 1);
                renderProgramExerciseList();
            }
        };
        header.appendChild(delBtn);

        div.appendChild(header);

        const setsContainer = document.createElement("div");
        setsContainer.classList.add("sets-wrap");
        div.appendChild(setsContainer);

        ex.sets.forEach((set, setIndex) => {
            const setDiv = document.createElement("div");
            setDiv.classList.add("set-row");

            setDiv.innerHTML = `
                <div><b>Подход ${setIndex + 1}</b></div>

                <div>
                    <input type="number" min="0" value="${set.weight}"
                        onchange="updateSetValue(${exIndex}, ${setIndex}, 'weight', this.value)">
                    кг
                </div>

                <div>
                    <input type="number" min="0" value="${set.reps}"
                        onchange="updateSetValue(${exIndex}, ${setIndex}, 'reps', this.value)">
                    повт
                </div>

                <div>
                    <input type="number" min="0" value="${set.rest || 60}"
                        onchange="updateSetValue(${exIndex}, ${setIndex}, 'rest', this.value)">
                    сек
                </div>

                <button onclick="deleteSetFromExercise(${exIndex}, ${setIndex})">
                    Удалить
                </button>
            `;

            setsContainer.appendChild(setDiv);
        });
       
        container.appendChild(div);
    });
}

// Удаление подхода
function deleteSetFromExercise(exIndex, setIndex) {
    if (confirm("Удалить этот подход?")) {
        selectedProgram.exercises[exIndex].sets.splice(setIndex, 1);
        renderProgramExerciseList();
    }
}

function renderWorkoutHistory() {
    const container = document.getElementById("workoutHistoryList");
    container.innerHTML = "";

    programs.forEach(program => {
        if (!program.history || program.history.length === 0) return;

        program.history.slice().reverse().forEach(session => {
            const date = new Date(session.date).toLocaleString();

            const sessionDiv = document.createElement("div");
            sessionDiv.classList.add("exercise-block");
            sessionDiv.style.flexDirection = "column";
            sessionDiv.style.alignItems = "flex-start";
            sessionDiv.style.cursor = "pointer";

            sessionDiv.dataset.sessionId = session.id;
            sessionDiv.innerHTML = `<b>${program.name}</b> — 🕒 ${date}`;

            const exercisesDiv = document.createElement("div");
            exercisesDiv.classList.add("hidden");
            exercisesDiv.style.marginTop = "6px";

            session.exercises.forEach(ex => {
                const base = exerciseLibrary.find(e => e.id === ex.exerciseId);
                const exDiv = document.createElement("div");
                exDiv.innerHTML = `<b>${base ? base.name : "Упражнение"}</b>`;

                ex.sets.forEach((set, i) => {
                    const completedMark = set.completed ? "✅" : "❌";
                    const setDiv = document.createElement("div");
                    setDiv.style.marginLeft = "16px";
                    setDiv.innerText = `Подход ${i + 1}: ${set.weight} кг × ${set.reps} повт. ${completedMark}`;

                    const editBtn = document.createElement("button");
                    editBtn.innerText = "✏️";
                    editBtn.style.marginLeft = "8px";
                    editBtn.onclick = (e) => {
                        e.stopPropagation();
                        editPastSet(ex, set);
                    };

                    setDiv.appendChild(editBtn);
                    exDiv.appendChild(setDiv);
                });

                exercisesDiv.appendChild(exDiv);
            });

            // Кнопка показать/скрыть детали
            const toggleBtn = document.createElement("button");
            toggleBtn.innerText = "Показать детали";
            toggleBtn.style.marginTop = "6px";
            toggleBtn.onclick = (e) => {
                e.stopPropagation();
                exercisesDiv.classList.toggle("hidden");
                toggleBtn.innerText = exercisesDiv.classList.contains("hidden")
                    ? "Показать детали"
                    : "Скрыть детали";
            };

            sessionDiv.appendChild(toggleBtn);
            sessionDiv.appendChild(exercisesDiv);

            sessionDiv.addEventListener("click", (e) => {
                if (historySelectionMode) {
                    toggleSessionSelection(session.id, sessionDiv);
                } else {
                    // обычный клик — показываем детали
                    toggleWorkoutDetails(sessionDiv, session);
                }
            });

            container.appendChild(sessionDiv);
        }); // закрытие program.history.forEach
    }); // закрытие programs.forEach
} // закрытие функции renderWorkoutHistory

function editPastSet(exercise, set) {
    const newWeight = prompt("Введите вес:", set.weight);
    const newReps = prompt("Введите повторения:", set.reps);

    if (newWeight !== null) set.weight = Number(newWeight);
    if (newReps !== null) set.reps = Number(newReps);

    saveTrains();
    renderWorkoutHistory();
}

function toggleSessionSelection(sessionId, div) {
    if (!historySelectionMode) return;

    if (selectedHistorySessions.has(sessionId)) {
        selectedHistorySessions.delete(sessionId);
        div.classList.remove("selected");
    } else {
        selectedHistorySessions.add(sessionId);
        div.classList.add("selected");
    }
}

function exitHistorySelection() {
    historySelectionMode = false;
    selectedHistorySessions.clear();

    document.getElementById("historyActions").classList.add("hidden");
    document.getElementById("enterHistorySelectBtn").classList.remove("hidden");

    document
      .querySelectorAll("#workoutHistoryList .exercise-block")
      .forEach(div => div.classList.remove("selected"));
}

function deleteSelectedWorkouts() {
    if (!confirm("Удалить выбранные тренировки?")) return;

    programs.forEach(program => {
        if (!program.history) return;
        program.history = program.history.filter(session => !selectedHistorySessions.has(session.id));
    });

    selectedHistorySessions.clear();
    historySelectionMode = false;
    document.getElementById("historyActions").classList.add("hidden");
    saveTrains(); // сохраняем изменения
    renderWorkoutHistory();
}

function saveTrains() {
    localStorage.setItem("programs", JSON.stringify(programs));
}

function toggleWorkoutDetails(container, workout) {
    if (container.querySelector(".details")) {
        container.querySelector(".details").remove();
        return;
    }

    const details = document.createElement("div");
    details.classList.add("details");

    workout.exercises.forEach(ex => {
        const exDiv = document.createElement("div");
        exDiv.innerHTML = `<b>${ex.exerciseName || "Упражнение"}</b>`;

        ex.sets.forEach(s => {
            const row = document.createElement("div");
            row.innerText = `${s.weight} кг × ${s.reps}`;
            exDiv.appendChild(row);
        });

        details.appendChild(exDiv);
    });

    container.appendChild(details);
}

// ------------------- Таймер тренировки -------------------
function startOverallWorkoutTimer() {
    clearInterval(overallWorkoutInterval);
    overallWorkoutSeconds = 0;

    overallWorkoutInterval = setInterval(() => {
        overallWorkoutSeconds++;

        const min = String(Math.floor(overallWorkoutSeconds / 60)).padStart(2, '0');
        const sec = String(overallWorkoutSeconds % 60).padStart(2, '0');

        document.getElementById("currentWorkoutTimer").innerText = `${min}:${sec}`;
    }, 1000);
}

function getTrafficLight(currentSet, exerciseId) {
    const volumes = [];

    programs.forEach(program => {
        if (!program.history) return;

        program.history.forEach(session => {
            if (!session.exercises) return;

            session.exercises.forEach(ex => {
                if (ex.exerciseId === exerciseId) {
                    ex.sets.forEach(set => {
                        if (set.weight && set.reps) {
                            volumes.push(set.weight * set.reps);
                        }
                    });
                }
            });
        });
    });

    if (volumes.length === 0) return "—";

    const avg = volumes.reduce((a, b) => a + b, 0) / volumes.length;
    const cur = currentSet.weight * currentSet.reps;

    if (cur > avg) return "🟢 ↑";
    if (cur < avg) return "🔴 ↓";
    return "🟡 —";
}

// ------------------- Универсальный рендер подходов -------------------
// ------------------- Пошаговый рендер упражнений и подходов -------------------
function renderWorkoutExercisesStep() {
    const container = document.getElementById("currentWorkoutExerciseList");
    container.innerHTML = "";

    if (!selectedProgram || !selectedProgram.exercises[currentExIndex]) return;

    const ex = selectedProgram.exercises[currentExIndex];
    const base = exerciseLibrary.find(e => e.id === ex.exerciseId);

    document.getElementById("currentExerciseName").textContent =
        base ? base.name : "Неизвестно";

    const div = document.createElement("div");
    div.classList.add("exercise-block");

    ex.sets.forEach((set, setIndex) => {
        const setDiv = document.createElement("div");
        setDiv.classList.add("set-row");
        if (set.completed) setDiv.classList.add("completed");

        setDiv.id = `exercise-${currentExIndex}-set-${setIndex}`;

        const signal = getTrafficLight(set, ex.exerciseId);

        // Кнопка ✅ активна только для текущего подхода
        const isCurrent = setIndex === currentSetIndex;
        const btnDisabled = set.completed || !isCurrent ? "disabled" : "";

        setDiv.innerHTML = `
            <span>Подход ${setIndex + 1}:</span>
            <span id="trafficLight-${currentExIndex}-${setIndex}">${signal}</span>

            <input type="number" step="5" min="0" value="${set.weight}" onchange="updateSetValue(${currentExIndex}, ${setIndex}, 'weight', this.value)">
            <input type="number" min="0" value="${set.reps}" onchange="updateSetValue(${currentExIndex}, ${setIndex}, 'reps', this.value)">
            <input type="number" step="30" min="0" value="${set.rest || 60}">
            <button onclick="completeSetStep(${currentExIndex}, ${setIndex}, this)" ${btnDisabled}>✅</button>
        `;
        div.appendChild(setDiv);
    });

    container.appendChild(div);
}

function startExerciseRest(restSec) {
    openRestTimerModal(restSec, () => {
        // Переходим к следующему упражнению после отдыха
        if (currentExIndex < selectedProgram.exercises.length - 1) {
            currentExIndex++;
            currentSetIndex = 0;
            renderWorkoutExercisesStep();
        } else {
            alert("Это было последнее упражнение. Завершите тренировку.");
        }
    });
}

// ------------------- Обновление значения подхода + живой светофор -------------------
function updateSetValue(exIndex, setIndex, field, value) {
    const ex = selectedProgram.exercises[exIndex];
    const set = ex.sets[setIndex];

    set[field] = Number(value);

    // Живой светофор — передаем id упражнения
    const signal = getTrafficLight(set, ex.exerciseId);
    const trafficSpan = document.getElementById(`trafficLight-${exIndex}-${setIndex}`);
    if (trafficSpan) trafficSpan.innerText = signal;
}

function completeSetStep(exIndex, setIndex, btn) {
    const ex = selectedProgram.exercises[exIndex];
    const set = ex.sets[setIndex];

    if (set.completed) return; // уже завершён
    if (setIndex !== currentSetIndex) return; // защита — нельзя пропускать подходы

    set.completed = true;

    // обновляем светофор
    const signal = getTrafficLight(set, ex.exerciseId);
    const trafficSpan = document.getElementById(`trafficLight-${exIndex}-${setIndex}`);
    if (trafficSpan) trafficSpan.innerText = signal;

    // визуально
    const setDiv = document.getElementById(`exercise-${exIndex}-set-${setIndex}`);
    if (setDiv) setDiv.classList.add("completed");
    btn.disabled = true;

    // таймер отдыха
    const restDuration = set.rest || 60;
    openRestTimerModal(restDuration, () => {
        // идём к следующему подходу
        if (currentSetIndex < ex.sets.length - 1) {
            currentSetIndex++;
            renderWorkoutExercisesStep();
        } else {
            alert("Все подходы упражнения выполнены. Завершите упражнение.");
        }
    });
}

// ------------------- Модалка таймера отдыха -------------------
function openRestTimerModal(durationSec, onFinish) {
    // Создаём оверлей и модалку, если их ещё нет
    let overlay = document.getElementById("restTimerOverlay");
    if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "restTimerOverlay";
        overlay.style.position = "fixed";
        overlay.style.top = 0;
        overlay.style.left = 0;
        overlay.style.width = "100%";
        overlay.style.height = "100%";
        overlay.style.background = "rgba(0,0,0,0.5)";
        overlay.style.display = "flex";
        overlay.style.alignItems = "center";
        overlay.style.justifyContent = "center";
        overlay.style.zIndex = 9999;
        document.body.appendChild(overlay);
    }
    overlay.innerHTML = "";

    const modal = document.createElement("div");
    modal.style.background = "#fff";
    modal.style.padding = "20px";
    modal.style.borderRadius = "12px";
    modal.style.textAlign = "center";
    modal.style.width = "220px";
    modal.style.position = "relative";

    // Цифры таймера
    const timeDisplay = document.createElement("div");
    timeDisplay.style.fontSize = "32px";
    timeDisplay.style.marginBottom = "12px";
    modal.appendChild(timeDisplay);

    // Прогрессбар (круг)
    const canvas = document.createElement("canvas");
    canvas.width = 120;
    canvas.height = 120;
    modal.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    // Кнопки управления
    const btnDone = document.createElement("button");
    btnDone.innerText = "Отдохнул";
    btnDone.style.marginTop = "12px";
    modal.appendChild(btnDone);

    const btnMinus = document.createElement("button");
    btnMinus.innerText = "-30 сек";
    btnMinus.style.marginRight = "8px";
    modal.appendChild(btnMinus);

    const btnPlus = document.createElement("button");
    btnPlus.innerText = "+30 сек";
    modal.appendChild(btnPlus);

    overlay.appendChild(modal);

    let remaining = durationSec;

    function updateDisplay() {
    timeDisplay.innerText = `${remaining} сек`;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Фоновый круг
    ctx.beginPath();
    ctx.arc(60, 60, 50, 0, 2 * Math.PI);
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#ddd";
    ctx.stroke();

    // Прогресс
    ctx.beginPath();
    ctx.arc(
        60, 60, 50,
        -Math.PI / 2,
        -Math.PI / 2 + 2 * Math.PI * (remaining / durationSec)
    );
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#4caf50";
    ctx.stroke();
    }


    updateDisplay();

    const interval = setInterval(() => {
        remaining--;
        if (remaining <= 0) {
            clearInterval(interval);
            document.body.removeChild(overlay);
            onFinish?.();
        } else {
            updateDisplay();
        }
    }, 1000);

    btnDone.onclick = () => {
        clearInterval(interval);
        document.body.removeChild(overlay);
        onFinish?.();
    };

    btnMinus.onclick = () => {
        remaining = Math.max(0, remaining - 30);
        updateDisplay();
    };
    btnPlus.onclick = () => {
        remaining += 30;
        updateDisplay();
    };
}

// ------------------- Завершить тренировку -------------------
function finishWorkout() {
    if (!selectedProgram) return;

    const workout = {
        id: Date.now(),
        programId: selectedProgram.id, // связываем с оригинальной программой
        programName: selectedProgram.name,
        period: selectedProgram.period,
        date: new Date().toISOString(),
        exercises: selectedProgram.exercises
            .map(ex => {
                const completedSets = ex.sets.filter(s => s.completed);
                if (completedSets.length === 0) return null;
                return {
                    exerciseId: ex.exerciseId,
                    exerciseName: ex.exerciseName,
                    sets: completedSets.map(s => ({
                        weight: s.weight,
                        reps: s.reps,
                        completed: true
                    }))
                };
            })
            .filter(Boolean)
    };

    // ищем оригинальную программу в массиве programs
    const origProgram = programs.find(p => p.id === selectedProgram.id);
    if (origProgram) {
        if (!origProgram.history) origProgram.history = [];
        origProgram.history.push(workout);
    }

    saveTrains(); // сохраняем в localStorage

    document.getElementById("currentWorkoutModal").classList.add("hidden");
    document.getElementById("currentWorkoutOverlay").classList.add("hidden");

    clearInterval(overallWorkoutInterval);
    selectedProgram = null;
    selectedStartProgramIndex = null;

    showScreen("workoutHistoryScreen");
    setHeader("Прошедшие тренировки");
    renderWorkoutHistory();
}

// Делаем рабочей левую кнопку "Завершить упражнение" внизу модалки
const finishExerciseBtn = document.getElementById("finishExerciseBtn");
finishExerciseBtn.onclick = () => {
    if (!selectedProgram || !selectedProgram.exercises[currentExIndex]) return;

    const restSec = selectedProgram.exercises[currentExIndex].restAfter || 90;

    // Запускаем таймер отдыха между упражнениями
    startExerciseRest(restSec);
   
};

const finishWorkoutBtn = document.getElementById("finishWorkoutBtn");
finishWorkoutBtn.onclick = finishWorkout;

// ✅ Кнопка "Добавить подход"
const addSetBtn = document.getElementById("addSetBtn");
addSetBtn.onclick = () => {
    if (!selectedProgram || !selectedProgram.exercises[currentExIndex]) return;

    const ex = selectedProgram.exercises[currentExIndex];
    const newSet = {
        weight: 0,
        reps: 0,
        rest: 60,
        completed: false
    };
    ex.sets.push(newSet);

    currentSetIndex = ex.sets.length - 1; // новый подход становится текущим
    renderWorkoutExercisesStep();
};

function enterHistorySelectionMode() {
    historySelectionMode = true;
    selectedHistorySessions.clear();

    const actions = document.getElementById("historyActions");
    const enterBtn = document.getElementById("enterHistorySelectBtn");

    if (actions) actions.classList.remove("hidden");
    if (enterBtn) enterBtn.classList.add("hidden");
}
