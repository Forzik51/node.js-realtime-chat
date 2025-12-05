const jwt = require('jsonwebtoken');

require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET ;
const JWT_EXPIRES_IN = '4h';

function generateToken (payload, options = {}) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN, ...options });
}

function verifyToken (token) {
    return jwt.verify(token, JWT_SECRET);
}

module.exports = {generateToken, verifyToken};