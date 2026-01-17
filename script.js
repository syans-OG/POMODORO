/**
 * Mechanical Pomodoro Timer
 * Features: Mechanical Rotation, Task Management, Persistence, Local Music Player, Stats.
 */

/* =========================================
   Storage & Persistence Manager
   ========================================= */
class DataPersistence {
    constructor() {
        this.STORAGE_KEY = 'mechanical_tomato_v3';
    }

    load() {
        const stored = localStorage.getItem(this.STORAGE_KEY);
        if (!stored) return null;
        return JSON.parse(stored);
    }

    save(data) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    }
}

/* =========================================
   Music Manager (Icon Toggle + Volume)
   ========================================= */
class MusicManager {
    constructor() {
        this.toggleBtn = document.getElementById('music-toggle-btn');
        this.iconSvg = document.getElementById('music-icon');

        // Local Audio Element
        this.audio = new Audio('music/focus.mp3');
        this.audio.loop = true;
        this.isPlaying = false;

        this.setupEvents();
    }

    setupEvents() {
        if (this.toggleBtn) {
            this.toggleBtn.addEventListener('click', () => {
                this.toggleState();
            });
        }

        // Error Handling
        this.audio.addEventListener('error', () => {
            console.error("Music file missing");
            alert("File 'music/focus.mp3' not found.");
            this.setOffState();
        });
    }

    setVolume(value) {
        this.audio.volume = Math.max(0, Math.min(1, parseFloat(value)));
    }

    toggleState() {
        if (this.isPlaying) {
            this.audio.pause();
            this.setOffState();
        } else {
            this.audio.play()
                .then(() => this.setOnState())
                .catch(e => {
                    console.error("Playback failed", e);
                    alert("Please click anywhere on the page first, or ensure file exists.");
                });
        }
    }

    setOnState() {
        this.isPlaying = true;
        this.toggleBtn.classList.add('active');
        this.toggleBtn.setAttribute('title', 'Pause Music');
        // Normal Double Note Icon (Clean)
        this.iconSvg.innerHTML = `
            <path d="M9 18V5l12-2v13"></path>
            <circle cx="6" cy="18" r="3"></circle>
            <circle cx="18" cy="16" r="3"></circle>
        `;
    }

    setOffState() {
        this.isPlaying = false;
        this.toggleBtn.classList.remove('active');
        this.toggleBtn.setAttribute('title', 'Play Music');
        // Struck-through Music Icon (Better alignment)
        this.iconSvg.innerHTML = `
            <path d="M9 18V5l12-2v13"></path>
            <circle cx="6" cy="18" r="3"></circle>
            <circle cx="18" cy="16" r="3"></circle>
            <line x1="2" y1="2" x2="22" y2="22" stroke="currentColor" stroke-width="2"></line>
        `;
    }
}


/* =========================================
   Task Manager (Enhanced)
   ========================================= */
class TaskManager {
    constructor(onUpdate) {
        this.tasks = [];
        this.activeTaskId = null;
        this.onUpdate = onUpdate;
        this.listElement = document.getElementById('task-list');
        this.dragSrcEl = null;
    }

    restore(savedData) {
        if (savedData && savedData.tasks) {
            this.tasks = savedData.tasks;
            this.activeTaskId = savedData.activeTaskId;
            this.render();
        }
    }

    addTask(text, est = 1) {
        if (!text.trim()) return;
        const newTask = {
            id: Date.now(),
            text: text,
            est: parseInt(est),
            completed: 0,
            isDone: false
        };
        this.tasks.push(newTask);
        this.ifNoActiveTaskSetThis(newTask.id);
        this.onUpdate();
        this.render();
    }

    clearTasks() {
        if (confirm("Clear all tasks?")) {
            this.tasks = [];
            this.activeTaskId = null;
            this.onUpdate();
            this.render();
        }
    }

    ifNoActiveTaskSetThis(id) {
        if (!this.activeTaskId) {
            this.activeTaskId = id;
        }
    }

