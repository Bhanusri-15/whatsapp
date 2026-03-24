/**
 * Mock Firebase SDK for development mode
 * Simulates Firebase authentication and basic operations
 */

class MockFirebaseAuth {
  constructor() {
    this.currentUser = null;
    this.users = new Map(); // Store users in memory
    this.listeners = [];
    
    // Load users from localStorage or initialize with defaults
    const savedUsers = localStorage.getItem('mockFirebaseUsers');
    if (savedUsers) {
      try {
        const usersArray = JSON.parse(savedUsers);
        usersArray.forEach(user => {
          this.users.set(user.email, user);
        });
      } catch (e) {
        console.warn('Failed to load saved users, using defaults');
        this.initializeDefaultUsers();
      }
    } else {
      this.initializeDefaultUsers();
    }
    
    // Load persisted current user if any
    const savedUser = localStorage.getItem('mockFirebaseUser');
    if (savedUser) {
      this.currentUser = JSON.parse(savedUser);
    }
  }

  initializeDefaultUsers() {
    // Create test users for development
    const testUsers = [
      {
        uid: 'user_test_001',
        email: 'test@example.com',
        password: 'test123',
        displayName: 'Test User',
        photoURL: 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_960_720.png',
        createdAt: new Date().toISOString()
      },
      {
        uid: 'user_demo_001',
        email: 'demo@example.com',
        password: 'demo123',
        displayName: 'Demo User',
        photoURL: 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_960_720.png',
        createdAt: new Date().toISOString()
      }
    ];
    
    testUsers.forEach(user => {
      this.users.set(user.email, user);
    });
    
    // Persist to localStorage
    this.saveUsersToStorage();
  }

  saveUsersToStorage() {
    const usersArray = Array.from(this.users.values());
    localStorage.setItem('mockFirebaseUsers', JSON.stringify(usersArray));
  }

  async signInWithEmailAndPassword(email, password) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const user = this.users.get(email);
    
    // Auto-create user if doesn't exist (for dev convenience)
    if (!user) {
      user = {
        uid: 'user_' + Date.now(),
        email,
        password: password,
        displayName: email.split('@')[0], // Use email prefix as name
        photoURL: 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_960_720.png',
        createdAt: new Date().toISOString()
      };
      this.users.set(email, user);
      this.saveUsersToStorage();
      console.log('✅ Auto-created user for dev:', email);
    } else if (user.password !== password) {
      // If user exists but password doesn't match, auto-update password (dev convenience)
      user.password = password;
      this.saveUsersToStorage();
      console.log('✅ Password auto-updated for dev:', email);
    }
    
    this.currentUser = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL
    };
    
    localStorage.setItem('mockFirebaseUser', JSON.stringify(this.currentUser));
    this.notifyListeners();
    
    return {
      user: this.currentUser,
      getIdToken: () => Promise.resolve('mock-token-' + Date.now())
    };
  }

  async createUserWithEmailAndPassword(email, password) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (this.users.has(email)) {
      throw new Error('Email already in use');
    }
    
    const uid = 'user_' + Date.now();
    const user = {
      uid,
      email,
      password: password, // In real app, this would be hashed
      displayName: '',
      photoURL: 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_960_720.png',
      createdAt: new Date().toISOString()
    };
    
    this.users.set(email, user);
    this.saveUsersToStorage();
    
    this.currentUser = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL
    };
    
    localStorage.setItem('mockFirebaseUser', JSON.stringify(this.currentUser));
    this.notifyListeners();
    
    return {
      user: this.currentUser,
      getIdToken: () => Promise.resolve('mock-token-' + Date.now()),
      updateProfile: (profile) => {
        return this.updateProfile(profile);
      }
    };
  }

  async updateProfile(profile) {
    if (!this.currentUser) throw new Error('No user logged in');
    
    if (profile.displayName) {
      this.currentUser.displayName = profile.displayName;
    }
    if (profile.photoURL) {
      this.currentUser.photoURL = profile.photoURL;
    }
    
    const user = this.users.get(this.currentUser.email);
    if (user) {
      user.displayName = this.currentUser.displayName;
      user.photoURL = this.currentUser.photoURL;
    }
    
    localStorage.setItem('mockFirebaseUser', JSON.stringify(this.currentUser));
    this.saveUsersToStorage();
    this.notifyListeners();
  }

  async signOut() {
    this.currentUser = null;
    localStorage.removeItem('mockFirebaseUser');
    this.saveUsersToStorage();
    this.notifyListeners();
  }

  onAuthStateChanged(callback) {
    // Call immediately with current state
    callback(this.currentUser);
    
    // Register listener for future changes
    this.listeners.push(callback);
    
    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  async getIdToken() {
    if (!this.currentUser) throw new Error('No user logged in');
    return 'mock-token-' + Date.now();
  }

  notifyListeners() {
    this.listeners.forEach(listener => listener(this.currentUser));
  }

  getUser() {
    return this.currentUser;
  }
}

// Create mock Firebase object that mimics firebase module
class MockGoogleAuthProvider {}

window.mockFirebase = {
  auth: () => new MockFirebaseAuth(),
  apps: [],
  initializeApp: () => {},
  auth: {
    GoogleAuthProvider: MockGoogleAuthProvider
  }
};

// Mock Google Sign-In
window.mockFirebaseGoogleSignIn = async () => {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 800));
  
  const email = 'google_user_' + Math.random().toString(36).substring(7) + '@gmail.com';
  const auth = window.mockFirebase.auth();
  
  // Auto-create Google user
  const user = {
    uid: 'google_' + Date.now(),
    email,
    password: 'google_oauth', // Mock OAuth
    displayName: 'Google User ✓',
    photoURL: 'https://lh3.googleusercontent.com/a/default-user=s96-c',
    provider: 'google',
    createdAt: new Date().toISOString()
  };
  
  auth.users.set(email, user);
  auth.saveUsersToStorage();
  
  auth.currentUser = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL
  };
  
  localStorage.setItem('mockFirebaseUser', JSON.stringify(auth.currentUser));
  auth.notifyListeners();
  
  return {
    user: auth.currentUser,
    getIdToken: () => Promise.resolve('mock-google-token-' + Date.now())
  };
};

console.log('🔧 Mock Firebase initialized for development - Any credentials work!');
