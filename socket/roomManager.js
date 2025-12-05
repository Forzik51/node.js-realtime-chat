const { Server } = require('socket.io');


class RoomManager {
    constructor(io) {
        this.io = io;
        this.rooms = {};
    }

    createRoom(socket, roomId) {
        socket.join(roomId);
        this.rooms[roomId] = {users: [socket.io]};
        console.log(`Room ${roomId} created and user ${socket.id} joined.`);
    }

    joinRoom(socket, roomId) {
        if(this.rooms[roomId]) {
            this.rooms[roomId].users.push(socket.io);
            socket.join(roomId);
            console.log(`User ${socket.id} joined room ${roomId}.`);
        } else {
            console.log(`Room ${socket.id} does not exist.`);
        }
    }

    leaveRoom(socket, roomId) {

        const room = this.rooms[roomId];
        if (room) {
            room.users = room.users.filter(user => user.id !== socket.id);
            socket.leave(roomId);
            console.log(`User ${socket.id} left room ${roomId}`);
        }
    }

    geUsersInRoom(roomId) {
        return this.rooms[roomId]? this.rooms[roomId].users : [];
    }

    removeRoom(roomId) {
        delete this.rooms[roomId];
    }
}

module.exports = RoomManager;