const admin = require('firebase-admin');
const dotenv = require('dotenv');

dotenv.config();

// For a real production app, you would download your serviceAccountKey.json 
// and reference it here. For this clone, we'll use environment variables.
const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY;

const serviceAccount = {
  projectId,
  privateKey: privateKey?.replace(/\\n/g, '\n'),
  clientEmail,
};

let db, auth, bucket;

if (!projectId || !clientEmail || !privateKey) {
  console.warn("⚠️  WARNING: Missing Firebase Admin credentials in .env file.");
  console.warn("   Required: FIREBASE_PROJECT_ID (or VITE_FIREBASE_PROJECT_ID), FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY");
  console.warn("   Server is running in MOCK mode. Data will be stored in-memory and lost on restart.");
  
  // In-memory mock database
  const mockDb = new Map();
  const mockUsers = new Map(); // For auth

  // Helper to ensure collection exists
  const getCollection = (colName) => {
    if (!mockDb.has(colName)) {
      mockDb.set(colName, new Map());
    }
    return mockDb.get(colName);
  };

  db = { 
    collection: (colName) => ({ 
      doc: (docId) => ({ 
        set: async (data) => {
          getCollection(colName).set(docId, data);
          return { id: docId, ...data };
        },
        get: async () => {
          const data = getCollection(colName).get(docId);
          return {
            exists: !!data,
            data: () => data,
            id: docId
          };
        },
        update: async (data) => {
          const existing = getCollection(colName).get(docId);
          if (existing) {
             const updated = { ...existing, ...data };
             getCollection(colName).set(docId, updated);
             return updated;
          }
          throw new Error('Document not found');
        },
        delete: async () => {
           getCollection(colName).delete(docId);
        }
      }),
      add: async (data) => {
        const docId = Math.random().toString(36).substring(7);
        getCollection(colName).set(docId, { id: docId, ...data });
        return { id: docId, ...data };
      },
      get: async () => {
        const docs = [];
        for (const [id, data] of getCollection(colName).entries()) {
          docs.push({ id, data: () => data });
        }
        return { docs, empty: docs.length === 0, size: docs.length, forEach: (cb) => docs.forEach(cb) };
      },
      where: (field, op, value) => ({ 
        get: async () => {
          const docs = [];
          for (const [id, data] of getCollection(colName).entries()) {
             // Simple equality check for mock. Extend for other ops if needed.
             if (op === '==' && data[field] === value) {
               docs.push({ id, data: () => data });
             }
          }
          return { docs, empty: docs.length === 0, size: docs.length, forEach: (cb) => docs.forEach(cb) };
        } 
      })
    }) 
  };
  
  auth = { 
    createUser: async ({ email, password, displayName, uid }) => {
       const newUid = uid || Math.random().toString(36).substring(7);
       const user = { uid: newUid, email, displayName, password };
       mockUsers.set(newUid, user);
       // Also map email to uid for login
       mockUsers.set(email, newUid); 
       return user;
    },
    getUser: async (uid) => {
      const user = mockUsers.get(uid);
      if (!user) throw new Error('User not found');
      return user;
    },
    verifyIdToken: async (token) => {
       // Mock token verification - assume the token IS the uid or some mock format
       // Or just assume it's valid for this mock mode if it's not empty
       return { uid: token || 'mock-user-id', email: 'mock@example.com' };
    } 
  };
  
  bucket = { 
    file: () => ({ 
      save: async () => { console.log('Mock file saved'); }, 
      download: async () => { console.log('Mock file downloaded'); return [Buffer.from('mock data')]; },
      getSignedUrl: async () => { return ['https://via.placeholder.com/150']; }
    }) 
  };

  // Mock admin.firestore.FieldValue
  admin.firestore = {
    FieldValue: {
      serverTimestamp: () => new Date().toISOString(),
      arrayUnion: (val) => [val], // overly simple
      arrayRemove: (val) => []
    }
  };

} else {
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: `https://${projectId}.firebaseio.io`,
      storageBucket: `${projectId}.appspot.com`
    });
  }

  db = admin.firestore();
  auth = admin.auth();
  bucket = admin.storage().bucket();
}

module.exports = { admin, db, auth, bucket };