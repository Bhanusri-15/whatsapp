const { auth, db, admin, bucket } = require('../config/firebase');
const jwt = require('jsonwebtoken');

const authController = {
  getSignup: (req, res) => res.render('signup'),
  getLogin: (req, res) => res.render('login'),

  postSignup: async (req, res) => {
    try {
      const { email, password, username, fullName } = req.body;
      const userRecord = await auth.createUser({
        email,
        password,
        displayName: fullName || username,
      });

      // Save user to Firestore
      await db.collection('users').doc(userRecord.uid).set({
        uid: userRecord.uid,
        username: username,
        fullName: fullName || username,
        email: email,
        bio: 'Hello! I am using ConnectHub.',
        photoURL: 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_960_720.png',
        status: 'online', // for later UI
        lastSeen: admin.firestore.FieldValue.serverTimestamp(),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      res.status(200).json({ status: 'success', message: 'User created' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ status: 'error', message: err.message });
    }
  },

  postLogin: async (req, res) => {
    try {
      const { idToken } = req.body; // Sent from frontend Firebase SDK

      // Verify the ID token
      const decodedToken = await auth.verifyIdToken(idToken);
      const uid = decodedToken.uid;

      // Get user data from Firestore
      const userDoc = await db.collection('users').doc(uid).get();
      if (!userDoc.exists) {
         return res.status(404).json({ status: 'error', message: 'User not found in database' });
      }
      
      const userData = userDoc.data();
      
      // Store in session
      req.session.user = userData;
      
      res.status(200).json({ status: 'success', redirect: '/chat' });
    } catch (err) {
      console.error(err);
      res.status(401).json({ status: 'error', message: 'Authentication failed' });
    }
  },

  logout: (req, res) => {
    req.session.destroy();
    res.redirect('/login');
  }
};

module.exports = authController;