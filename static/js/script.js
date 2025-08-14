// DOM elements
const chatMessages = document.getElementById('chatMessages');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');
const typingIndicator = document.getElementById('typingIndicator');
const statusText = document.getElementById('statusText');
const welcomeTime = document.getElementById('welcomeTime');
const chatbotTrigger = document.getElementById('chatbotTrigger');
const chatbotWindow = document.getElementById('chatbotWindow');
const minimizeBtn = document.getElementById('minimizeBtn');
const closeBtn = document.getElementById('closeBtn');
const userDetailsForm = document.getElementById('userDetailsForm');
const detailsForm = document.getElementById('detailsForm');
const quickActions = document.getElementById('quickActions');
const inputArea = document.getElementById('inputArea');
const userGreeting = document.getElementById('userGreeting');

// State
let isTyping = false;
let isChatOpen = false;
let isMinimized = false;
let messageQueue = [];
let isProcessingQueue = false;
let userDetails = null;
let hasCompletedForm = false;
let conversationId = localStorage.getItem('conversationId') || null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    setWelcomeTime();
    checkConnectionStatus();
    setupEventListeners();
    setupChatbotControls();
    setupAnimations();
    setupUserDetailsForm();
    
    // Auto-open chat after 5 seconds for better UX
    setTimeout(() => {
        if (!isChatOpen) {
            showChatNotification();
        }
    }, 5000);
});

// Setup user details form
function setupUserDetailsForm() {
    detailsForm.addEventListener('submit', function(e) {
        e.preventDefault();
        handleFormSubmission();
    });
    
    // Add real-time validation
    const requiredInputs = detailsForm.querySelectorAll('input[required]');
    requiredInputs.forEach(input => {
        input.addEventListener('input', function() {
            validateInput(this);
        });
        input.addEventListener('blur', function() {
            validateInput(this);
        });
    });
}

// Validate individual input
function validateInput(input) {
    const isValid = input.checkValidity();
    if (isValid) {
        input.classList.remove('invalid');
        input.classList.add('valid');
    } else {
        input.classList.remove('valid');
        input.classList.add('invalid');
    }
}

// Handle form submission
async function handleFormSubmission() {
    const formData = new FormData(detailsForm);
    const userData = {
        name: formData.get('userName'),
        phone: formData.get('userPhone'),
        timestamp: new Date().toISOString()
    };
    
    // Validate required fields
    if (!userData.name || !userData.phone) {
        showFormError('Please fill in all required fields.');
        return;
    }
    
    // Validate phone number format
    if (!isValidPhoneNumber(userData.phone)) {
        showFormError('Please enter a valid phone number.');
        return;
    }
    
    // Show loading state
    const submitBtn = detailsForm.querySelector('.start-chat-btn');
    submitBtn.classList.add('loading');
    submitBtn.innerHTML = '<i class="fas fa-spinner"></i> Processing...';
    
    try {
        // Store user details
        userDetails = userData;
        localStorage.setItem('chatbotUserDetails', JSON.stringify(userData));
        
        // Simulate processing delay for better UX
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Show chat interface
        showChatInterface();
        
        // Send user details to backend (optional)
        await sendUserDetailsToBackend(userData);
        
    } catch (error) {
        console.error('Error processing form:', error);
        showFormError('There was an error processing your request. Please try again.');
        
        // Reset button
        submitBtn.classList.remove('loading');
        submitBtn.innerHTML = '<i class="fas fa-comments"></i> Start Chatting';
    }
}

// Validate phone number
function isValidPhoneNumber(phone) {
    // Basic phone validation - allows various formats
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    return phoneRegex.test(cleanPhone);
}

