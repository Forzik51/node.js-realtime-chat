const express = require('express');
const router = express.Router();
const {createRoom, sendMessage, getRoomHistory, getRooms} = require('../controllers/ChatController');

router.post('/create', createRoom);
router.post('/message', sendMessage);
router.get('/history/:roomId', getRoomHistory);
router.get('/rooms', getRooms);

module.exports = router;