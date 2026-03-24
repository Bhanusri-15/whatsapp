// Mobile App Initialization Logic
const socket = io();

// State
let currentTab = 'chats';

// DOM Elements
const viewport = document.getElementById('app-viewport');
const navItems = document.querySelectorAll('.nav-item');
const pages = document.querySelectorAll('.view-page');
const menuBtn = document.getElementById('menuBtn');
const headerDropdown = document.getElementById('headerDropdown');
const conversationScreen = document.getElementById('conversation-screen');
const backBtn = document.getElementById('backToChats');
const mobMsgInput = document.getElementById('mobMsgInput');
const mobSendBtn = document.getElementById('mobSendBtn');
const micIconMob = document.getElementById('micIconMob');
const sendIconMob = document.getElementById('sendIconMob');
const convMessages = document.getElementById('convMessages');

// Add Status Logic
const addStatusBtn = document.querySelector('.add-status');
if (addStatusBtn) {
    addStatusBtn.onclick = () => {
        const fileContent = prompt("Enter Image URL for Status (Demo):", "https://i.pravatar.cc/300?u=status");
        if (fileContent && userId) {
            const statusData = {
                userId,
                userName: "Me", // Real app pulls from user state
                userAvatar: "https://i.pravatar.cc/150?u=me",
                imageUrl: fileContent,
                caption: prompt("Enter Status caption:", "What's up!")
            };
            socket.emit('upload_status', statusData);
            alert("Status Uploaded! Check Updates tab.");
        }
    };
}

let activeChatId = null;

// Initial Tab Setup
document.addEventListener('DOMContentLoaded', () => {
    switchTab('chats', navItems[0]);
    setupEventListeners();
    
    // Auth Listener to trigger data fetch
    firebase.auth().onAuthStateChanged((user) => {
        if (user) {
            userId = user.uid;
            console.log("Logged in as:", userId);
            loadChats(); // Fetch groups/chats
        }
    });
});

function loadChats() {
    const chatList = document.getElementById('mainChatList');
    // Clear demo content but maybe keep searching bar
    // chatList.innerHTML = ''; 

    db.collection('chats')
        .where('members', 'array-contains', userId)
        .orderBy('lastMessage.timestamp', 'desc')
        .onSnapshot((snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === "added") {
                    renderChatItem(change.doc.id, change.doc.data());
                }
                // Handle modified/removed if needed
            });
        });
}

