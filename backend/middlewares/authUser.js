import jwt from 'jsonwebtoken';

// User authentication middleware
const authUser = async (req, res, next) => {
    try {
        const { token } = req.headers;

        if (!token) {
            return res.status(401).json({ success: false, message: 'Not Authorized. Login Again.' });
        }

        const token_decode = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        if (token_decode.role !== 'user' || !token_decode.id) throw new Error('Invalid role');
        req.user = { id: token_decode.id };

        next();
    } catch (error) {
        res.status(401).json({ success: false, message: 'Not Authorized. Login Again.' });
    }
};

export default authUser;
