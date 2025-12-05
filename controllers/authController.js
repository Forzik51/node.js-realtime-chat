const bcrypt = require('bcrypt');
const {generateToken} = require('../config/jwt');
const User = require('../models/User');

const login = async (req, res) => {

    try{
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }
        const user = await  User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: 'User not found' });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ message: 'Invalid password' });
        }

        const token = generateToken({userId: user._id});
        //console.log(token);
        res.status(200).json({ token , email: user.email });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = {login};