function renderChatItem(id, data) {
    const chatList = document.getElementById('mainChatList');
    // Check if item exists to avoid dupes (simple check)
    if (document.getElementById(`chat-item-${id}`)) return;

    const div = document.createElement('div');
    div.className = 'chat-item';
    div.id = `chat-item-${id}`;
    div.onclick = () => openConversation(id, data.name, data.avatar || 'https://i.pravatar.cc/150?u=group');
    
    const timeStr = data.lastMessage ? new Date(data.lastMessage.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '';
    
    div.innerHTML = `
        <div class="avatar-container">
            <img src="${data.avatar || 'https://i.pravatar.cc/150?u=group'}" alt="Avatar">
        </div>
        <div class="chat-info">
            <div class="chat-row">
                <span class="chat-name">${data.name}</span>
                <span class="chat-time">${timeStr}</span> 
            </div>
            <div class="chat-row">
                <span class="chat-preview">${data.lastMessage ? data.lastMessage.text : 'No messages yet'}</span>
                <!-- <span class="unread-count"></span> -->
            </div>
        </div>
    `;
    
    // Prepend to show newest at top
    chatList.insertBefore(div, chatList.firstChild);
}

function switchTab(tabName, element) {
    currentTab = tabName;
    
    // Update Nav UI
    navItems.forEach(item => item.classList.remove('active'));
    element.classList.add('active');
    
    // Update Page View
    pages.forEach(page => page.classList.remove('active'));
    document.getElementById(`${tabName}-page`).classList.add('active');
    
    // Optional: Update Header contextual Menu or Icons
    console.log(`Switched to tab: ${tabName}`);
}

function setupEventListeners() {
    // Dropdown Menu Toggle
    menuBtn.onclick = (e) => {
        e.stopPropagation();
        headerDropdown.classList.toggle('active');
    };

    document.addEventListener('click', () => {
        headerDropdown.classList.remove('active');
    });

    backBtn.onclick = () => {
        conversationScreen.classList.remove('mobile-active');
        activeChatId = null;
    };

    mobMsgInput.oninput = () => {
        if (mobMsgInput.value.length > 0) {
            micIconMob.style.display = 'none';
            sendIconMob.style.display = 'block';
        } else {
            micIconMob.style.display = 'block';
            sendIconMob.style.display = 'none';
        }
    };

    mobSendBtn.onclick = () => {
        const text = mobMsgInput.value.trim();
        if (text && activeChatId) {
            sendMessage(text);
            mobMsgInput.value = '';
            mobMsgInput.oninput();
        }
    };

    // Handle FAB / New Chat
    const newChatFab = document.getElementById('newChatFab');
    if (newChatFab) {
        newChatFab.onclick = () => {
            alert('Contacts list coming in Phase 3! 🚀');
        };
    }
}

// Navigation Helper
function navigate(action) {
    if (action === 'new-group') {
        const modal = document.getElementById('new-group-modal');
        if (modal) {
            modal.style.display = 'flex';
            document.getElementById('headerDropdown').classList.remove('active');
        }
    } else {
        console.log("Navigating to:", action);
        alert("Feature coming soon: " + action);
        document.getElementById('headerDropdown').classList.remove('active');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.style.display = 'none';
}

function createGroup() {
    const nameInput = document.getElementById('group-name-input');
    const groupName = nameInput.value.trim();
    
    if (!groupName) {
        alert("Please enter a group subject");
        return;
    }

    if (!userId) {
        alert("You must be logged in to create a group");
        return;
    }

    const groupData = {
        name: groupName,
        adminId: userId,
        members: [userId], // In a real app, we'd select multiple userIds
        type: 'group',
        createdAt: new Date().toISOString()
    };

    // Emit socket event to create group
    socket.emit('create_group', groupData);
    
    closeModal('new-group-modal');
    nameInput.value = '';
}

function sendMessage(text) {
    const data = {
        chatId: activeChatId,
        senderId: userId, // Ensure userId is correctly set from Auth state
        text: text,
        type: 'text',
        timestamp: new Date().toISOString()
    };
    
    // UI update handled by Socket.io 'new_message' listener for consistency
    socket.emit('send_message', data);
}

function appendMessage(data, isSent) {
    const msgBox = document.createElement('div');
    msgBox.className = `message-bubble ${isSent ? 'sent-bubble' : 'received-bubble'}`;
    
    // Fallback if data.timestamp is missing
    const timestamp = data.timestamp ? new Date(data.timestamp) : new Date();
    const timeStr = timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    msgBox.innerHTML = `
        <span class="bubble-text">${data.text}</span>
        <span class="bubble-time">
            ${timeStr} 
            ${isSent ? '<i class="fas fa-check-double read-tick"></i>' : ''}
        </span>
    `;
    
    convMessages.appendChild(msgBox);
    convMessages.scrollTop = convMessages.scrollHeight;
}

// Open Chat Logic
function openConversation(chatId, name, avatar) {
    if (!userId) {
        console.error("User not authenticated, cannot open chat.");
        return;
    }

    activeChatId = chatId;
    document.getElementById('convName').textContent = name;
    // Set avatar or other metadata...
    
    conversationScreen.classList.add('mobile-active');
    convMessages.innerHTML = ''; 

    // Join Socket.io room
    socket.emit('join_chat', { chatId: chatId, userId: userId });

    // Fetch history using Firebase Web SDK (v9 compat used in project)
    db.collection('messages')
        .where('chatId', '==', chatId)
        .orderBy('timestamp', 'asc')
        .get()
        .then((querySnapshot) => {
            querySnapshot.forEach((doc) => {
                const msg = doc.data();
                appendMessage(msg, msg.senderId === userId);
            });
        })
        .catch((error) => console.error("Error fetching message history:", error));
}

// ---------------------------------
// Real-time Status Sync Logic
// ---------------------------------
socket.on('new_message', (data) => {
    if (activeChatId === data.chatId) {
        appendMessage(data, data.senderId === userId);
    }
});

// Update Status System
socket.on('new_status', (data) => {
    const statusContainer = document.querySelector('.status-list');
    if (!statusContainer) return;
    
    // Simple UI update when new status is broadcast
    const div = document.createElement('div');
    div.className = 'status-item';
    div.innerHTML = `
        <div class="avatar-ring status-active">
            <img src="${data.userAvatar || 'https://i.pravatar.cc/150'}" alt="${data.userName}">
        </div>
        <div class="status-info">
            <span class="status-name">${data.userName}</span>
            <span class="status-time">Now</span>
        </div>
    `;
    statusContainer.appendChild(div);
});
