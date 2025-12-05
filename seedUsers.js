require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const User = require('./models/User');

async function run() {
    try {
        // 1. connect to Mongo
        const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/realtime-chat';
        await mongoose.connect(mongoUri);
        console.log('Connected to MongoDB');

        const usersData = [
            {
                email: 'alice@example.com',
                password: '123456',
            },
            {
                email: 'bob@example.com',
                password: '123456',
            },
            {
                email: 'charlie@example.com',
                password: '123456',
            },
        ];

        // 3. create each user (hash passwords)
        for (const u of usersData) {
            const existing = await User.findOne({ email: u.email });
            if (existing) {
                console.log(`User ${u.email} already exists, skip`);
                continue;
            }

            const user = new User({
                email: u.email,
                password: u.password,
            });

            await user.save();
            console.log(`Created user: ${u.email} / ${u.password}`);
        }

        console.log('Done seeding users.');
        process.exit(0);
    } catch (err) {
        console.error('Seed error:', err);
        process.exit(1);
    }
}

run();
