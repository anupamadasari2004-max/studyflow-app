class StudyPlanner {
    constructor() {
        this.studyGoals = this.loadGoals();
        this.currentFilter = 'all';
        this.currentSort = 'newest';
        this.init();
    }

    init() {
        this.bindEvents();
        this.render();
        this.updateStats();
        this.setDefaultDates();
    }

    bindEvents() {
        // Form submission
        document.getElementById('studyForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createStudyGoal();
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });

        // Sort select
        document.getElementById('sortSelect').addEventListener('change', (e) => {
            this.setSort(e.target.value);
        });

        // Modal events
        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeSessionModal();
        });

        document.getElementById('sessionForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.logStudySession();
        });

        // Close modal when clicking outside
        document.getElementById('sessionModal').addEventListener('click', (e) => {
            if (e.target.id === 'sessionModal') {
                this.closeSessionModal();
            }
        });
    }

    setDefaultDates() {
        const today = new Date().toISOString().split('T')[0];
        const oneWeekLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        document.getElementById('startDate').value = today;
        document.getElementById('dueDate').value = oneWeekLater;
    }

    createStudyGoal() {
        const title = document.getElementById('goalTitle').value.trim();
        if (!title) return;

        const goal = {
            id: Date.now().toString(),
            title: title,
            subject: document.getElementById('goalSubject').value,
            priority: document.getElementById('goalPriority').value,
            startDate: document.getElementById('startDate').value,
            dueDate: document.getElementById('dueDate').value,
            estimatedHours: parseInt(document.getElementById('estimatedHours').value),
            completedHours: 0,
            description: document.getElementById('goalDescription').value.trim(),
            completed: false,
            createdAt: new Date().toISOString(),
            sessions: []
        };

        this.studyGoals.unshift(goal);
        this.saveGoals();
        this.render();
        this.updateStats();

        document.getElementById('studyForm').reset();
        this.setDefaultDates();
        document.getElementById('goalTitle').focus();

        this.showSuccessAnimation();
    }

    deleteStudyGoal(goalId) {
        if (confirm('Are you sure you want to delete this study goal?')) {
            this.studyGoals = this.studyGoals.filter(goal => goal.id !== goalId);
            this.saveGoals();
            this.render();
            this.updateStats();
        }
    }

    toggleGoalCompletion(goalId) {
        const goal = this.studyGoals.find(g => g.id === goalId);
        if (goal) {
            goal.completed = !goal.completed;
            this.saveGoals();
            this.render();
            this.updateStats();

            if (goal.completed && this.isAllGoalsCompleted()) {
                this.showConfetti();
            }
        }
    }

    openSessionModal(goalId) {
        document.getElementById('sessionGoalId').value = goalId;
        document.getElementById('sessionModal').classList.add('show');
        document.getElementById('sessionHours').focus();
    }

    closeSessionModal() {
        document.getElementById('sessionModal').classList.remove('show');
        document.getElementById('sessionForm').reset();
    }

    logStudySession() {
        const goalId = document.getElementById('sessionGoalId').value;
        const hours = parseFloat(document.getElementById('sessionHours').value);
        const notes = document.getElementById('sessionNotes').value.trim();

        const goal = this.studyGoals.find(g => g.id === goalId);
        if (goal) {
            goal.completedHours += hours;
            goal.sessions.unshift({
                date: new Date().toISOString(),
                hours: hours,
                notes: notes
            });

            if (goal.completedHours >= goal.estimatedHours && !goal.completed) {
                goal.completed = true;
            }

            this.saveGoals();
            this.render();
            this.updateStats();
            this.closeSessionModal();

            if (goal.completed && this.isAllGoalsCompleted()) {
                this.showConfetti();
            }
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        this.render();
    }

    setSort(sortType) {
        this.currentSort = sortType;
        this.render();
    }

    getFilteredGoals() {
        let filteredGoals = [...this.studyGoals];

        switch (this.currentFilter) {
            case 'active':
                filteredGoals = filteredGoals.filter(goal => !goal.completed);
                break;
            case 'completed':
                filteredGoals = filteredGoals.filter(goal => goal.completed);
                break;
            case 'overdue':
                const today = new Date().toISOString().split('T')[0];
                filteredGoals = filteredGoals.filter(goal => !goal.completed && goal.dueDate && goal.dueDate < today);
                break;
        }

        switch (this.currentSort) {
            case 'newest':
                filteredGoals.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                break;
            case 'oldest':
                filteredGoals.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                break;
            case 'priority':
                const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
                filteredGoals.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
                break;
            case 'dueDate':
                filteredGoals.sort((a, b) => {
                    if (!a.dueDate && !b.dueDate) return 0;
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                });
                break;
        }

        return filteredGoals;
    }

    render() {
        this.renderGoals();
        this.renderTimeline();
        this.updateProgress();
    }

    renderGoals() {
        const goalsContainer = document.getElementById('goalsContainer');
        const filteredGoals = this.getFilteredGoals();

        if (filteredGoals.length === 0) {
            goalsContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fas fa-graduation-cap"></i></div>
                    <h3>No Study Goals Yet</h3>
                    <p>Create your first study goal to get started!</p>
                    <button class="btn btn-outline" onclick="planner.openSessionModal('')">
                        <i class="fas fa-plus"></i> Create Goal
                    </button>
                </div>
            `;
            return;
        }

        goalsContainer.innerHTML = filteredGoals.map(goal => `
            <div class="goal-item ${goal.completed ? 'completed' : ''}" data-goal-id="${goal.id}">
                <div class="goal-header">
                    <div>
                        <div class="goal-title">${this.escapeHtml(goal.title)}</div>
                        <span class="goal-subject subject-${goal.subject}">
                            ${goal.subject.charAt(0).toUpperCase() + goal.subject.slice(1)}
                        </span>
                    </div>
                    <div class="goal-actions">
                        <button onclick="planner.toggleGoalCompletion('${goal.id}')" class="btn btn-success">
                            <i class="fas fa-check"></i>
                        </button>
                        <button onclick="planner.deleteStudyGoal('${goal.id}')" class="btn btn-danger">
                            <i class="fas fa-trash"></i>
                        </button>
                        <button onclick="planner.openSessionModal('${goal.id}')" class="btn btn-primary">
                            <i class="fas fa-clock"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    // Placeholder methods
    renderTimeline() { /* Implement timeline rendering */ }
    updateProgress() { /* Implement progress bar update */ }
    updateStats() { /* Implement stats update */ }
    saveGoals() { localStorage.setItem('studyGoals', JSON.stringify(this.studyGoals)); }
    loadGoals() { return JSON.parse(localStorage.getItem('studyGoals')) || []; }
    isAllGoalsCompleted() { return this.studyGoals.length > 0 && this.studyGoals.every(g => g.completed); }
    showConfetti() { /* Confetti animation */ }
    showSuccessAnimation() { /* Optional success animation */ }

    // Safe HTML escape
    escapeHtml(text) {
        const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
}

// Initialize app
const planner = new StudyPlanner();

