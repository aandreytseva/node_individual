const express = require('express');
const authController = require('../controllers/authController');
const { isAuthenticated, isGuest } = require('../middleware/auth');
const { registerRules, loginRules } = require('../middleware/validation');

const router = express.Router();

router.get('/register', isGuest, authController.showRegister);
router.post('/register', isGuest, registerRules, authController.register);

router.get('/login', isGuest, authController.showLogin);
router.post('/login', isGuest, loginRules, authController.login);

router.post('/logout', authController.logout);

router.get('/profile', isAuthenticated, authController.profile);

module.exports = router;
