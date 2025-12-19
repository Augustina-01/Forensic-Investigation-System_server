const express = require('express');
const { register, login, getProfile } = require('../Controllers/AuthController');
const { authenticateToken } = require('../Middleware/Auth');

const router = express.Router();

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/profile', authenticateToken, getProfile);

module.exports = router;