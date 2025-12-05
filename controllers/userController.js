const UserService = require('../services/UserService');

const getUseProfile = async (req, res) => {
    try{
        const user = await UserService.getUserById(req.userId);
        if (!user) {
            return res.status(401).json({message: 'No user found'});
        }
        res.status(200).json({user});
    }catch (err){
        res.status(500).json({message: err.message});
    }
};

const updateUserProfile = async (req, res) => {
    try{
        const updatedUser = await UserService.updateUser(req.userId, req.body);
        res.status(200).json(updatedUser);
    }catch (err) {
        res.status(500).json({ error: err.message});
    }
};