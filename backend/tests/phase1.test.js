import { test, mock } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import connectDB, { redactMongoUri } from '../config/mongodb.js'
import doctorModel from '../models/doctorModel.js'
import { doctorList } from '../controllers/doctorController.js'
import { createApp } from '../server.js'

test('health and database-backed routes report disconnection', async () => {
  const server = createApp().listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try {
    const base = `http://127.0.0.1:${server.address().port}`
    const health = await fetch(`${base}/health`)
    assert.equal(health.status, 503)
    assert.equal((await health.json()).db, 'disconnected')
    const list = await fetch(`${base}/api/doctor/list`)
    assert.equal(list.status, 503)
    assert.equal((await list.json()).success, false)
  } finally { await new Promise(resolve => server.close(resolve)) }
})

test('MongoDB configuration rejects missing and invalid URIs and selects App', async () => {
  const original = process.env.MONGODB_URI
  try {
    delete process.env.MONGODB_URI
    await assert.rejects(connectDB(), { code: 'MONGO_URI_MISSING' })
    process.env.MONGODB_URI = 'invalid'
    await assert.rejects(connectDB(), { code: 'MONGO_URI_INVALID' })
    process.env.MONGODB_URI = 'mongodb://localhost:27017'
    const connect = mock.method(mongoose, 'connect', async () => {})
    await connectDB()
    assert.equal(connect.mock.calls[0].arguments[1].dbName, 'App')
    assert.equal(connect.mock.calls[0].arguments[1].serverSelectionTimeoutMS, 10000)
    assert.equal(redactMongoUri('mongodb://user:secret@host/db'), 'mongodb://[REDACTED]')
  } finally {
    mock.restoreAll()
    if (original === undefined) delete process.env.MONGODB_URI
    else process.env.MONGODB_URI = original
  }
})

test('doctor list reports a failed query', async () => {
  mock.method(doctorModel, 'find', () => ({ select: async () => { throw new Error('mock query failure') } }))
  mock.method(console, 'log', () => {})
  try {
    let body
    await doctorList({}, { status: () => ({ json: value => { body = value } }) })
    assert.equal(body.success, false)
    assert.equal(body.message, 'Unable to load doctors')
  } finally { mock.restoreAll() }
})

test('authenticated payment endpoints remain disabled', async () => {
  const originalSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = 'isolated-test-secret'
  const originalState = mongoose.connection.readyState
  mongoose.connection.readyState = 1
  const server = createApp().listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try {
    const token = jwt.sign({ id: 'mock-user', role: 'user' }, process.env.JWT_SECRET)
    for (const path of ['payment-razorpay', 'verifyRazorpay']) {
      const response = await fetch(`http://127.0.0.1:${server.address().port}/api/user/${path}`, {
        method: 'POST', headers: { token, 'content-type': 'application/json' }, body: '{}'
      })
      assert.equal(response.status, 503)
      assert.equal((await response.json()).success, false)
    }
  } finally {
    await new Promise(resolve => server.close(resolve))
    mongoose.connection.readyState = originalState
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  }
})
