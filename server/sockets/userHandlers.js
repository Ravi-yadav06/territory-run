const userModel = require('../models/userModel');

const connectedUsers = new Map();

const handleUserConnection = async (socket, io) => {
  const userId = socket.user.id;
  console.log(`User connected: ${socket.user.username} (${userId})`);
  
  connectedUsers.set(userId, socket.id);
  
  // Refetch user to get fresh points
  const freshUser = await userModel.findUserById(userId);
  
  // Send "me" info
  socket.emit('me', {
    userId: userId,
    username: freshUser.username,
    points: freshUser.points
  });

  // Send existing territories
  try {
    const territories = await userModel.getAllTerritories();
    socket.emit('load-territories', territories);
  } catch (err) {
    console.error('Error fetching territories:', err);
  }

  socket.on('disconnect', async () => {
    console.log(`User disconnected: ${socket.user.username}`);
    connectedUsers.delete(socket.user.id);
    if (socket.runId) await userModel.endRun(socket.runId);
    io.emit('user-disconnected', socket.id);
  });
};

module.exports = { handleUserConnection, connectedUsers };
