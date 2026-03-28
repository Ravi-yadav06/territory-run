const turf = require('@turf/turf');
const userModel = require('../models/userModel');
const { connectedUsers } = require('./userHandlers');

const handleRunEvents = (socket, io) => {
  const userId = socket.user.id;

  // Handle manual Start Run
  socket.on('start-run', async () => {
    try {
      const runId = await userModel.createRun(userId);
      socket.runId = runId;
      console.log(`Run started: ${runId} for user ${userId}`);
    } catch (err) {
      console.error('Error starting run:', err);
    }
  });

  socket.on('sent-location', async (data) => {
    if (socket.runId) {
      await userModel.saveLocation(socket.runId, data.lat, data.lng);
      io.emit('rec-location', {
        id: socket.id,
        dbUserId: socket.user.id,
        username: socket.user.username,
        lat: data.lat,
        lng: data.lng
      });
    }
  });
  
  socket.on('stop-run', async () => {
    if (socket.runId) {
      const runId = socket.runId;
      socket.runId = null;
      
      await userModel.endRun(runId);
      io.emit('user-disconnected', socket.id);

      try {
        const coords = await userModel.getRunCoordinates(runId);
        if (coords.length < 2) return;

        const line = turf.lineString(coords);
        let newPolygon = turf.buffer(line, 0.01, { units: 'kilometers' });
        let area = turf.area(newPolygon);

        const ownTerritories = await userModel.getOwnedTerritories(userId);
        for (const t of ownTerritories) {
          if (turf.intersect(turf.featureCollection([newPolygon, t.polygon]))) {
            newPolygon = turf.union(turf.featureCollection([newPolygon, t.polygon]));
            await userModel.deleteTerritory(t.id);
          }
        }

        const otherTerritories = await userModel.getOthersTerritories(userId);
        const u = await userModel.findUserById(userId); // Fresh points for attacker
        const attackerPoints = u.points || 0;

        for (const t of otherTerritories) {
          const overlap = turf.intersect(turf.featureCollection([newPolygon, t.polygon]));
          if (overlap) {
            const defender = await userModel.findUserById(t.user_id);
            if (attackerPoints > (defender.points || 0)) {
              newPolygon = turf.union(turf.featureCollection([newPolygon, t.polygon]));
              await userModel.deleteTerritory(t.id);
              await userModel.saveConflict(t.id, userId, t.user_id, userId);
              
              const defSock = connectedUsers.get(t.user_id);
              if (defSock) io.to(defSock).emit('territory-lost', { by: socket.user.username });
              socket.emit('territory-won', { from: defender.username });
            } else{
              const result = turf.difference(turf.featureCollection([newPolygon, overlap]));
              if (!result) {
                socket.emit('capture-failed', { reason: 'Defender has more points' });
                newPolygon = null;
                break;
              };
              newPolygon = result;
            }
          }
        };
     

        if (newPolygon) {
          area = turf.area(newPolygon);
          await userModel.createTerritory(userId, runId, newPolygon, area);
          await userModel.updateUserPoints(userId, 0.2 * area);
          
          const allTerritories = await userModel.getAllTerritories();
          io.emit('territory-updated', allTerritories);
        }
      } catch (err) {
        console.error('Territory error:', err);
      }
    }
  });
};

module.exports = { handleRunEvents };
