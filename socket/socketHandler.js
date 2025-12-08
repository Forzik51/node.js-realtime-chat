// socket/socketHandler.js
const { verifyToken } = require('../config/jwt');
const User = require('../models/User');

module.exports = (io) => {
    // roomId -> Map(userKey -> { email, sockets: Set<socketId> })
    const onlineUsersByRoom = new Map();
    // socketId -> { userId, email, rooms: Set<roomId> }
    const socketMeta = new Map();

    io.on('connection', async (socket) => {
        let userId = null;
        let email = null;

        try {
            const token =
                socket.handshake.auth?.token ||
                socket.handshake.query?.token;

            if (token) {
                const payload = verifyToken(token);
                const user = await User.findById(payload.userId).select('email');
                if (user) {
                    userId = String(user._id);
                    email = user.email;
                }
            }
        } catch (err) {
            console.warn('Socket auth failed for', socket.id, err.message);
        }

        socketMeta.set(socket.id, {
            userId,
            email,
            rooms: new Set(),
        });

        console.log('A user connected', socket.id, email || '');

        // join to room
        socket.on('joinRoom', (roomId) => {
            if (!roomId) return;

            socket.join(roomId);
            console.log(`User ${socket.id} joined room: ${roomId}`);

            const meta = socketMeta.get(socket.id);
            if (!meta) return;

            meta.rooms.add(roomId);

            if (!onlineUsersByRoom.has(roomId)) {
                onlineUsersByRoom.set(roomId, new Map());
            }
            const roomMap = onlineUsersByRoom.get(roomId);

            const key = meta.userId || socket.id;
            const existing = roomMap.get(key) || {
                email: meta.email || `user-${socket.id}`,
                sockets: new Set(),
            };
            existing.sockets.add(socket.id);
            roomMap.set(key, existing);

            const usersMap = Array.from(roomMap.values()).map(u => ({
                email: u.email,
            }));
            io.to(roomId).emit('onlineUsers', { roomId, users: usersMap });

        });

        // send message to room
        socket.on('sendMessage', (message) => {
            if (!message || !message.roomId) return;

            io.to(message.roomId).emit('receiveMessage', message);
            console.log(
                `Message from ${socket.id} to room ${message.roomId}: ${message.text}`
            );
        });

        // get online users
        socket.on('getOnlineUsers', ({ roomId }) => {
            console.log("getOnlineUsers roomId ", roomId);
            if (!roomId) return;

            const roomMap = onlineUsersByRoom.get(roomId);
            console.log("getOnlineUsers, roomMap ", roomMap);
            if (!roomMap) {
                io.to(socket.id).emit('onlineUsers', { roomId, users: [] });
                return;
            }

            const usersMap = Array.from(roomMap.values()).map(u => ({
                email: u.email,
            }));
            console.log("getOnlineUsers, users ", usersMap);

            console.log("socket.io ",socket.io);
            console.log("socket.id ",socket.id);

            io.to(socket.id).emit('onlineUsers', { roomId, users: usersMap });
        });
``
        // disconnect
        socket.on('disconnect', () => {
            const meta = socketMeta.get(socket.id);
            if (meta) {
                meta.rooms.forEach((roomId) => {
                    const roomMap = onlineUsersByRoom.get(roomId);
                    if (!roomMap) return;

                    const key = meta.userId || socket.id;
                    const info = roomMap.get(key);
                    if (!info) return;

                    info.sockets.delete(socket.id);
                    if (info.sockets.size === 0) {
                        roomMap.delete(key);
                    }
                    if (roomMap.size === 0) {
                        onlineUsersByRoom.delete(roomId);
                    }

                    const users = Array.from(roomMap.values()).map(u => ({
                        email: u.email,
                    }));
                    io.to(roomId).emit('onlineUsers', { roomId, users });
                });

                socketMeta.delete(socket.id);
            }

            console.log('User disconnected ' + socket.id);
        });
    });
};