// Show form error
function showFormError(message) {
    // Remove existing error
    const existingError = document.querySelector('.form-error');
    if (existingError) {
        existingError.remove();
    }
    
    // Create error message
    const errorDiv = document.createElement('div');
    errorDiv.className = 'form-error';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
    `;
    errorDiv.style.cssText = `
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #dc2626;
        padding: 0.75rem 1rem;
        border-radius: 8px;
        margin-top: 1rem;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.9rem;
        animation: slideInDown 0.3s ease;
    `;
    
    detailsForm.appendChild(errorDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.style.animation = 'slideOutUp 0.3s ease';
            setTimeout(() => errorDiv.remove(), 300);
        }
    }, 5000);
}

// Show chat interface
function showChatInterface() {
    hasCompletedForm = true;
    
    // Hide form
    userDetailsForm.style.display = 'none';
    
    // Show chat elements
    chatMessages.style.display = 'block';
    quickActions.style.display = 'flex';
    inputArea.style.display = 'block';
    
    // Update greeting with user's name
    if (userDetails && userDetails.name) {
        userGreeting.textContent = userDetails.name.split(' ')[0]; // Use first name
    }
    
    // Focus on input
    setTimeout(() => {
        messageInput.focus();
        scrollToBottom();
    }, 300);
    
    // Add entrance animation
    chatMessages.style.opacity = '0';
    chatMessages.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
        chatMessages.style.transition = 'all 0.4s ease';
        chatMessages.style.opacity = '1';
        chatMessages.style.transform = 'translateY(0)';
    }, 100);
}

// Send user details to backend (optional)
async function sendUserDetailsToBackend(userData) {
    try {
        // Send user details to backend for storage
        const response = await fetch('/api/user-details', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData)
        });
        
        if (response.ok) {
            const result = await response.json();
            console.log('User details stored successfully:', result);
        } else {
            console.warn('Failed to store user details in backend');
        }
        
    } catch (error) {
        console.error('Error sending user details to backend:', error);
        // Don't block the chat if this fails
    }
}

// Check if user has existing details
function checkExistingUserDetails() {
    const stored = localStorage.getItem('chatbotUserDetails');
    if (stored) {
        try {
            userDetails = JSON.parse(stored);
            hasCompletedForm = true;
            return true;
        } catch (error) {
            localStorage.removeItem('chatbotUserDetails');
        }
    }
    return false;
}

// Set welcome message time
function setWelcomeTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    welcomeTime.textContent = timeString;
}

// Check connection status with retry logic
async function checkConnectionStatus() {
    try {
        const response = await fetch('/health');
        const data = await response.json();
        
        if (data.status === 'healthy' && data.rag_initialized) {
            statusText.textContent = 'Online';
            statusText.style.color = '#10b981';
            addStatusIndicator('connected');
        } else {
            statusText.textContent = 'Initializing...';
            statusText.style.color = '#f59e0b';
            addStatusIndicator('initializing');
        }
    } catch (error) {
        console.error('Health check failed:', error);
        statusText.textContent = 'Offline';
        statusText.style.color = '#ef4444';
        addStatusIndicator('offline');
        
        // Retry after 10 seconds
        setTimeout(checkConnectionStatus, 10000);
    }
}

// Add visual status indicator
function addStatusIndicator(status) {
    const statusDot = document.createElement('div');
    statusDot.className = `status-dot ${status}`;
    statusDot.style.cssText = `
        width: 8px;
        height: 8px;
        border-radius: 50%;
        margin-right: 8px;
        animation: ${status === 'connected' ? 'pulse' : 'blink'} 2s infinite;
    `;
    
    if (status === 'connected') {
        statusDot.style.background = '#10b981';
    } else if (status === 'initializing') {
        statusDot.style.background = '#f59e0b';
    } else {
        statusDot.style.background = '#ef4444';
    }
    
    // Remove existing status dot
    const existingDot = document.querySelector('.status-dot');
    if (existingDot) {
        existingDot.remove();
    }
    
    statusText.parentNode.insertBefore(statusDot, statusText);
}

// Setup chatbot controls with enhanced interactions
function setupChatbotControls() {
    // Chatbot trigger click with haptic feedback
    chatbotTrigger.addEventListener('click', function(e) {
        e.preventDefault();
        if (navigator.vibrate) {
            navigator.vibrate(50);
        }
        toggleChat();
    });
    
    // Minimize button
    minimizeBtn.addEventListener('click', function(e) {
        e.preventDefault();
        if (navigator.vibrate) {
            navigator.vibrate(30);
        }
        toggleMinimize();
    });
    
    // Close button
    closeBtn.addEventListener('click', function(e) {
        e.preventDefault();
        if (navigator.vibrate) {
            navigator.vibrate(30);
        }
        closeChat();
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 'k') {
            e.preventDefault();
            if (!isChatOpen) {
                openChat();
            }
        }
        if (e.key === 'Escape' && isChatOpen) {
            closeChat();
        }
    });
}

// Show chat notification
function showChatNotification() {
    const notification = document.createElement('div');
    notification.className = 'chat-notification';
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-comments"></i>
            <span>Need help? Chat with us!</span>
        </div>
    `;
    notification.style.cssText = `
        position: fixed;
        bottom: 120px;
        right: 40px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 15px;
        box-shadow: 0 10px 30px rgba(102, 126, 234, 0.3);
        z-index: 998;
        animation: slideInRight 0.5s ease;
        cursor: pointer;
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.2);
    `;
    
    notification.addEventListener('click', () => {
        openChat();
        notification.remove();
    });
    
    document.body.appendChild(notification);
    
    // Auto-remove after 8 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOutRight 0.5s ease';
            setTimeout(() => notification.remove(), 500);
        }
    }, 8000);
}

