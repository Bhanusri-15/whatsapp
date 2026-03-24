const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const cors = require('cors');

dotenv.config();

const app = express();
const server = http.createServer(app);

// Use CORS for API requests
app.use(cors({
  origin: ["http://localhost:5173", "http://localhost:8080", "http://localhost:3000"], // Allow Vite frontend
  credentials: true
}));

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:8080", "http://localhost:3000"],
    methods: ["GET", "POST"],
    credentials: true,
  }
});


// Settings
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || 'connecthub-secret-key',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set true in production with HTTPS
}));

// Mock Database / State for Socket IO (In real app, use Redis or Firestore)
const onlineUsers = new Map(); // userId -> socketId

// Socket.IO Logic
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('user_online', (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit('update_user_status', { userId, status: 'online' });
  });

  socket.on('join_chat', (chatId) => {
    socket.join(chatId);
    console.log(`User ${socket.id} joined chat: ${chatId}`);
  });

  socket.on('send_message', (data) => {
    // data: { chatId, senderId, text, timestamp, type, image }
    io.to(data.chatId).emit('new_message', data);
    
    // Notification for other participants not in the room? 
    // In real app, check participant list and emit to their specific sockets
  });

  socket.on('typing', ({ chatId, userId, userName }) => {
    socket.to(chatId).emit('user_typing', { userId, userName });
  });

  socket.on('upload_status', async (data) => {
    try {
      const expiryTime = new Date();
      expiryTime.setHours(expiryTime.getHours() + 24);

      const statusData = {
        userId: data.userId,
        userName: data.userName,
        userAvatar: data.userAvatar || '',
        imageUrl: data.imageUrl,
        caption: data.caption || '',
        createdAt: new Date().toISOString(),
        expiresAt: expiryTime.toISOString()
      };

      // If db (admin sdk) is available, persist
      if (typeof db !== 'undefined') {
        await db.collection('statuses').add(statusData);
      }
      
      io.emit('new_status', statusData); // Broadcast to all for clone purposes
    } catch (error) {
      console.error("Error uploading status:", error);
    }
  });

  socket.on('create_group', async (data) => {
    try {
        const groupChatData = {
            type: 'group',
            name: data.name,
            adminId: data.adminId, // creator
            members: data.members || [],
            createdAt: new Date().toISOString(),
            lastMessage: {
                text: 'Group created',
                timestamp: new Date().toISOString()
            }
        };

        let newChatRef; 
        if (typeof db !== 'undefined') {
            newChatRef = await db.collection('chats').add(groupChatData);
            groupChatData.chatId = newChatRef.id;
        } else {
            // Fallback for no-db mode
            groupChatData.chatId = 'group_' + Date.now();
        }

        // Notify all members (for now just the creator since we don't have full user discovery)
        // In real app: data.members.forEach(m => io.to(onlineUsers.get(m)).emit('group_created', groupChatData));
        
        socket.emit('group_created', groupChatData); 
        console.log(`Group created: ${groupChatData.name} (${groupChatData.chatId})`);

    } catch (error) {
        console.error("Error creating group:", error);
        socket.emit('error', { message: "Failed to create group" });
    }
  });

  socket.on('disconnect', () => {
    let disconnectedUserId = null;
    for (const [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        disconnectedUserId = userId;
        onlineUsers.delete(userId);
        break;
      }
    }
    if (disconnectedUserId) {
      io.emit('update_user_status', { userId: disconnectedUserId, status: 'offline', lastSeen: new Date() });
    }
    console.log('User disconnected');
  });
});

// Routes
const indexRoutes = require('./routes/index');
app.use('/', indexRoutes);

// API endpoint to get app config
app.get('/api/config', (req, res) => {
  // Determine if we should use mock Firebase
  const hasValidFirebaseCredentials = process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL;
  const useMockFirebase = !hasValidFirebaseCredentials;
  
  res.json({
    useMockFirebase,
    environment: process.env.NODE_ENV || 'development'
  });
});

// API endpoint to get Firebase config (safe for frontend)
app.get('/api/firebase-config', (req, res) => {
  res.json({
    apiKey: process.env.VITE_FIREBASE_API_KEY || '',
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.VITE_FIREBASE_APP_ID || ''
  });
});

app.get('/', (req, res) => {
  if (req.session.user) {
    return res.redirect('/chat');
  }
  res.redirect('/login');
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`ConnectHub Server running on http://localhost:${PORT}`);
});

// Periodic Cleanup of Expired Statuses (Every 1 hour)
setInterval(async () => {
  if (typeof db !== 'undefined') {
    const now = new Date().toISOString();
    try {
      const expiredQuery = await db.collection('statuses').where('expiresAt', '<', now).get();
      if (!expiredQuery.empty) {
        const batch = db.batch();
        expiredQuery.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        console.log(`Cleaned up ${expiredQuery.size} expired statuses.`);
      }
    } catch (e) {
      console.error("Status Cleanup Error:", e.message);
    }
  }
}, 3600000);