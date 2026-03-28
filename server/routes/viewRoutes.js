const express = require('express');
const router = express.Router();
const path = require('path');

router.get('/', (req, res) => res.sendFile(path.join(__dirname, '../../public/index.html')));
router.get('/login', (req, res) => res.sendFile(path.join(__dirname, '../../public/login.html')));
router.get('/signup', (req, res) => res.sendFile(path.join(__dirname, '../../public/signup.html')));
router.get('/leaderboard', (req, res) => res.sendFile(path.join(__dirname, '../../public/leaderboard.html')));
router.get('/profile', (req, res) => res.sendFile(path.join(__dirname, '../../public/profile.html')));

module.exports = router;