    toggleDone(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.isDone = !task.isDone;
            this.onUpdate();
            this.render();
        }
    }

    deleteTask(id, e) {
        e.stopPropagation();
        this.tasks = this.tasks.filter(t => t.id !== id);
        if (this.activeTaskId === id) {
            this.activeTaskId = this.tasks.length > 0 ? this.tasks[0].id : null;
        }
        this.onUpdate();
        this.render();
    }

    selectTask(id) {
        this.activeTaskId = id;
        this.onUpdate();
        this.render();
    }

    incrementActiveTask() {
        if (!this.activeTaskId) return;
        const task = this.tasks.find(t => t.id === this.activeTaskId);
        if (task) {
            task.completed++;
            this.onUpdate();
            this.render();
        }
    }

    /* Drag and Drop Helpers */
    handleDragStart(e) {
        this.style.opacity = '0.4';
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', this.innerHTML);
        window.app.taskManager.dragSrcEl = this; // Store reference
    }

    handleDragOver(e) {
        if (e.preventDefault) e.preventDefault();
        e.dataTransfer.dropEffect = 'move'; // Explicitly show this is a copy.
        return false;
    }

    handleDragEnter(e) {
        this.classList.add('over');
    }

    handleDragLeave(e) {
        this.classList.remove('over');
    }

    handleDrop(e) {
        if (e.stopPropagation) e.stopPropagation();

        const dragSrcEl = window.app.taskManager.dragSrcEl;
        if (dragSrcEl !== this) {
            // Swap logic in array
            const srcId = parseInt(dragSrcEl.dataset.id);
            const targetId = parseInt(this.dataset.id);

            const srcIndex = window.app.taskManager.tasks.findIndex(t => t.id === srcId);
            const targetIndex = window.app.taskManager.tasks.findIndex(t => t.id === targetId);

            if (srcIndex > -1 && targetIndex > -1) {
                // Remove source
                const [movedTask] = window.app.taskManager.tasks.splice(srcIndex, 1);
                // Insert at target
                window.app.taskManager.tasks.splice(targetIndex, 0, movedTask);

                window.app.taskManager.onUpdate();
                window.app.taskManager.render();
            }
        }
        return false;
    }

    handleDragEnd(e) {
        this.style.opacity = '1';
        document.querySelectorAll('.task-item').forEach(item => {
            item.classList.remove('over');
        });
    }

    render() {
        this.listElement.innerHTML = '';

        // Update Active Task Display in UI header
        const activeTask = this.tasks.find(t => t.id === this.activeTaskId);
        const displayEl = document.getElementById('current-task-name');
        if (displayEl) {
            displayEl.textContent = activeTask ? activeTask.text : 'No active task';
            displayEl.style.opacity = activeTask ? 1 : 0.5;
        }

        this.tasks.forEach(task => { // Render all tasks
            const li = document.createElement('div');
            li.className = `task-item ${task.isDone ? 'done' : ''} ${task.id === this.activeTaskId ? 'active-task' : ''}`;
            li.draggable = true;
            li.dataset.id = task.id;

            // Drag Events
            li.addEventListener('dragstart', this.handleDragStart);
            li.addEventListener('dragenter', this.handleDragEnter);
            li.addEventListener('dragover', this.handleDragOver);
            li.addEventListener('dragleave', this.handleDragLeave);
            li.addEventListener('drop', this.handleDrop);
            li.addEventListener('dragend', this.handleDragEnd);

            // Progress Bar (Simple Visual)
            const progress = Math.min(100, (task.completed / task.est) * 100);
            const progressHtml = `<div style="height:4px; width:100%; background:#f0f0f0; margin-top:5px; border-radius:2px; overflow:hidden;">
                <div style="width:${progress}%; background:var(--tomato-red); height:100%;"></div>
            </div>`;

            li.innerHTML = `
                <div class="check-circle" onclick="window.app.taskManager.toggleDone(${task.id})">
                    ${task.isDone ? '<div class="inner"></div>' : ''}
                </div>
                <div class="task-content">
                    <div style="display:flex; align-items:center;">
                        <span class="task-title">${task.text}</span>
                    </div>
                    <div class="task-meta">
                        <span>${task.completed} / ${task.est} <span style="font-size:0.7em">POMOS</span></span>
                    </div>
                    ${progressHtml}
                </div>
                <button class="delete-btn" onclick="window.app.taskManager.deleteTask(${task.id}, event)">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
            `;

            li.addEventListener('click', (e) => {
                // Avoid triggering select if clicking checkbox or delete
                if (!e.target.closest('.check-circle') && !e.target.closest('.delete-btn')) {
                    this.selectTask(task.id);
                }
            });

            this.listElement.appendChild(li);
        });
    }
}

