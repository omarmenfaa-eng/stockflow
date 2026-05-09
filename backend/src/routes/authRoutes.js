const express = require('express');
const { register, login, getProfile, getAllUsers } = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Öffentliche Routen
router.post('/register', register);
router.post('/login', login);

// Geschützte Routen (nur eingeloggte Benutzer)
router.get('/profile', authenticate, getProfile);

// Admin-Routen
router.get('/users', authenticate, authorize('admin'), getAllUsers);

module.exports = router;