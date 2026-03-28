const userModel = require('../models/userModel');

const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await userModel.getLeaderboard();
    res.json(leaderboard);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getProfileStats = async (req, res) => {
  try {
    const stats = await userModel.getProfileStats(req.user.id);
    const history = await userModel.getUserRunHistory(req.user.id);
    res.json({ stats, history });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getTerritories = async (req, res) => {
  try {
    const territories = await userModel.getAllTerritories();
    res.json(territories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getLeaderboard,
  getProfileStats,
  getTerritories
};
