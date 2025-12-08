require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const redisAdapter = require('socket.io-redis');
const redis = require('redis');
const path = require('path');
const mongoose = require('mongoose');


const {authMiddleware} = require('./middlewares/authMiddleware');
const chatRoutes = require('./routes/chatRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    transports: ['websocket', 'polling'],
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

//settings public static files
app.use(express.static(path.join(__dirname, 'public')));

//processing WebSocket
require('./socket/socketHandler')(io);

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


//middleware for JWT
//app.use(authMiddleware);

//routes
app.use('/api/chat',authMiddleware,chatRoutes);
app.use('/auth', authRoutes);

const PORT = 3000;
server.listen(PORT, () => {
    console.log('Server started on port ',PORT);
});