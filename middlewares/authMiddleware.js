const { verifyToken } = require('../config/jwt');
const router = require("../routes/authRoutes");

module.exports.authMiddleware = (req, res, next) => {

    try{
        const authHeader = req.headers['authorization'] || req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({message: 'No token provided'});
        }

        const [scheme, token] = authHeader.split(' ');

        if(scheme !== 'Bearer' || !token) {
            return res.status(401).json({message: 'Invalid auth header format'});
        }
        const payload = verifyToken(token);
        req.user = {userId: payload.userId};
        next();
    } catch (error) {
        console.log(error);
        return res.status(401).json({message: 'Invalid or expired token'});
    }
}