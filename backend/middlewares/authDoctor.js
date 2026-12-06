import jwt from 'jsonwebtoken';

// User authentication middleware
const authDoctor = async (req, res, next) => {
    try {
        const { dtoken } = req.headers;

        if (!dtoken) {
            return res.status(401).json({ success: false, message: 'Not Authorized. Login Again.' });
        }

        const token_decode = jwt.verify(dtoken, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        if (token_decode.role !== 'doctor' || !token_decode.id) throw new Error('Invalid role');
       
        req.docId = token_decode.id;

        next()
    } catch (error) {
        res.status(401).json({ success: false, message: 'Not Authorized. Login Again.' });
    }
};

export default authDoctor
