require('dotenv').config();

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const redisAdapter = require('socket.io-redis');
const redis = require('redis');
const path = require('path');
const mongoose = require('mongoose');


const {authMiddleware} = require('./middlewares/authMiddleware');
const chatRoutes = require('./routes/chatRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    transports: ['websocket', 'polling'],
    logger: console,
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const mongoUri = process.env.MONGO_URI;

mongoose.connect(mongoUri.toString())
    .then(() => {
        console.log('MongoDB connected:', mongoUri);
    })
    .catch((err) => {
        console.log('MongoDB connection error:', err);
    })


//connect Redis for upscaling
const pubClient = redis.createClient({ host: 'localhost', port: 6379 });
const subClient = pubClient.duplicate();
io.adapter(redisAdapter(pubClient, subClient ));

//settings public static files
app.use(express.static(path.join(__dirname, 'public')));

//middleware for JWT
//app.use(authMiddleware);

//routes
app.use('/api/chat',authMiddleware,chatRoutes);
app.use('/auth', authRoutes);

//processing WebSocket
require('./socket/socketHandler')(io);

server.listen(3000, () => {
    console.log('Server started on port 3000');
});