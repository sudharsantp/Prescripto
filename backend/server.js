import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import path from 'path'
import { pathToFileURL } from 'url'
import mongoose from 'mongoose'
import connectDB, { redactMongoUri } from './config/mongodb.js'
import connectCloudinary from './config/cloudinary.js'
import adminRouter from './routes/adminRoute.js'
import doctorRouter from './routes/doctorRoute.js'
import userRouter from './routes/userRoute.js'
import { loginLimiter, validateCredentials } from './middlewares/security.js'
import { razorpayWebhook } from './controllers/paymentController.js'

const DB_STATES = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
}

const sanitizeErrorMessage = (error) =>
    redactMongoUri(error?.message || String(error || 'Unknown error'))

const createApp = () => {
    const app = express()

    // Middleware
    const allowedOrigins = (process.env.CORS_ORIGINS || 'https://prescripto-opal-ten.vercel.app,https://app-admin-dfrl.onrender.com,http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174').split(',').map(origin => origin.trim()).filter(Boolean)
    app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)) }))
    // Razorpay signs the exact request bytes; parse this route before JSON middleware.
    app.post('/api/payments/razorpay/webhook', express.raw({ type: 'application/json', limit: '100kb' }), razorpayWebhook)
    app.use(express.json({ limit: '100kb' }))
    const authLimit = loginLimiter()
    app.use(['/api/user/login', '/api/user/register', '/api/doctor/login', '/api/admin/login'], authLimit, validateCredentials)

    // Fail fast on DB-backed API routes when MongoDB is not connected
    app.use('/api', (req, res, next) => {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({
                success: false,
                message: 'Service temporarily unavailable. Database is not connected.'
            })
        }
        next()
    })

    // API endpoints
    app.use('/api/admin', adminRouter)
    app.use('/api/doctor', doctorRouter)
    app.use('/api/user', userRouter)

    app.get('/', (req, res) => {
        res.send('API WORKING')
    })

    app.get('/health', (req, res) => {
        const readyState = mongoose.connection.readyState
        const isConnected = readyState === 1
        res.status(isConnected ? 200 : 503).json({
            ok: isConnected,
            status: isConnected ? 'ok' : 'degraded',
            db: DB_STATES[readyState] || 'unknown',
            uptime: Math.floor(process.uptime())
        })
    })

    // Sanitized fallback error handler
    app.use((err, req, res, next) => {
        console.error('Unhandled request error:', sanitizeErrorMessage(err))
        if (res.headersSent) {
            return next(err)
        }
        res.status(err.status === 400 || err.status === 413 ? err.status : 500).json({
            success: false,
            message: 'Internal server error'
        })
    })

    return app
}

const DB_RETRY_INTERVAL_MS = 30000

const startServer = async () => {
    const app = createApp()
    const port = process.env.PORT || 4000

    mongoose.set('bufferCommands', false)

    try {
        connectCloudinary()
    } catch (error) {
        console.error('Cloudinary initialization error:', sanitizeErrorMessage(error))
    }

    const attemptDbConnect = async () => {
        try {
            await connectDB()
            return true
        } catch (error) {
            console.error('MongoDB startup connection failed:', sanitizeErrorMessage(error))
            if (error?.code !== 'MONGO_URI_MISSING' && error?.code !== 'MONGO_URI_INVALID') {
                setTimeout(() => {
                    if (mongoose.connection.readyState === 0) {
                        attemptDbConnect()
                    }
                }, DB_RETRY_INTERVAL_MS).unref()
            }
            return false
        }
    }

    await attemptDbConnect()

    const server = app.listen(port, () => console.log('Server Started', port))
    return { app, server }
}

process.on('unhandledRejection', (reason) => {
    console.error('Unhandled Promise Rejection:', sanitizeErrorMessage(reason))
})

process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', sanitizeErrorMessage(error))
})

const isDirectRun = process.argv[1] && import.meta.url.toLowerCase() === pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase()
if (isDirectRun) {
    startServer()
}

export { createApp, startServer, sanitizeErrorMessage }