/* =========================================
   Audio Manager (Simple Alarm Only)
   ========================================= */
class AudioManager {
    constructor() {
        this.alarm = document.getElementById('alarm-sound');
    }

    playAlarm() {
        this.alarm.currentTime = 0;
        this.alarm.play().catch(e => console.log("Alarm blocked"));
    }
}

/* =========================================
   Theme Manager
   ========================================= */
class ThemeManager {
    constructor() {
        this.currentTheme = 'default';
        this.buttons = document.querySelectorAll('.theme-btn');
        this.init();
    }

    init() {
        // Find buttons
        this.buttons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const theme = e.target.dataset.theme;
                this.setTheme(theme);
            });
        });
    }

    setTheme(themeName) {
        this.currentTheme = themeName;

        // Remove old classes
        document.body.classList.remove('theme-ocean', 'theme-forest');

        // Add new class (if not default)
        if (themeName !== 'default') {
            document.body.classList.add(`theme-${themeName}`);
        }

        // Update Active Button
        this.buttons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.theme === themeName);
        });

        // Trigger persistence via main app callback if needed, 
        // or let main app handle saving simply by reading currentTheme on save.
        if (window.app) {
            window.app.state.settings.theme = themeName;
            window.app.saveData();
        }
    }
}

/* =========================================
   History & Stats Manager
   ========================================= */
class StatsManager {
    constructor() {
        this.weeklyChart = document.getElementById('weekly-chart');
    }

    render(history) {
        // Calculate last 7 days stats
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const today = new Date();
        const stats = Array(7).fill(0);

        history.forEach(entry => {
            const date = new Date(entry.timestamp);
            const diffTime = Math.abs(today - date);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays <= 7) {
                // Approximate mapping to day index for simplicity in this view
                // Actually safer to map by getDay() but let's stick to simple "last 7 days" buckets if needed
                // Better: map to day name of week
                const dIcon = date.getDay();
                stats[dIcon] += 1;
            }
        });

        // Generate HTML
        let html = '';
        // Reorder to start from 6 days ago
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(today.getDate() - i);
            const dayIndex = d.getDay();
            const count = stats[dayIndex];
            // Max height assumption: 10 sessions?
            const height = Math.min(100, Math.max(10, count * 10));
            const color = count > 0 ? 'var(--tomato-red)' : 'var(--surface-border)';

            html += `
                <div class="stat-bar-col" style="display:flex; flex-direction:column; align-items:center; gap:5px; flex:1;">
                    <div class="stat-bar" style="width:8px; height:${height}%; background:${color}; border-radius:4px; transition: height 0.5s;"></div>
                    <span style="font-size:0.7rem; color:var(--text-muted);">${days[dayIndex][0]}</span>
                </div>
            `;
        }

        this.weeklyChart.innerHTML = html;
        this.weeklyChart.style.display = 'flex';
        this.weeklyChart.style.alignItems = 'flex-end';
        this.weeklyChart.style.justifyContent = 'space-between';
        this.weeklyChart.style.height = '60px'; // Fixed height
    }
}

/* =========================================
   Quote Manager
   ========================================= */
class QuoteManager {
    constructor() {
        this.container = document.getElementById('quote-display');
        this.quotes = [
            "Focus on being productive instead of busy.",
            "The secret of getting ahead is getting started.",
            "It always seems impossible until it's done.",
            "Don't watch the clock; do what it does. Keep going.",
            "Success is the sum of small efforts, repeated day in and day out.",
            "The future depends on what you do today.",
            "You don't have to be great to start, but you have to start to be great.",
            "Action is the foundational key to all success.",
            "One day or day one. You decide.",
            "Focus is the key to all success."
        ];
    }

