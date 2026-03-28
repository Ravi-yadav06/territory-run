const cookie = require('cookie');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');

const authMiddleware = async (socket, next) => {
  try {
    const cookiesRaw = socket.handshake.headers.cookie;
    if (!cookiesRaw) return next(new Error('Authentication error'));
    
    const cookiesParsed = cookie.parse(cookiesRaw);
    const token = cookiesParsed.token;
    if (!token) return next(new Error('Authentication error'));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await userModel.findUserById(decoded.userId);
    if (!user) return next(new Error('User not found'));

    socket.user = user;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
};

module.exports = authMiddleware;
