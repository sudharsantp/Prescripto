import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import authUser from '../middlewares/authUser.js'
import authDoctor from '../middlewares/authDoctor.js'
import authAdmin from '../middlewares/authAdmin.js'
import { loginLimiter, validateCredentials } from '../middlewares/security.js'
import { createApp } from '../server.js'

function invoke(fn, req) {
    const result = { status: 200, next: false }
    const res = { status(code) { result.status = code; return this }, json(body) { result.body = body; return this }, set() { return this } }
    fn(req, res, () => { result.next = true })
    return result
}

test('tokens are restricted to their intended roles', () => {
    process.env.JWT_SECRET = 'test-secret'
    const token = jwt.sign({ id: '123', role: 'user' }, process.env.JWT_SECRET)
    assert.equal(invoke(authUser, { headers: { token } }).next, true)
    assert.equal(invoke(authDoctor, { headers: { dtoken: token } }).status, 401)
    assert.equal(invoke(authAdmin, { headers: { atoken: token } }).status, 401)
    assert.equal(invoke(authAdmin, { headers: { atoken: 'bad' } }).status, 401)
    const doctor = jwt.sign({ id: '456', role: 'doctor' }, process.env.JWT_SECRET)
    const admin = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET)
    assert.equal(invoke(authDoctor, { headers: { dtoken: doctor } }).next, true)
    assert.equal(invoke(authAdmin, { headers: { atoken: admin } }).next, true)
    assert.equal(invoke(authUser, { headers: { token: doctor } }).status, 401)
    assert.equal(invoke(authUser, { headers: { token: admin } }).status, 401)
    assert.equal(invoke(authDoctor, { headers: { dtoken: admin } }).status, 401)
    assert.equal(invoke(authAdmin, { headers: { atoken: doctor } }).status, 401)
})

test('CORS permits only configured exact origins', async () => {
    const original = process.env.CORS_ORIGINS
    delete process.env.CORS_ORIGINS
    const app = createApp()
    const server = app.listen(0, '127.0.0.1')
    try {
        await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject) })
        const url = `http://127.0.0.1:${server.address().port}/`
        for (const origin of ['https://prescripto-opal-ten.vercel.app', 'https://app-admin-dfrl.onrender.com', 'http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174']) {
            const response = await fetch(url, { headers: { Origin: origin } })
            assert.equal(response.headers.get('access-control-allow-origin'), origin)
        }
        for (const origin of ['https://app-frontend-qxlr.onrender.com.evil.example', 'http://localhost:9999']) {
            const response = await fetch(url, { headers: { Origin: origin } })
            assert.equal(response.headers.get('access-control-allow-origin'), null)
        }
    } finally {
        server.close()
        if (original === undefined) delete process.env.CORS_ORIGINS
        else process.env.CORS_ORIGINS = original
    }
})

test('credential validation and rate limiting reject invalid requests', () => {
    assert.equal(invoke(validateCredentials, { path: '/login', body: { email: {}, password: 'x' } }).status, 400)
    const limiter = loginLimiter({ limit: 1 })
    assert.equal(invoke(limiter, { ip: 'one' }).next, true)
    assert.equal(invoke(limiter, { ip: 'one' }).status, 429)
    assert.equal(invoke(limiter, { ip: 'two' }).next, true)
})