    showRandomQuote() {
        if (!this.container) return;
        const random = this.quotes[Math.floor(Math.random() * this.quotes.length)];
        this.container.style.opacity = 0;
        setTimeout(() => {
            this.container.textContent = `"${random}"`;
            this.container.style.opacity = 0.8;
        }, 500);
    }

    hideQuote() {
        if (this.container) this.container.style.opacity = 0;
    }
}

/* =========================================
   Keyboard Manager
   ========================================= */
class KeyboardManager {
    constructor(timer) {
        this.timer = timer;
        this.setupListeners();
    }

    setupListeners() {
        document.addEventListener('keydown', (e) => {
            // Ignore if typing in input
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    this.timer.toggleTimer();
                    break;
                case 'KeyF':
                    this.timer.toggleFocusMode();
                    break;
                case 'KeyR':
                    this.timer.resetTimer();
                    break;
                case 'KeyM':
                    this.timer.musicManager.toggleState();
                    break;
                case 'Digit1':
                    this.timer.switchMode('pomodoro');
                    break;
                case 'Digit2':
                    this.timer.switchMode('short-break');
                    break;
                case 'Digit3':
                    this.timer.switchMode('long-break');
                    break;
            }
        });
    }
}

/* =========================================
   Main Application
   ========================================= */
class MechanicalTimer {
    constructor() {
        // Defaults
        this.defaultDurations = { 'pomodoro': 25, 'short-break': 5, 'long-break': 15 };

        this.state = {
            currentMode: 'pomodoro',
            timeLeft: 25 * 60,
            isRunning: false,
            // Track Focus Mode
            isFocusMode: false,
            stats: {
                todaySessions: 0,
                totalMinutes: 0,
                lastResetDate: new Date().toDateString(),
                history: []
            },
            settings: {
                autoStartBreaks: false,
                autoStartPomo: false,
                durations: { ...this.defaultDurations },
                musicVolume: 0.5,
                theme: 'default'
            }
        };

        this.storage = new DataPersistence();
        this.audio = new AudioManager();
        this.taskManager = new TaskManager(() => this.saveData());
        this.musicManager = new MusicManager();
        this.statsManager = new StatsManager();
        this.themeManager = new ThemeManager();
        this.quoteManager = new QuoteManager();

        // DOM caching
        this.dial = document.getElementById('dial');
        this.timerStage = document.querySelector('.timer-stage'); // For hue rotation
        this.timeDisplay = document.getElementById('time-display');
        this.toggleBtn = document.getElementById('toggle-btn');
        this.sessionDisplay = document.getElementById('session-count');
        this.totalFocusDisplay = document.getElementById('total-focus');
        this.focusBtn = document.getElementById('focus-mode-btn');

        // Settings Inputs
        this.inputPomo = document.getElementById('setting-pomo');
        this.inputShort = document.getElementById('setting-short');
        this.inputLong = document.getElementById('setting-long');
        this.inputVolume = document.getElementById('setting-volume');

        // Init Keyboard Manager last
        this.keyboardManager = new KeyboardManager(this);

        this.init();
    }

    init() {
        this.renderDial();
        this.loadData();
        this.setupEventListeners();
        this.updateDisplay();
        this.updateRotation();
        this.updateStatsUI();
        this.applySettingsToUI();
        window.app = this;

        // Apply Theme
        if (this.state.settings.theme) {
            this.themeManager.setTheme(this.state.settings.theme);
        }

        // Render Chart
        this.statsManager.render(this.state.stats.history);

        // Init Quote if break
        if (this.state.currentMode !== 'pomodoro') {
            this.quoteManager.showRandomQuote();
        }
    }

    loadData() {
        const saved = this.storage.load();
        if (saved) {
            if (saved.state) {
                const today = new Date().toDateString();
                if (saved.state.stats.lastResetDate !== today) {
                    saved.state.stats.todaySessions = 0;
                    saved.state.stats.totalMinutes = 0;
                    saved.state.stats.lastResetDate = today;
                }

                // Ensure history exists if loading old data
                if (!saved.state.stats.history) saved.state.stats.history = [];

                // Merge loaded state with defaults to handle new keys safely
                this.state = {
                    ...this.state,
                    ...saved.state,
                    settings: {
                        ...this.state.settings,
                        ...saved.state.settings,
                        durations: { ...this.state.settings.durations, ...(saved.state.settings?.durations || {}) }
                    }
                };
                this.state.isRunning = false;
            }
            this.taskManager.restore(saved);
        }

        // Apply Volume
        this.musicManager.setVolume(this.state.settings.musicVolume);

        // Apply Theme
        if (this.state.settings.theme) {
            this.themeManager.setTheme(this.state.settings.theme);
        }

        // Render Chart
        this.statsManager.render(this.state.stats.history);
    }