// Toggle chat window with enhanced animations
function toggleChat() {
    if (!isChatOpen) {
        openChat();
    } else {
        closeChat();
    }
}

// Open chat window
function openChat() {
    isChatOpen = true;
    chatbotWindow.classList.add('active');
    chatbotTrigger.style.display = 'none';
    
    // Check if user has completed form
    if (!hasCompletedForm && !checkExistingUserDetails()) {
        // Show form first
        userDetailsForm.style.display = 'flex';
        chatMessages.style.display = 'none';
        quickActions.style.display = 'none';
        inputArea.style.display = 'none';
    } else {
        // Show chat interface
        userDetailsForm.style.display = 'none';
        chatMessages.style.display = 'block';
        quickActions.style.display = 'flex';
        inputArea.style.display = 'block';
        
        // Update greeting
        if (userDetails && userDetails.name) {
            userGreeting.textContent = userDetails.name.split(' ')[0];
        }
        
        // Focus input after animation
        setTimeout(() => {
            messageInput.focus();
            scrollToBottom();
        }, 300);
        
        // Process any queued messages
        processMessageQueue();
    }
}

// Close chat window
function closeChat() {
    isChatOpen = false;
    isMinimized = false;
    chatbotWindow.classList.remove('active', 'minimized');
    chatbotTrigger.style.display = 'block';
    
    // Add bounce effect to trigger
    chatbotTrigger.style.animation = 'bounce 0.6s ease';
    setTimeout(() => {
        chatbotTrigger.style.animation = '';
    }, 600);
}

// Toggle minimize with smooth animation
function toggleMinimize() {
    isMinimized = !isMinimized;
    if (isMinimized) {
        chatbotWindow.classList.add('minimized');
        minimizeBtn.innerHTML = '<i class="fas fa-expand"></i>';
    } else {
        chatbotWindow.classList.remove('minimized');
        minimizeBtn.innerHTML = '<i class="fas fa-minus"></i>';
        setTimeout(() => {
            if (hasCompletedForm) {
                messageInput.focus();
            }
        }, 300);
    }
}

// Setup event listeners with enhanced UX
function setupEventListeners() {
    // Send button click
    sendButton.addEventListener('click', function(e) {
        e.preventDefault();
        if (navigator.vibrate) {
            navigator.vibrate(30);
        }
        sendMessage();
    });
    
    // Enter key press
    messageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    // Input focus with enhanced styling
    messageInput.addEventListener('focus', function() {
        this.style.borderColor = '#667eea';
        this.style.boxShadow = '0 0 0 4px rgba(102, 126, 234, 0.1)';
    });
    
    // Input blur
    messageInput.addEventListener('blur', function() {
        this.style.borderColor = 'rgba(226, 232, 240, 0.8)';
        this.style.boxShadow = 'none';
    });
    
    // Input typing indicator
    let typingTimer;
    messageInput.addEventListener('input', function() {
        clearTimeout(typingTimer);
        if (this.value.trim()) {
            sendButton.style.transform = 'scale(1.05)';
        } else {
            sendButton.style.transform = 'scale(1)';
        }
    });
}

// Enhanced send message function
async function sendMessage() {
    const message = messageInput.value.trim();
    
    if (!message || isTyping) return;
    
    // Add user message to chat
    addMessage(message, 'user');
    
    // Clear input and reset button
    messageInput.value = '';
    sendButton.style.transform = 'scale(1)';
    
    // Show typing indicator
    showTypingIndicator();
    
    try {
        // Send to backend with timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
        
        const response = await fetch('/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                message: message,
                userDetails: userDetails, // Include user details with each message
                conversationId: conversationId
            }),
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        const data = await response.json();
        
        // Hide typing indicator
        hideTypingIndicator();
        
        if (data.status === 'success') {
            if (data.conversationId && data.conversationId !== conversationId) {
                conversationId = data.conversationId;
                localStorage.setItem('conversationId', conversationId);
            }
            // Add bot response to chat
            addMessage(data.response, 'bot');
        } else {
            // Handle error
            addMessage('I apologize, but I encountered an error. Please try again in a moment.', 'bot');
        }
        
    } catch (error) {
        console.error('Error sending message:', error);
        hideTypingIndicator();
        
        if (error.name === 'AbortError') {
            addMessage('I\'m taking longer than usual to respond. Please try again.', 'bot');
        } else {
            addMessage('I\'m having trouble connecting right now. Please check your internet connection and try again.', 'bot');
        }
    }
}

