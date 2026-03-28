const authMiddleware = require('./authMiddleware');
const { handleUserConnection } = require('./userHandlers');
const { handleRunEvents } = require('./runHandlers');

function initializeSockets(io) {
  // Apply JWT authentication middleware
  io.use(authMiddleware);

  // Set up connection logic
  io.on('connection', (socket) => {
    // Initial connection data and disconnection
    handleUserConnection(socket, io);
    
    // Run-related events (start, location update, stop)
    handleRunEvents(socket, io);
  });
}

module.exports = { initializeSockets };
