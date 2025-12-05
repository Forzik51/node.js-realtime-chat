

const User = require('../models/User');
const Room = require('../models/Room');
const Message = require('../models/Message');
const mongoose = require("mongoose");

class ChatService {
    static async createRoom(userId, roomName){
        const room = new Room({ name: roomName, createdBy: userId , users: [userId] });
        await room.save();
        return room;
    }

    static async sendMessage(userId, roomId, messageText){
        if(!mongoose.Types.ObjectId.isValid(roomId)){
            throw new Error('Invalid room id');
        }

        const room = await Room.findById(roomId);
        if(!room){
            throw new Error('Room not found');
        }

        const userIStr = userId.toString();
        if(!room.users.some(u => u.toString() === userIStr)){
            room.users.push(userId);
            await room.save();
        }
        const message = new Message({userId, roomId, text: messageText});
        await message.save();
        return message;
    }

    static async getRoomHistory(roomId) {
        if(!mongoose.Types.ObjectId.isValid(roomId)){
            throw new Error('Invalid room id');
        }

        const messages = await Message.find({roomId})
            .sort({ createdAt: -1 })
            .populate('userId', 'email');

        console.log(messages);

        return messages.map(msg => ({
            _id: msg.userId,
            roomId: msg.roomId,
            text: msg.text,
            createdAt: msg.createdAt,
            sender: msg.sender,
            userId: msg.userId?._id
        }));
    }

    static async GetRoomsForUser(userId) {
        const userObjId = new mongoose.Types.ObjectId(userId);

        const rooms = await Room.find({
            $or: [
                {createdBy: userObjId},
                {users: userObjId},
            ],
        }).sort({createdAt: -1});

        return rooms;
    }
}

module.exports = ChatService;