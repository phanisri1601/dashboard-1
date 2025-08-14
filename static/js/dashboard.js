// Dashboard JavaScript
class Dashboard {
    constructor() {
        this.currentSection = 'overview';
        this.charts = {};
        this.data = {
            users: [],
            conversations: [],
            messages: []
        };
        this.init();
    }

    init() {
        this.setupNavigation();
        this.setupSearch();
        this.loadInitialData();
        this.setupCharts();
    }

    // Navigation Setup
    setupNavigation() {
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.getAttribute('data-section');
                this.showSection(section);
            });
        });
    }

    showSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // Remove active class from all nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });

        // Show selected section
        document.getElementById(sectionName).classList.add('active');
        
        // Add active class to nav item
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');
        
        // Update page title
        document.getElementById('page-title').textContent = this.getPageTitle(sectionName);
        
        this.currentSection = sectionName;
        
        // Load section-specific data
        this.loadSectionData(sectionName);
    }

    getPageTitle(section) {
        const titles = {
            'overview': 'Dashboard Overview',
            'users': 'User Management',
            'conversations': 'Conversation History',
            'analytics': 'Analytics & Insights'
        };
        return titles[section] || 'Dashboard';
    }

    // Search Setup
    setupSearch() {
        const userSearch = document.getElementById('user-search');
        const conversationSearch = document.getElementById('conversation-search');

        if (userSearch) {
            userSearch.addEventListener('input', (e) => {
                this.filterUsers(e.target.value);
            });
        }

        if (conversationSearch) {
            conversationSearch.addEventListener('input', (e) => {
                this.filterConversations(e.target.value);
            });
        }
    }

    // Data Loading
    async loadInitialData() {
        try {
            await Promise.all([
                this.loadUsers(),
                this.loadConversations()
            ]);
            this.updateOverviewStats();
            this.updateRecentActivity();
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    }

    async loadSectionData(section) {
        switch (section) {
            case 'users':
                await this.loadUsers();
                break;
            case 'conversations':
                await this.loadConversations();
                break;
            case 'analytics':
                this.updateAnalytics();
                break;
        }
    }

    // Load Users
    async loadUsers() {
        try {
            const response = await fetch('/api/users');
            const data = await response.json();
            
            if (data.status === 'success') {
                this.data.users = data.users;
                this.renderUsersTable();
            }
        } catch (error) {
            console.error('Error loading users:', error);
        }
    }

    // Load Conversations
    async loadConversations() {
        try {
            const response = await fetch('/api/conversations');
            const data = await response.json();
            
            if (data.status === 'success') {
                this.data.conversations = data.conversations;
                this.renderConversationsGrid();
            }
        } catch (error) {
            console.error('Error loading conversations:', error);
        }
    }

    // Render Users Table
    renderUsersTable() {
        const tbody = document.getElementById('users-table-body');
        if (!tbody) return;

        tbody.innerHTML = '';
        
        this.data.users.forEach(user => {
            const row = document.createElement('tr');
            const summaryText = user.chat_summary || 'No summary available';
            const isExpanded = false;
            
            row.innerHTML = `
                <td>${user.name || 'Unknown'}</td>
                <td>${user.phone || user.id}</td>
                <td>${this.formatTimestamp(user.createdAt || user.timestamp)}</td>
                <td>${this.formatTimestamp(user.updatedAt || user.last_activity)}</td>
                <td class="chat-summary-cell">
                    <div class="chat-summary-text" id="summary-${user.id}">
                        ${summaryText}
                    </div>
                    ${summaryText.length > 100 ? `<button class="expand-summary-btn" onclick="dashboard.toggleSummary('${user.id}')">Show More</button>` : ''}
                </td>
                <td>
                    <button class="action-btn" onclick="dashboard.viewUserDetails('${user.id}')" title="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn secondary" onclick="dashboard.refreshUserSummary('${user.id}')" title="Refresh Summary">
                        <i class="fas fa-sync-alt"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    // Toggle Summary Expand/Collapse
    toggleSummary(userId) {
        const summaryText = document.getElementById(`summary-${userId}`);
        const expandBtn = summaryText.nextElementSibling;
        
        if (summaryText.classList.contains('chat-summary-expanded')) {
            summaryText.classList.remove('chat-summary-expanded');
            expandBtn.textContent = 'Show More';
        } else {
            summaryText.classList.add('chat-summary-expanded');
            expandBtn.textContent = 'Show Less';
        }
    }

    // Refresh User Summary
    async refreshUserSummary(userId) {
        try {
            const refreshBtn = document.querySelector(`#summary-${userId}`).nextElementSibling;
            const originalText = refreshBtn.innerHTML;
            
            refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            refreshBtn.disabled = true;
            
            const response = await fetch(`/api/users/${userId}/summary`);
            const data = await response.json();
            
            if (data.status === 'success') {
                // Update the summary in the data
                const userIndex = this.data.users.findIndex(u => u.id === userId);
                if (userIndex !== -1) {
                    this.data.users[userIndex].chat_summary = data.chat_summary;
                }
                
                // Update the display
                const summaryText = document.getElementById(`summary-${userId}`);
                summaryText.textContent = data.chat_summary;
                
                // Update expand button if needed
                const expandBtn = summaryText.nextElementSibling;
                if (data.chat_summary.length > 100) {
                    expandBtn.style.display = 'inline-block';
                    expandBtn.textContent = 'Show More';
                } else {
                    expandBtn.style.display = 'none';
                }
                
                // Remove expanded class
                summaryText.classList.remove('chat-summary-expanded');
                
                // Show success message
                this.showNotification('Summary refreshed successfully!', 'success');
            } else {
                this.showNotification('Failed to refresh summary', 'error');
            }
        } catch (error) {
            console.error('Error refreshing summary:', error);
            this.showNotification('Error refreshing summary', 'error');
        } finally {
            const refreshBtn = document.querySelector(`#summary-${userId}`).nextElementSibling;
            refreshBtn.innerHTML = originalText;
            refreshBtn.disabled = false;
        }
    }

    // Show Notification
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
        `;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Show notification
        setTimeout(() => notification.classList.add('show'), 100);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Render Conversations Grid
    renderConversationsGrid() {
        const grid = document.getElementById('conversations-grid');
        if (!grid) return;

        grid.innerHTML = '';
        
        this.data.conversations.forEach(conv => {
            const card = document.createElement('div');
            card.className = 'conversation-card';
            card.onclick = () => this.viewConversation(conv.id);
            
            card.innerHTML = `
                <div class="conversation-header">
                    <div class="conversation-user">${conv.userName || 'Unknown User'}</div>
                    <div class="conversation-time">${this.formatTimestamp(conv.lastActivity)}</div>
                </div>
                <div class="conversation-preview">
                    Conversation ID: ${conv.id}
                </div>
            `;
            
            grid.appendChild(card);
        });
    }

    // View Conversation Details
    async viewConversation(conversationId) {
        try {
            const response = await fetch(`/api/conversations/${conversationId}/messages`);
            const data = await response.json();
            
            if (data.status === 'success') {
                this.showConversationModal(conversationId, data.messages);
            }
        } catch (error) {
            console.error('Error loading conversation:', error);
        }
    }

    // Show Conversation Modal
    showConversationModal(conversationId, messages) {
        const modal = document.getElementById('conversation-modal');
        const modalMessages = document.getElementById('modal-messages');
        
        // Find conversation info
        const conversation = this.data.conversations.find(c => c.id === conversationId);
        
        if (conversation) {
            document.getElementById('modal-user-name').textContent = conversation.userName || 'Unknown';
            document.getElementById('modal-user-phone').textContent = conversation.userPhone || 'N/A';
            document.getElementById('modal-conversation-time').textContent = this.formatTimestamp(conversation.lastActivity);
        }
        
        // Render messages
        modalMessages.innerHTML = '';
        messages.forEach(message => {
            const messageDiv = document.createElement('div');
            messageDiv.className = 'message-item';
            
            const avatarClass = message.sender === 'user' ? 'user' : 'bot';
            const avatarIcon = message.sender === 'user' ? 'fas fa-user' : 'fas fa-robot';
            
            messageDiv.innerHTML = `
                <div class="message-avatar ${avatarClass}">
                    <i class="${avatarIcon}"></i>
                </div>
                <div class="message-content">
                    <div class="message-sender">${message.sender === 'user' ? 'User' : 'Bot'}</div>
                    <div class="message-text">${message.text}</div>
                    <div class="message-time">${this.formatTimestamp(message.timestamp)}</div>
                </div>
            `;
            
            modalMessages.appendChild(messageDiv);
        });
        
        modal.classList.add('active');
    }

    // Close Modal
    closeModal() {
        document.getElementById('conversation-modal').classList.remove('active');
    }

    // Update Overview Stats
    updateOverviewStats() {
        document.getElementById('total-users').textContent = this.data.users.length;
        document.getElementById('total-conversations').textContent = this.data.conversations.length;
        
        // Calculate total messages
        let totalMessages = 0;
        this.data.conversations.forEach(conv => {
            // This is a rough estimate - in a real app you'd want to store message count
            totalMessages += 10; // Assuming average 10 messages per conversation
        });
        document.getElementById('total-messages').textContent = totalMessages;
        
        // Calculate active today
        const today = new Date();
        const activeToday = this.data.users.filter(user => {
            const lastActive = new Date(user.updatedAt || user.last_activity);
            return lastActive.toDateString() === today.toDateString();
        }).length;
        document.getElementById('active-today').textContent = activeToday;
    }

    // Update Recent Activity
    updateRecentActivity() {
        const activityList = document.getElementById('recent-activity-list');
        if (!activityList) return;

        activityList.innerHTML = '';
        
        // Combine recent users and conversations
        const recentItems = [
            ...this.data.users.slice(0, 3).map(user => ({
                type: 'user',
                title: `New user registered: ${user.name}`,
                time: user.createdAt || user.timestamp,
                icon: 'fas fa-user-plus'
            })),
            ...this.data.conversations.slice(0, 3).map(conv => ({
                type: 'conversation',
                title: `New conversation started by ${conv.userName || 'Unknown'}`,
                time: conv.lastActivity,
                icon: 'fas fa-comments'
            }))
        ];

        // Sort by time and take top 5
        recentItems.sort((a, b) => new Date(b.time) - new Date(a.time));
        
        recentItems.slice(0, 5).forEach(item => {
            const activityDiv = document.createElement('div');
            activityDiv.className = 'activity-item';
            
            activityDiv.innerHTML = `
                <div class="activity-icon">
                    <i class="${item.icon}"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">${item.title}</div>
                    <div class="activity-time">${this.formatTimestamp(item.time)}</div>
                </div>
            `;
            
            activityList.appendChild(activityDiv);
        });
    }

    // Setup Charts
    setupCharts() {
        this.setupUserGrowthChart();
        this.setupMessageActivityChart();
        this.setupPeakHoursChart();
        this.setupEngagementChart();
        this.setupResponseTimeChart();
    }

    setupUserGrowthChart() {
        const ctx = document.getElementById('userGrowthChart');
        if (!ctx) return;

        this.charts.userGrowth = new Chart(ctx, {
            type: 'line',
            data: {
                labels: this.getLast7Days(),
                datasets: [{
                    label: 'New Users',
                    data: this.generateUserGrowthData(),
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    tension: 0.4,
                    fill: true,
                    borderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        ticks: { 
                            color: '#a0a0a0',
                            font: { size: 10 }
                        },
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }
                    },
                    y: {
                        ticks: { 
                            color: '#a0a0a0',
                            font: { size: 10 }
                        },
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }
                    }
                },
                elements: {
                    point: {
                        hoverBackgroundColor: '#667eea'
                    }
                }
            }
        });
    }

    setupMessageActivityChart() {
        const ctx = document.getElementById('messageActivityChart');
        if (!ctx) return;

        this.charts.messageActivity = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: this.getLast7Days(),
                datasets: [{
                    label: 'Messages',
                    data: this.generateMessageActivityData(),
                    backgroundColor: 'rgba(102, 126, 234, 0.8)',
                    borderColor: '#667eea',
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        ticks: { 
                            color: '#a0a0a0',
                            font: { size: 10 }
                        },
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }
                    },
                    y: {
                        ticks: { 
                            color: '#a0a0a0',
                            font: { size: 10 }
                        },
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }
                    }
                }
            }
        });
    }

    setupPeakHoursChart() {
        const ctx = document.getElementById('peakHoursChart');
        if (!ctx) return;

        this.charts.peakHours = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Morning', 'Afternoon', 'Evening', 'Night'],
                datasets: [{
                    data: [30, 40, 20, 10],
                    backgroundColor: [
                        '#667eea',
                        '#764ba2',
                        '#f093fb',
                        '#f5576c'
                    ],
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { 
                            color: '#ffffff',
                            font: { size: 10 },
                            padding: 15,
                            usePointStyle: true
                        }
                    }
                },
                cutout: '60%'
            }
        });
    }

    setupEngagementChart() {
        const ctx = document.getElementById('engagementChart');
        if (!ctx) return;

        this.charts.engagement = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: ['Response Rate', 'Session Duration', 'Message Count', 'User Satisfaction', 'Return Rate'],
                datasets: [{
                    label: 'Current Month',
                    data: [85, 70, 90, 75, 60],
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.2)',
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    r: {
                        beginAtZero: true,
                        max: 100,
                        ticks: { 
                            color: '#a0a0a0',
                            font: { size: 9 },
                            stepSize: 20
                        },
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        pointLabels: { 
                            color: '#ffffff',
                            font: { size: 9 }
                        }
                    }
                }
            }
        });
    }

    setupResponseTimeChart() {
        const ctx = document.getElementById('responseTimeChart');
        if (!ctx) return;

        this.charts.responseTime = new Chart(ctx, {
            type: 'line',
            data: {
                labels: this.getLast7Days(),
                datasets: [{
                    label: 'Avg Response Time (seconds)',
                    data: [2.1, 1.8, 2.3, 1.9, 2.0, 1.7, 1.8],
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4,
                    fill: true,
                    borderWidth: 2,
                    pointRadius: 3,
                    pointHoverRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        ticks: { 
                            color: '#a0a0a0',
                            font: { size: 10 }
                        },
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }
                    },
                    y: {
                        ticks: { 
                            color: '#a0a0a0',
                            font: { size: 10 },
                            callback: function(value) {
                                return value + 's';
                            }
                        },
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }
                    }
                },
                elements: {
                    point: {
                        hoverBackgroundColor: '#10b981'
                    }
                }
            }
        });
    }

    // Update Analytics
    updateAnalytics() {
        this.updateTopicsList();
        // Charts are already set up and will show sample data
    }

    updateTopicsList() {
        const topicsList = document.getElementById('topics-list');
        if (!topicsList) return;

        const topics = [
            { name: 'Services Inquiry', count: 45 },
            { name: 'Pricing Questions', count: 32 },
            { name: 'Technical Support', count: 28 },
            { name: 'General Information', count: 25 }
        ];

        topicsList.innerHTML = '';
        topics.forEach(topic => {
            const topicDiv = document.createElement('div');
            topicDiv.className = 'topic-item';
            
            topicDiv.innerHTML = `
                <span class="topic-name">${topic.name}</span>
                <span class="topic-count">${topic.count}</span>
            `;
            
            topicsList.appendChild(topicDiv);
        });
    }

    // Filter Functions
    filterUsers(searchTerm) {
        const filteredUsers = this.data.users.filter(user => 
            user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.phone?.includes(searchTerm)
        );
        this.renderFilteredUsers(filteredUsers);
    }

    filterConversations(searchTerm) {
        const filteredConversations = this.data.conversations.filter(conv => 
            conv.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            conv.id.includes(searchTerm)
        );
        this.renderFilteredConversations(filteredConversations);
    }

    renderFilteredUsers(users) {
        const tbody = document.getElementById('users-table-body');
        if (!tbody) return;

        tbody.innerHTML = '';
        users.forEach(user => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${user.name || 'Unknown'}</td>
                <td>${user.phone || user.id}</td>
                <td>${this.formatTimestamp(user.createdAt || user.timestamp)}</td>
                <td>${this.formatTimestamp(user.updatedAt || user.last_activity)}</td>
                <td class="chat-summary-cell">
                    <div class="chat-summary-text" id="summary-${user.id}">
                        ${user.chat_summary || 'No summary available'}
                    </div>
                    ${user.chat_summary?.length > 100 ? `<button class="expand-summary-btn" onclick="dashboard.toggleSummary('${user.id}')">Show More</button>` : ''}
                </td>
                <td>
                    <button class="action-btn" onclick="dashboard.viewUserDetails('${user.id}')" title="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn secondary" onclick="dashboard.refreshUserSummary('${user.id}')" title="Refresh Summary">
                        <i class="fas fa-sync-alt"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    renderFilteredConversations(conversations) {
        const grid = document.getElementById('conversations-grid');
        if (!grid) return;

        grid.innerHTML = '';
        conversations.forEach(conv => {
            const card = document.createElement('div');
            card.className = 'conversation-card';
            card.onclick = () => this.viewConversation(conv.id);
            
            card.innerHTML = `
                <div class="conversation-header">
                    <div class="conversation-user">${conv.userName || 'Unknown User'}</div>
                    <div class="conversation-time">${this.formatTimestamp(conv.lastActivity)}</div>
                </div>
                <div class="conversation-preview">
                    Conversation ID: ${conv.id}
                </div>
            `;
            
            grid.appendChild(card);
        });
    }

    // Utility Functions
    formatTimestamp(timestamp) {
        if (!timestamp) return 'N/A';
        
        const date = new Date(timestamp);
        const now = new Date();
        const diffInHours = (now - date) / (1000 * 60 * 60);
        
        if (diffInHours < 1) {
            return 'Just now';
        } else if (diffInHours < 24) {
            return `${Math.floor(diffInHours)} hours ago`;
        } else if (diffInHours < 168) {
            return `${Math.floor(diffInHours / 24)} days ago`;
        } else {
            return date.toLocaleDateString();
        }
    }

    getLast7Days() {
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            days.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        }
        return days;
    }

    generateUserGrowthData() {
        // Generate sample data - in real app this would come from analytics
        return [5, 8, 12, 15, 18, 22, 25];
    }

    generateMessageActivityData() {
        // Generate sample data - in real app this would come from analytics
        return [45, 52, 48, 61, 55, 67, 58];
    }

    // Refresh Data
    async refreshData() {
        const refreshBtn = document.querySelector('.refresh-btn');
        refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing...';
        refreshBtn.disabled = true;

        try {
            await this.loadInitialData();
            this.updateOverviewStats();
            this.updateRecentActivity();
        } catch (error) {
            console.error('Error refreshing data:', error);
        } finally {
            refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh';
            refreshBtn.disabled = false;
        }
    }
}

// Initialize Dashboard
let dashboard;

document.addEventListener('DOMContentLoaded', function() {
    dashboard = new Dashboard();
});

// Global Functions
function refreshData() {
    dashboard.refreshData();
}

function closeModal() {
    dashboard.closeModal();
}

// Close modal when clicking outside
document.addEventListener('click', function(e) {
    const modal = document.getElementById('conversation-modal');
    if (e.target === modal) {
        closeModal();
    }
});

// Close modal with Escape key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeModal();
    }
}); 