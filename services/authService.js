const bcrypt = require('bcrypt');
const User = require('../models/User');
const { genrateToken } = require('../config/jwt');

const register = async (email, password) => {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        throw new Error('User already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ email, password : hashedPassword });
    await newUser.save();
    return newUser;
};

const login = async (email, password) => {
    const user = await User.findOne({email});
    if (!user) {
        throw new Error('User not found');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        throw new Error('Invalid password');
    }

    const token = genrateToken(user);
    return { user, token };
};

module.exports = { register, login };