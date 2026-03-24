const socket = io();
const userId = document.body.getAttribute('data-user-id');
const userName = document.body.getAttribute('data-user-name');

// Config and State
let activeChat = null;
let chats = []; // id, name, photo, lastMessage, timestamp

socket.emit('user_online', userId);

// ---------------------------------
// Chat List Logic
// ---------------------------------

// Listen for new messages
socket.on('new_message', (data) => {
    if (activeChat && activeChat.id === data.chatId) {
        appendMessage(data);
        scrollToBottom();
    }
    // Update chat list
    updateChatList(data);
});

// Update online/offline
socket.on('update_user_status', (data) => {
    // If the active chat is this user, update status
    if (activeChat && activeChat.otherUserId === data.userId) {
        document.getElementById('activeChatStatus').textContent = data.status === 'online' ? 'online' : `last seen at ${new Date(data.lastSeen).toLocaleTimeString()}`;
    }
});

function updateChatList(data) {
    // Re-render chat list or update existing item
    console.log('Update chat list with:', data);
    // Real implementation would fetch or use stored chats
}

// ---------------------------------
// Messaging UI
// ---------------------------------
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const messagesArea = document.getElementById('messagesArea');
const emojiBtn = document.getElementById('emojiBtn');
const emojiPicker = document.querySelector('emoji-picker');

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

sendBtn.addEventListener('click', sendMessage);

function sendMessage() {
    const text = messageInput.value.trim();
    if (!text || !activeChat) return;

    const messageData = {
        chatId: activeChat.id,
        senderId: userId,
        text: text,
        timestamp: new Date().toISOString(),
        type: 'text'
    };

    socket.emit('send_message', messageData);
    messageInput.value = '';
    
    // Append to UI immediately (or let socket do it)
}

function appendMessage(data) {
    const isMe = data.senderId === userId;
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${isMe ? 'msg-me' : 'msg-other'}`;
    
    const time = new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    msgDiv.innerHTML = `
        <div class="message-content">
            <span class="message-text">${data.text}</span>
            <span class="message-time">${time} ${isMe ? '<i class="fas fa-check-double read-tick"></i>' : ''}</span>
        </div>
    `;
    
    messagesArea.appendChild(msgDiv);
}

function scrollToBottom() {
    messagesArea.scrollTop = messagesArea.scrollHeight;
}

// Emoji logic
emojiBtn.onclick = () => {
    emojiPicker.style.display = emojiPicker.style.display === 'none' ? 'block' : 'none';
};

emojiPicker.addEventListener('emoji-click', event => {
    messageInput.value += event.detail.unicode;
});

// Mock start chat for now
window.addEventListener('load', () => {
    // Handle opening chats from list
    // Handle profile clicks
    // Handle status viewer
});

// ---------------------------------
// More Features (Groups, Profile, Status etc)
// ---------------------------------

// To be expanded...
