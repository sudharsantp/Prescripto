import validator from 'validator'

// Per-process limit; use a shared store when running multiple instances.
export function loginLimiter({ limit = 20, windowMs = 15 * 60 * 1000 } = {}) {
    const attempts = new Map()
    return (req, res, next) => {
        const now = Date.now()
        for (const [key, value] of attempts) if (value.reset <= now) attempts.delete(key)
        const key = req.ip
        const entry = attempts.get(key) || { count: 0, reset: now + windowMs }
        entry.count++
        attempts.set(key, entry)
        if (entry.count > limit) {
            res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)))
            return res.status(429).json({ success: false, message: 'Too many attempts. Try again later.' })
        }
        next()
    }
}

export function validateCredentials(req, res, next) {
    const { email, password, name } = req.body || {}
    if (typeof email !== 'string' || !validator.isEmail(email) || email.length > 254 ||
        typeof password !== 'string' || password.length < 1 || password.length > 72 ||
        (req.path === '/register' && (typeof name !== 'string' || !name.trim() || name.length > 100 || password.length < 8))) {
        return res.status(400).json({ success: false, message: 'Invalid credentials or registration details.' })
    }
    next()
}
