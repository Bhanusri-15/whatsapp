const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Home/Auth
router.get('/login', authController.getLogin);
router.get('/signup', authController.getSignup);
router.post('/login', authController.postLogin);
router.post('/signup', authController.postSignup);
router.get('/logout', authController.logout);

// Chat
router.get('/chat', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    // Using index.ejs for the mobile layout
    res.render('index', { user: req.session.user });
});

module.exports = router;