    saveData() {
        this.storage.save({
            state: this.state,
            tasks: this.taskManager.tasks,
            activeTaskId: this.taskManager.activeTaskId
        });
    }

    setupEventListeners() {
        this.toggleBtn.addEventListener('click', () => this.toggleTimer());
        document.getElementById('reset-btn').addEventListener('click', () => this.resetTimer());

        // Focus Mode Click
        if (this.focusBtn) {
            this.focusBtn.addEventListener('click', () => this.toggleFocusMode());
        }

        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchMode(e.target.dataset.mode));
        });

        document.getElementById('add-task-btn').addEventListener('click', () => {
            const input = document.getElementById('new-task-input');
            const est = document.getElementById('new-task-est');
            this.taskManager.addTask(input.value, est.value);
            input.value = '';
            est.value = 1;
        });

        document.getElementById('clear-tasks-btn').addEventListener('click', () => {
            this.taskManager.clearTasks();
        });

        // Settings Modal
        const modal = document.getElementById('settings-modal');
        document.getElementById('settings-btn').addEventListener('click', () => modal.classList.remove('hidden'));
        document.getElementById('close-modal-btn').addEventListener('click', () => modal.classList.add('hidden'));

        // Settings - Toggles
        //... unchanged ...
        this.inputVolume.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            this.state.settings.musicVolume = val;
            this.musicManager.setVolume(val);
            this.saveData();
        });
    }

    toggleFocusMode() {
        this.state.isFocusMode = !this.state.isFocusMode;
        if (this.state.isFocusMode) {
            document.body.classList.add('focus-mode');
            this.focusBtn.classList.add('active'); // Optional styling
        } else {
            document.body.classList.remove('focus-mode');
            this.focusBtn.classList.remove('active');
        }
    }

    applySettingsToUI() {
        document.getElementById('auto-start-breaks').checked = this.state.settings.autoStartBreaks;
        document.getElementById('auto-start-pomo').checked = this.state.settings.autoStartPomo;

        // Durations
        this.inputPomo.value = this.state.settings.durations['pomodoro'];
        this.inputShort.value = this.state.settings.durations['short-break'];
        this.inputLong.value = this.state.settings.durations['long-break'];

        // Volume
        this.inputVolume.value = this.state.settings.musicVolume;

        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === this.state.currentMode);
        });
    }

    toggleTimer() {
        if (this.state.isRunning) {
            this.pauseTimer();
        } else {
            this.startTimer();
        }
    }

    startTimer() {
        if (this.state.isRunning) return;
        this.state.isRunning = true;
        this.toggleBtn.textContent = 'Pause';
        this.toggleBtn.style.background = 'var(--text-dark)';
        this.dial.classList.add('ticking');
        this.quoteManager.hideQuote(); // Hide quote when working

        this.interval = setInterval(() => {
            if (this.state.timeLeft > 0) {
                this.state.timeLeft--;
                this.updateDisplay();
                this.updateRotation();
                this.updateDynamicColor(); // Hue shift
                if (this.state.timeLeft % 60 === 0) this.saveData();
            } else {
                this.completeSession();
            }
        }, 1000);
    }

    pauseTimer() {
        this.state.isRunning = false;
        clearInterval(this.interval);
        this.toggleBtn.textContent = 'Start';
        this.toggleBtn.style.background = 'var(--tomato-red)';
        this.dial.classList.remove('ticking');
        this.saveData();
    }

    updateDynamicColor() {
        if (this.state.currentMode !== 'pomodoro') {
            this.timerStage.style.filter = 'none';
            return;
        }
        // Green (100deg) -> Red (0deg)
        const total = this.state.settings.durations['pomodoro'] * 60;
        const ratio = this.state.timeLeft / total;
        const hue = Math.floor(ratio * 100);
        // Note: This applies to the whole timer stage (tomato + dial).
        // It subtly shifts the red tomato to be more greenish/orange at start.
        // Red is 0. Green is 120. But tomato is already Red.
        // Hue rotate 120deg on Red makes it Green.
        // Hue rotate 0deg on Red makes it Red.
        this.timerStage.style.filter = `hue-rotate(${hue}deg)`;
    }

    resetTimer() {
        this.pauseTimer();
        // Use dynamic durations
        const minutes = this.state.settings.durations[this.state.currentMode] || this.defaultDurations[this.state.currentMode];
        this.state.timeLeft = minutes * 60;
        this.updateDisplay();
        this.updateRotation();
        this.updateDynamicColor();
        this.timerStage.classList.remove('timer-pop'); // Reset pop
        this.saveData();
    }

    switchMode(mode) {
        this.state.currentMode = mode;
        this.resetTimer();
        this.applySettingsToUI();
        if (mode !== 'pomodoro') {
            this.quoteManager.showRandomQuote();
        } else {
            this.quoteManager.hideQuote();
        }
    }

    completeSession() {
        this.pauseTimer();
        this.audio.playAlarm();

        // Celebration Animation
        this.timerStage.classList.remove('timer-pop');
        void this.timerStage.offsetWidth; // trigger reflow
        this.timerStage.classList.add('timer-pop');

        if (this.state.currentMode === 'pomodoro') {
            const minutesCompleted = this.state.settings.durations['pomodoro'];
            this.state.stats.todaySessions++;
            this.state.stats.totalMinutes += minutesCompleted;

            // Log History
            this.state.stats.history.push({
                timestamp: new Date().toISOString(),
                duration: minutesCompleted,
                taskId: this.taskManager.activeTaskId || null
            });
            // Limit history to 100 entries to prevent bloat
            if (this.state.stats.history.length > 100) this.state.stats.history.shift();

            this.taskManager.incrementActiveTask();
            this.updateStatsUI();
            this.statsManager.render(this.state.stats.history); // Update Chart

            if (this.state.stats.todaySessions % 4 === 0) {
                this.switchMode('long-break');
            } else {
                this.switchMode('short-break');
            }
            if (this.state.settings.autoStartBreaks) setTimeout(() => this.startTimer(), 1500);
        } else {
            this.switchMode('pomodoro');
            if (this.state.settings.autoStartPomo) setTimeout(() => this.startTimer(), 1500);
        }
    }

    updateDisplay() {
        const m = Math.floor(this.state.timeLeft / 60);
        const s = this.state.timeLeft % 60;
        const ts = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        this.timeDisplay.textContent = ts;
        document.title = `${ts} - Pomodoro`;
    }

    updateRotation() {
        // Calculate rotation based on total time for this mode
        // The dial is designed for a 60-minute cycle (6 degrees per minute).
        // If duration > 60, it overlaps. Enforced max 60 in settings.
        // So existing logic works for clock metaphor.
        this.dial.style.transform = `rotate(-${(this.state.timeLeft / 60) * 6}deg)`;
    }

    updateStatsUI() {
        this.sessionDisplay.textContent = `Session ${this.state.stats.todaySessions}`;
        this.totalFocusDisplay.textContent = `${this.state.stats.totalMinutes}m focused`;
    }

    renderDial() {
        const ticks = document.querySelector('.ticks-ring');
        const nums = document.querySelector('.numbers-ring');
        ticks.innerHTML = nums.innerHTML = '';
        for (let i = 0; i < 60; i++) {
            const tic = document.createElement('div');
            tic.className = `tick ${i % 5 === 0 ? 'major' : ''}`;
            tic.style.transform = `rotate(${i * 6}deg)`;
            ticks.appendChild(tic);
            if (i % 5 === 0) {
                const n = document.createElement('div');
                n.className = 'dial-number';
                n.innerText = i;
                n.style.transform = `rotate(${i * 6}deg)`;
                nums.appendChild(n);
            }
        }
    }
}

document.addEventListener('DOMContentLoaded', () => new MechanicalTimer());
