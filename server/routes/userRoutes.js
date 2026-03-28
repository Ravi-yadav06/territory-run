const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.get('/leaderboard', protect, userController.getLeaderboard);
router.get('/profile/stats', protect, userController.getProfileStats);
router.get('/territories', protect, userController.getTerritories);

module.exports = router;
