import jwt from 'jsonwebtoken'

export default function authAdmin(req, res, next) {
    try {
        const payload = jwt.verify(req.headers.atoken, process.env.JWT_SECRET, { algorithms: ['HS256'] })
        if (payload.role !== 'admin') throw new Error('Invalid role')
        next()
    } catch {
        res.status(401).json({ success: false, message: 'Not Authorized. Login Again.' })
    }
}
