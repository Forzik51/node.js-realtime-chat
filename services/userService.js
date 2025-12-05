const User = require('../models/User');
const bcrypt = require('bcrypt');

class UserService {
    static async updateUser(userId, body) {
        try {
            const user = await User.findByIdAndUpdate(userId, body, {new: true});
            if (!user) {
                throw new Error('User not found');
            }
            return user;
        }catch(err){
            throw new Error(err.message);
        }

    }

    static async getUserById(userId) {
        try{
            const user = await User.findById({userId})
            if (!user) {
                throw new Error(`User with id ${userId} not found`);
            }
            return user;
        }catch(err){
            throw new Error(err.message);
        }
    }

    static async changePassword(userId, newPassword) {
        try{
            const hashedPassword = await bcrypt.hash(newPassword, 10);
            const user = await  User.findByIdAndUpdate(userId, { password: hashedPassword}, {new: true});
            if (!user) {
                throw new Error('User not found');
            }
            return user;
        }catch(err){
            throw new Error(err.message);
        }
    }

    static async deleteUser(userId) {
        try {
            const user = await User.findByIdAndDelete(userId);
            if (!user) {
                throw new Error('User not found');
            }
            return true;
        }catch(err){
            throw new Error(err.message);
        }
    }
}

module.exports = UserService;
