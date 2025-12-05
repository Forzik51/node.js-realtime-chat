const ChatService = require('../services/ChatService');

const createRoom = async (req, res) => {
    try{
        const userId = req.user?.userId;
        const { roomName} = req.body;

        if(!roomName){
            return res.status(400).json({error: "Room name is required"});
        }
        const room = await ChatService.createRoom(userId, roomName);
        return res.status(201).send(room);
    }catch(err){
        console.log(err);
        res.status(500).json({error: err.message});
    }
};

const sendMessage = async (req, res) => {
    try{
        const userId = req.user.userId;
        const { roomId,text} = req.body;

        if(!roomId || !text){
            return res.status(400).json({error: "RoomId and text are required"});
        }

        const message = await ChatService.sendMessage(userId, roomId, text);
        return res.status(201).send(message);
    }catch(err){
        res.status(500).json({error: err.message});
    }
};

const getRooms = async (req, res) => {
    try{
        const userId = req.user.userId;
        const rooms = await  ChatService.GetRoomsForUser(userId);
        return res.status(200).send(rooms);
    } catch (err) {
        res.status(500).json({error: err.message});
    }
}

const getRoomHistory = async (req, res) => {
    try{
        const roomId = req.params.roomId;

        console.log(roomId);

        if(!roomId ){
            return res.status(400).json({error: "RoomId is required"});
        }

        const messages = await ChatService.getRoomHistory(roomId);
        return res.status(200).send(messages);
    }catch(err){
        res.status(500).json({error: err.message});
    }
}

module.exports = {createRoom, sendMessage, getRoomHistory, getRooms}