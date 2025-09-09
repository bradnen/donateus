// DonateUs - JavaScript Functionality
class DonateUs {
    constructor() {
        this.users = JSON.parse(localStorage.getItem('donateus_users') || '[]');
        this.goals = JSON.parse(localStorage.getItem('donateus_goals') || '[]');
        this.donations = JSON.parse(localStorage.getItem('donateus_donations') || '[]');
        this.currentUser = JSON.parse(localStorage.getItem('donateus_current_user') || 'null');
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadInitialData();
        this.renderGoals();
        this.renderDonationFeed();
        this.renderLeaderboard();
        this.updateStats();
    }

    setupEventListeners() {
        // Navigation
        document.getElementById('navToggle').addEventListener('click', () => {
            document.querySelector('.nav-menu').classList.toggle('active');
        });

        // Modal handlers
        this.setupModalHandlers();

        // Form handlers
        this.setupFormHandlers();

        // Quick amount buttons
        this.setupQuickAmountButtons();

        // Smooth scrolling for navigation
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                e.preventDefault();
                const target = document.querySelector(anchor.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            });
        });
    }

    setupModalHandlers() {
        const modals = ['profileModal', 'goalModal', 'donationModal'];
        const triggers = {
            'createProfileBtn': 'profileModal',
            'createGoalBtn': 'goalModal',
            'browseGoalsBtn': () => {
                document.getElementById('goals').scrollIntoView({ behavior: 'smooth' });
            }
        };

        // Modal triggers
        Object.entries(triggers).forEach(([triggerId, modalId]) => {
            const trigger = document.getElementById(triggerId);
            if (trigger) {
                trigger.addEventListener('click', () => {
                    if (typeof modalId === 'function') {
                        modalId();
                    } else {
                        this.openModal(modalId);
                    }
                });
            }
        });

        // Close modals
        modals.forEach(modalId => {
            const modal = document.getElementById(modalId);
            const closeBtn = modal.querySelector('.close');
            
            closeBtn.addEventListener('click', () => this.closeModal(modalId));
            
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modalId);
                }
            });
        });

        // Avatar selection
        document.querySelectorAll('.avatar-option').forEach(option => {
            option.addEventListener('click', () => {
                document.querySelectorAll('.avatar-option').forEach(o => o.classList.remove('selected'));
                option.classList.add('selected');
            });
        });
    }

    setupFormHandlers() {
        // Profile form
        document.getElementById('profileForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createProfile(e.target);
        });

        // Goal form
        document.getElementById('goalForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createGoal(e.target);
        });

        // Donation form
        document.getElementById('donationForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.makeDonation(e.target);
        });
    }

    setupQuickAmountButtons() {
        document.querySelectorAll('.quick-amount').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.quick-amount').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                document.getElementById('donationAmount').value = btn.dataset.amount;
            });
        });
    }

    openModal(modalId) {
        document.getElementById(modalId).style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    closeModal(modalId) {
        document.getElementById(modalId).style.display = 'none';
        document.body.style.overflow = 'auto';
        
        // Reset forms
        const form = document.querySelector(`#${modalId} form`);
        if (form) form.reset();
        
        // Reset selections
        document.querySelectorAll('.avatar-option.selected, .quick-amount.selected')
            .forEach(el => el.classList.remove('selected'));
    }

    createProfile(form) {
        const formData = new FormData(form);
        const selectedAvatar = document.querySelector('.avatar-option.selected');
        
        if (!selectedAvatar) {
            alert('Please select an avatar!');
            return;
        }

        const user = {
            id: Date.now(),
            username: formData.get('username'),
            avatar: selectedAvatar.dataset.avatar,
            bio: formData.get('bio'),
            totalDonated: 0,
            joinDate: new Date().toISOString()
        };

        this.users.push(user);
        this.currentUser = user;
        this.saveToStorage();
        
        this.closeModal('profileModal');
        this.showSuccessMessage('Profile created successfully! 🎉');
        this.updateNavigation();
    }

    createGoal(form) {
        if (!this.currentUser) {
            alert('Please create a profile first!');
            this.openModal('profileModal');
            return;
        }

        const formData = new FormData(form);
        const goal = {
            id: Date.now(),
            title: formData.get('goalTitle'),
            description: formData.get('goalDescription'),
            targetAmount: parseFloat(formData.get('targetAmount')),
            currentAmount: 0,
            category: formData.get('goalCategory'),
            creatorId: this.currentUser.id,
            creatorName: this.currentUser.username,
            creatorAvatar: this.currentUser.avatar,
            createdDate: new Date().toISOString(),
            isCompleted: false
        };

        this.goals.push(goal);
        this.saveToStorage();
        
        this.closeModal('goalModal');
        this.showSuccessMessage('Goal created successfully! 🎯');
        this.renderGoals();
    }

    makeDonation(form) {
        const formData = new FormData(form);
        const goalId = parseInt(form.dataset.goalId);
        const goal = this.goals.find(g => g.id === goalId);
        
        if (!goal) return;

        const donation = {
            id: Date.now(),
            goalId: goalId,
            goalTitle: goal.title,
            donorName: formData.get('donorName'),
            amount: parseFloat(formData.get('donationAmount')),
            message: formData.get('donationMessage'),
            timestamp: new Date().toISOString()
        };

        // Update goal amount
        goal.currentAmount += donation.amount;
        if (goal.currentAmount >= goal.targetAmount) {
            goal.isCompleted = true;
        }

        // Update donor leaderboard
        const existingDonor = this.users.find(u => u.username === donation.donorName);
        if (existingDonor) {
            existingDonor.totalDonated += donation.amount;
        }

        this.donations.unshift(donation);
        this.saveToStorage();
        
        this.closeModal('donationModal');
        this.showSuccessMessage(`Thank you for your donation of $${donation.amount}! ❤️`);
        
        this.renderGoals();
        this.renderDonationFeed();
        this.renderLeaderboard();
        this.updateStats();
    }

    openDonationModal(goalId) {
        const goal = this.goals.find(g => g.id === goalId);
        if (!goal) return;

        const modalContent = document.getElementById('donationGoalInfo');
        modalContent.innerHTML = `
            <div class="goal-card" style="margin-bottom: 2rem;">
                <div class="goal-header">
                    <div>
                        <h3 class="goal-title">${goal.title}</h3>
                        <p class="goal-creator">by ${goal.creatorAvatar} ${goal.creatorName}</p>
                    </div>
                    <div class="goal-category">${this.getCategoryEmoji(goal.category)}</div>
                </div>
                <div class="goal-progress">
                    <div class="progress-info">
                        <span class="current-amount">$${goal.currentAmount.toFixed(2)}</span>
                        <span class="target-amount">$${goal.targetAmount.toFixed(2)}</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${(goal.currentAmount / goal.targetAmount * 100).toFixed(1)}%"></div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('donationForm').dataset.goalId = goalId;
        this.openModal('donationModal');
    }

    getCategoryEmoji(category) {
        const emojis = {
            education: '🎓',
            hobby: '🎨',
            technology: '💻',
            sports: '⚽',
            music: '🎵',
            gaming: '🎮',
            other: '🌟'
        };
        return emojis[category] || '🌟';
    }

    renderGoals() {
        const container = document.getElementById('goalsGrid');
        const sortedGoals = [...this.goals].sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate));
        
        container.innerHTML = sortedGoals.map(goal => `
            <div class="goal-card ${goal.isCompleted ? 'completed' : ''}">
                <div class="goal-header">
                    <div>
                        <h3 class="goal-title">${goal.title}</h3>
                        <p class="goal-creator">by ${goal.creatorAvatar} ${goal.creatorName}</p>
                    </div>
                    <div class="goal-category">${this.getCategoryEmoji(goal.category)}</div>
                </div>
                <p class="goal-description">${goal.description}</p>
                <div class="goal-progress">
                    <div class="progress-info">
                        <span class="current-amount">$${goal.currentAmount.toFixed(2)}</span>
                        <span class="target-amount">$${goal.targetAmount.toFixed(2)}</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${Math.min(goal.currentAmount / goal.targetAmount * 100, 100).toFixed(1)}%"></div>
                    </div>
                    <div class="progress-percentage">${Math.min(goal.currentAmount / goal.targetAmount * 100, 100).toFixed(1)}% funded</div>
                </div>
                <div class="goal-actions">
                    <button class="btn btn-primary" onclick="app.openDonationModal(${goal.id})" ${goal.isCompleted ? 'disabled' : ''}>
                        <i class="fas fa-heart"></i> ${goal.isCompleted ? 'Goal Completed!' : 'Donate Now'}
                    </button>
                    <button class="btn btn-secondary" onclick="app.shareGoal(${goal.id})">
                        <i class="fas fa-share"></i> Share
                    </button>
                </div>
            </div>
        `).join('');
    }

    renderDonationFeed() {
        const container = document.getElementById('donationFeed');
        const recentDonations = this.donations.slice(0, 10);
        
        if (recentDonations.length === 0) {
            container.innerHTML = `
                <div class="text-center" style="padding: 2rem; color: #666;">
                    <i class="fas fa-heart" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i>
                    <p>No donations yet. Be the first to make a difference! 💝</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = recentDonations.map(donation => `
            <div class="donation-item">
                <div class="donation-header">
                    <span class="donor-name">${donation.donorName}</span>
                    <span class="donation-amount">$${donation.amount.toFixed(2)}</span>
                </div>
                <div class="donation-goal">donated to "${donation.goalTitle}"</div>
                ${donation.message ? `<div class="donation-message">"${donation.message}"</div>` : ''}
                <div class="donation-time">${this.formatTimeAgo(donation.timestamp)}</div>
            </div>
        `).join('');
    }

    renderLeaderboard() {
        const container = document.getElementById('leaderboardList');
        const topDonors = [...this.users]
            .filter(user => user.totalDonated > 0)
            .sort((a, b) => b.totalDonated - a.totalDonated)
            .slice(0, 10);
        
        if (topDonors.length === 0) {
            container.innerHTML = `
                <div class="text-center" style="padding: 2rem; color: #666;">
                    <i class="fas fa-trophy" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i>
                    <p>No donations yet. Start donating to appear on the leaderboard! 🏆</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = topDonors.map((donor, index) => `
            <div class="leaderboard-item">
                <div class="rank ${index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : ''}">#${index + 1}</div>
                <div class="donor-info">
                    <div class="donor-name-board">${donor.avatar} ${donor.username}</div>
                    <div class="total-donated">$${donor.totalDonated.toFixed(2)} donated</div>
                </div>
            </div>
        `).join('');
    }

    updateStats() {
        const totalRaised = this.donations.reduce((sum, donation) => sum + donation.amount, 0);
        const goalsCompleted = this.goals.filter(goal => goal.isCompleted).length;
        const activeDonors = new Set(this.donations.map(d => d.donorName)).size;

        document.getElementById('totalRaised').textContent = `$${totalRaised.toLocaleString()}`;
        document.getElementById('goalsCompleted').textContent = goalsCompleted;
        document.getElementById('activeDonors').textContent = activeDonors;
    }

    formatTimeAgo(timestamp) {
        const now = new Date();
        const time = new Date(timestamp);
        const diffInMinutes = Math.floor((now - time) / (1000 * 60));
        
        if (diffInMinutes < 1) return 'Just now';
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
        return `${Math.floor(diffInMinutes / 1440)}d ago`;
    }

    shareGoal(goalId) {
        const goal = this.goals.find(g => g.id === goalId);
        if (!goal) return;

        const shareText = `Check out this goal: "${goal.title}" - Help ${goal.creatorName} reach their target of $${goal.targetAmount}!`;
        
        if (navigator.share) {
            navigator.share({
                title: `DonateUs - ${goal.title}`,
                text: shareText,
                url: window.location.href
            });
        } else {
            navigator.clipboard.writeText(`${shareText} ${window.location.href}`);
            this.showSuccessMessage('Goal link copied to clipboard! 📋');
        }
    }

    showSuccessMessage(message) {
        const existingMessage = document.querySelector('.success-message');
        if (existingMessage) {
            existingMessage.remove();
        }

        const messageElement = document.createElement('div');
        messageElement.className = 'success-message';
        messageElement.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`;
        
        document.body.appendChild(messageElement);
        
        setTimeout(() => {
            if (messageElement && messageElement.parentNode) {
                messageElement.remove();
            }
        }, 5000);
    }

    updateNavigation() {
        const createProfileBtn = document.getElementById('createProfileBtn');
        if (this.currentUser) {
            createProfileBtn.textContent = `${this.currentUser.avatar} ${this.currentUser.username}`;
            createProfileBtn.onclick = () => this.showUserProfile();
        }
    }

    showUserProfile() {
        const userGoals = this.goals.filter(g => g.creatorId === this.currentUser.id);
        const userDonations = this.donations.filter(d => d.donorName === this.currentUser.username);
        
        alert(`Profile: ${this.currentUser.username}\nGoals Created: ${userGoals.length}\nTotal Donated: $${this.currentUser.totalDonated.toFixed(2)}`);
    }

    loadInitialData() {
        // Load sample data if storage is empty
        if (this.goals.length === 0) {
            this.loadSampleData();
        }
    }

    loadSampleData() {
        const sampleUsers = [
            { id: 1, username: 'GamerGirl23', avatar: '🎮', bio: 'Love gaming and helping others!', totalDonated: 250, joinDate: new Date(Date.now() - 86400000 * 30).toISOString() },
            { id: 2, username: 'ArtisticMind', avatar: '🎨', bio: 'Creative soul seeking support', totalDonated: 180, joinDate: new Date(Date.now() - 86400000 * 25).toISOString() },
            { id: 3, username: 'TechWizard', avatar: '💻', bio: 'Building the future one project at a time', totalDonated: 320, joinDate: new Date(Date.now() - 86400000 * 20).toISOString() }
        ];

        const sampleGoals = [
            {
                id: 1,
                title: 'New Gaming Setup for Streaming',
                description: 'I want to start streaming to inspire other young gamers! Need help getting a better setup.',
                targetAmount: 1200,
                currentAmount: 750,
                category: 'gaming',
                creatorId: 1,
                creatorName: 'GamerGirl23',
                creatorAvatar: '🎮',
                createdDate: new Date(Date.now() - 86400000 * 15).toISOString(),
                isCompleted: false
            },
            {
                id: 2,
                title: 'Art Supplies for School Project',
                description: 'Working on my final art project for graduation. Need professional supplies to make it amazing!',
                targetAmount: 300,
                currentAmount: 180,
                category: 'education',
                creatorId: 2,
                creatorName: 'ArtisticMind',
                creatorAvatar: '🎨',
                createdDate: new Date(Date.now() - 86400000 * 10).toISOString(),
                isCompleted: false
            },
            {
                id: 3,
                title: 'Coding Bootcamp Tuition',
                description: 'Want to learn web development to build amazing apps that help people!',
                targetAmount: 800,
                currentAmount: 800,
                category: 'education',
                creatorId: 3,
                creatorName: 'TechWizard',
                creatorAvatar: '💻',
                createdDate: new Date(Date.now() - 86400000 * 5).toISOString(),
                isCompleted: true
            }
        ];

        const sampleDonations = [
            { id: 1, goalId: 1, goalTitle: 'New Gaming Setup for Streaming', donorName: 'ArtisticMind', amount: 50, message: 'You got this! Can\'t wait to watch your streams!', timestamp: new Date(Date.now() - 3600000).toISOString() },
            { id: 2, goalId: 2, goalTitle: 'Art Supplies for School Project', donorName: 'TechWizard', amount: 25, message: 'Art is so important! Good luck with your project!', timestamp: new Date(Date.now() - 7200000).toISOString() },
            { id: 3, goalId: 1, goalTitle: 'New Gaming Setup for Streaming', donorName: 'TechWizard', amount: 100, message: 'Gaming and tech go hand in hand!', timestamp: new Date(Date.now() - 10800000).toISOString() },
            { id: 4, goalId: 3, goalTitle: 'Coding Bootcamp Tuition', donorName: 'GamerGirl23', amount: 200, message: 'The world needs more developers!', timestamp: new Date(Date.now() - 14400000).toISOString() },
            { id: 5, goalId: 2, goalTitle: 'Art Supplies for School Project', donorName: 'GamerGirl23', amount: 30, message: 'Create something beautiful!', timestamp: new Date(Date.now() - 18000000).toISOString() }
        ];

        this.users = sampleUsers;
        this.goals = sampleGoals;
        this.donations = sampleDonations;
        this.saveToStorage();
    }

    saveToStorage() {
        localStorage.setItem('donateus_users', JSON.stringify(this.users));
        localStorage.setItem('donateus_goals', JSON.stringify(this.goals));
        localStorage.setItem('donateus_donations', JSON.stringify(this.donations));
        localStorage.setItem('donateus_current_user', JSON.stringify(this.currentUser));
    }
}

// Initialize the app when the page loads
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new DonateUs();
});