// Enhanced add message function
function addMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const avatarIcon = sender === 'bot' ? 'fas fa-robot' : 'fas fa-user';
    
    messageDiv.innerHTML = `
        <div class="message-avatar">
            <i class="${avatarIcon}"></i>
        </div>
        <div class="message-content">
            <div class="message-text">${escapeHtml(text)}</div>
            <div class="message-time">${timeString}</div>
        </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    
    // Add entrance animation
    messageDiv.style.opacity = '0';
    messageDiv.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
        messageDiv.style.transition = 'all 0.4s ease';
        messageDiv.style.opacity = '1';
        messageDiv.style.transform = 'translateY(0)';
    }, 50);
    
    scrollToBottom();
    
    // Add subtle sound effect (optional)
    if (sender === 'bot') {
        playNotificationSound();
    }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Play subtle notification sound
function playNotificationSound() {
    // Create a subtle notification sound
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

// Enhanced typing indicator
function showTypingIndicator() {
    isTyping = true;
    sendButton.disabled = true;
    sendButton.style.opacity = '0.6';
    typingIndicator.style.display = 'flex';
    scrollToBottom();
}

// Hide typing indicator
function hideTypingIndicator() {
    isTyping = false;
    sendButton.disabled = false;
    sendButton.style.opacity = '1';
    typingIndicator.style.display = 'none';
}

// Enhanced scroll to bottom
function scrollToBottom() {
    setTimeout(() => {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 100);
}

// Enhanced quick message function
function sendQuickMessage(message) {
    if (isTyping) return;
    
    // Add user message to chat
    addMessage(message, 'user');
    
    // Show typing indicator
    showTypingIndicator();
    
    // Send to backend
    fetch('/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
            message: message,
            userDetails: userDetails,
            conversationId: conversationId
        })
    })
    .then(response => response.json())
    .then(data => {
        hideTypingIndicator();
        
        if (data.status === 'success') {
            if (data.conversationId && data.conversationId !== conversationId) {
                conversationId = data.conversationId;
                localStorage.setItem('conversationId', conversationId);
            }
            addMessage(data.response, 'bot');
        } else {
            addMessage('I apologize, but I encountered an error. Please try again.', 'bot');
        }
    })
    .catch(error => {
        console.error('Error sending quick message:', error);
        hideTypingIndicator();
        addMessage('I\'m having trouble connecting right now. Please try again.', 'bot');
    });
}

// Setup animations
function setupAnimations() {
    // Add CSS animations
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOutRight {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
        @keyframes slideInDown {
            from { transform: translateY(-20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
        }
        @keyframes slideOutUp {
            from { transform: translateY(0); opacity: 1; }
            to { transform: translateY(-20px); opacity: 0; }
        }
        @keyframes bounce {
            0%, 20%, 53%, 80%, 100% { transform: translate3d(0,0,0); }
            40%, 43% { transform: translate3d(0,-8px,0); }
            70% { transform: translate3d(0,-4px,0); }
            90% { transform: translate3d(0,-2px,0); }
        }
        @keyframes blink {
            0%, 50% { opacity: 1; }
            51%, 100% { opacity: 0.3; }
        }
    `;
    document.head.appendChild(style);
}

// Process message queue
function processMessageQueue() {
    if (messageQueue.length > 0 && !isProcessingQueue) {
        isProcessingQueue = true;
        const message = messageQueue.shift();
        addMessage(message, 'bot');
        setTimeout(() => {
            isProcessingQueue = false;
            processMessageQueue();
        }, 1000);
    }
}

// Periodic connection check
setInterval(checkConnectionStatus, 60000); // Check every minute

// Handle page visibility change
document.addEventListener('visibilitychange', function() {
    if (!document.hidden && isChatOpen) {
        checkConnectionStatus();
    }
}); 