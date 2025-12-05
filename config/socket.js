const socketIo = require('socket.io');
const redisAdapter = require('socket.io-redis');
const redisClient = require('./db');

const configureSocket = (server) => {
    const io = socketIo(server);
    io.adapter(redisAdapter({ pubClient: redisClient, subClient: redisClient}));
    return io;
};

module.exports = configureSocket;