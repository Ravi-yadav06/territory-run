const db = require('../db');

const createUserTable = async () => {
  const sql = `
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(100) NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      points FLOAT DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS runs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id),
      started_at TIMESTAMP DEFAULT NOW(),
      ended_at TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS locations (
      id SERIAL PRIMARY KEY,
      run_id INTEGER REFERENCES runs(id),
      latitude FLOAT NOT NULL,
      longitude FLOAT NOT NULL,
      recorded_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS territories (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id),
      run_id INTEGER REFERENCES runs(id),
      polygon JSONB NOT NULL,
      area FLOAT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS conflicts (
      id SERIAL PRIMARY KEY,
      territory_id INTEGER REFERENCES territories(id),
      challenger_id INTEGER REFERENCES users(id),
      defender_id INTEGER REFERENCES users(id),
      winner_id INTEGER REFERENCES users(id),
      happened_at TIMESTAMP DEFAULT NOW()
    );
  `;
  await db.query(sql);
};

const findUserByEmail = async (email) => {
  const sql = 'SELECT * FROM users WHERE email = $1';
  const { rows } = await db.query(sql, [email]);
  return rows[0];
};

const findUserById = async (id) => {
  const sql = 'SELECT id, email, username, points FROM users WHERE id = $1';
  const { rows } = await db.query(sql, [id]);
  return rows[0];
};

const createUser = async (username, email, hashedPassword) => {
  const sql = 'INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id, username, email';
  const { rows } = await db.query(sql, [username, email, hashedPassword]);
  return rows[0];
};

const updateUserPoints = async (userId, points) => {
  const sql = 'UPDATE users SET points = points + $1 WHERE id = $2';
  await db.query(sql, [points, userId]);
};

const getUserPoints = async (userId) => {
  const sql = 'SELECT points FROM users WHERE id = $1';
  const { rows } = await db.query(sql, [userId]);
  return rows[0] ? rows[0].points : 0;
};

const createRun = async (userId) => {
  const sql = 'INSERT INTO runs (user_id) VALUES ($1) RETURNING id';
  const { rows } = await db.query(sql, [userId]);
  return rows[0].id;
};

const saveLocation = async (runId, lat, lng) => {
  const sql = 'INSERT INTO locations (run_id, latitude, longitude) VALUES ($1, $2, $3)';
  await db.query(sql, [runId, lat, lng]);
};

const endRun = async (runId) => {
  const sql = 'UPDATE runs SET ended_at = NOW() WHERE id = $1';
  await db.query(sql, [runId]);
};

const getRunCoordinates = async (run_id) => {
  const sql = 'SELECT latitude, longitude FROM locations WHERE run_id = $1 ORDER BY recorded_at ASC';
  const { rows } = await db.query(sql, [run_id]);
  return rows.map(r => [r.longitude, r.latitude]); // Turf uses [lng, lat]
};

const createTerritory = async (user_id, run_id, polygon, area) => {
  const sql = 'INSERT INTO territories (user_id, run_id, polygon, area) VALUES ($1, $2, $3, $4) RETURNING id';
  const { rows } = await db.query(sql, [user_id, run_id, JSON.stringify(polygon), area]);
  return rows[0].id;
};

const getAllTerritories = async () => {
  const sql = 'SELECT t.*, u.username FROM territories t JOIN users u ON t.user_id = u.id';
  const { rows } = await db.query(sql);
  return rows;
};

const getOwnedTerritories = async (user_id) => {
  const sql = 'SELECT * FROM territories WHERE user_id = $1';
  const { rows } = await db.query(sql, [user_id]);
  return rows;
};

const getOthersTerritories = async (user_id) => {
  const sql = 'SELECT * FROM territories WHERE user_id != $1';
  const { rows } = await db.query(sql, [user_id]);
  return rows;
};

const deleteTerritory = async (id) => {
  const sql = 'DELETE FROM territories WHERE id = $1';
  await db.query(sql, [id]);
};

const updateTerritoryOwner = async (territory_id, new_user_id) => {
  const sql = 'UPDATE territories SET user_id = $1 WHERE id = $2';
  await db.query(sql, [new_user_id, territory_id]);
};

const saveConflict = async (territory_id, challenger_id, defender_id, winner_id) => {
  const sql = 'INSERT INTO conflicts (territory_id, challenger_id, defender_id, winner_id) VALUES ($1, $2, $3, $4)';
  await db.query(sql, [territory_id, challenger_id, defender_id, winner_id]);
};

const getLeaderboard = async () => {
  const sql = `
    SELECT 
      u.username,
      u.points,
      COALESCE(SUM(t.area), 0) as total_area,
      COUNT(t.id) as total_territories
    FROM users u
    LEFT JOIN territories t ON u.id = t.user_id
    GROUP BY u.id
    ORDER BY total_area DESC
    LIMIT 10
  `;
  const { rows } = await db.query(sql);
  return rows;
};

const getProfileStats = async (userId) => {
  const sql = `
    SELECT 
      u.username, u.email, u.points,
      COALESCE(SUM(t.area), 0) as total_area,
      COUNT(DISTINCT t.id) as total_territories,
      COUNT(DISTINCT r.id) as total_runs,
      (SELECT COUNT(*) FROM conflicts WHERE winner_id = $1) as conflicts_won,
      (SELECT COUNT(*) FROM conflicts WHERE (challenger_id = $1 OR defender_id = $1) AND winner_id != $1) as conflicts_lost
    FROM users u
    LEFT JOIN territories t ON u.id = t.user_id
    LEFT JOIN runs r ON u.id = r.user_id
    WHERE u.id = $1
    GROUP BY u.id
  `;
  const { rows } = await db.query(sql, [userId]);
  return rows[0];
};

const getUserRunHistory = async (userId) => {
  const sql = `
    SELECT 
      r.id, r.started_at,
      COALESCE(t.area, 0) as area,
      COALESCE(t.area * 0.2, 0) as earned_points
    FROM runs r
    LEFT JOIN territories t ON r.id = t.run_id
    WHERE r.user_id = $1 AND r.ended_at IS NOT NULL
    ORDER BY r.started_at DESC
  `;
  const { rows } = await db.query(sql, [userId]);
  return rows;
};

module.exports = {
  createUserTable,
  findUserByEmail,
  findUserById,
  createUser,
  updateUserPoints,
  createRun,
  saveLocation,
  endRun,
  getRunCoordinates,
  createTerritory,
  getAllTerritories,
  getOwnedTerritories,
  getOthersTerritories,
  deleteTerritory,
  updateTerritoryOwner,
  saveConflict,
  getUserPoints,
  getLeaderboard,
  getProfileStats,
  getUserRunHistory
};
