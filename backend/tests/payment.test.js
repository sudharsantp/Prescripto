import { test, mock } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { createApp } from '../server.js'
import paymentOrderModel from '../models/paymentOrderModel.js'
import appointmentModel from '../models/appointmentModel.js'
import { verifyRazorpay, settle } from '../controllers/paymentController.js'

const sign = (body, key) => crypto.createHmac('sha256', key).update(body).digest('hex')
const response = () => ({ statusCode: 200, status(code) { this.statusCode = code; return this }, json(body) { this.body = body; return this } })

test('verification rejects forged signatures and orders belonging to another user', async () => {
  const old = { ...process.env }
  Object.assign(process.env, { RAZORPAY_ENABLED: 'true', RAZORPAY_KEY_ID: 'rzp_test_mock', RAZORPAY_KEY_SECRET: 'secret', RAZORPAY_WEBHOOK_SECRET: 'webhook' })
  try {
    const find = mock.method(paymentOrderModel, 'findOne', async () => null)
    let res = response()
    await verifyRazorpay({ user: { id: 'user' }, body: { razorpay_order_id: 'order', razorpay_payment_id: 'pay', razorpay_signature: 'bad' } }, res)
    assert.equal(res.statusCode, 400)
    assert.equal(find.mock.calls.length, 0)
    res = response()
    await verifyRazorpay({ user: { id: 'user' }, body: { razorpay_order_id: 'order', razorpay_payment_id: 'pay', razorpay_signature: sign('order|pay', 'secret') } }, res)
    assert.equal(res.statusCode, 404)
    assert.deepEqual(find.mock.calls[0].arguments[0], { orderId: 'order', userId: 'user' })
  } finally { mock.restoreAll(); for (const key of ['RAZORPAY_ENABLED', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET']) { if (old[key] === undefined) delete process.env[key]; else process.env[key] = old[key] } }
})

test('settlement rejects wrong amount or status without starting a transaction', async t => {
  const start = t.mock.method(mongoose, 'startSession', async () => { throw new Error('unexpected') })
  const order = { orderId:'order', amount:50000, currency:'INR' }
  assert.equal(await settle(order, { id:'pay', order_id:'order', amount:1, currency:'INR', status:'captured' }), false)
  assert.equal(await settle(order, { id:'pay', order_id:'order', amount:50000, currency:'INR', status:'authorized' }), false)
  assert.equal(start.mock.callCount(), 0)
})

test('settlement propagates interrupted transaction for safe retry', async t => {
  let ended = false
  t.mock.method(mongoose, 'startSession', async () => ({ withTransaction: async () => { throw new Error('transaction failed') }, endSession: async () => { ended = true } }))
  await assert.rejects(settle({ orderId:'order', amount:50000, currency:'INR' }, { id:'pay', order_id:'order', amount:50000, currency:'INR', status:'captured' }), /transaction failed/)
  assert.equal(ended, true)
})

test('webhook verifies raw bytes and safely handles duplicate captured events', async () => {
  const old = { ...process.env }; const state = mongoose.connection.readyState
  Object.assign(process.env, { RAZORPAY_ENABLED: 'true', RAZORPAY_KEY_ID: 'rzp_test_mock', RAZORPAY_KEY_SECRET: 'secret', RAZORPAY_WEBHOOK_SECRET: 'webhook' })
  mongoose.connection.readyState = 1
  const order = { _id: 'record', appointmentId: 'appointment', userId: 'user', orderId: 'order', amount: 50000, currency: 'INR', status: 'created' }
  const appointment = { payment: false }
  mock.method(mongoose, 'startSession', async () => ({ withTransaction: async fn => fn(), endSession: async () => {} }))
  mock.method(paymentOrderModel, 'findOne', () => Object.assign(Promise.resolve(order), { session: async () => order }))
  mock.method(appointmentModel, 'findOne', () => ({ session: async () => appointment }))
  mock.method(paymentOrderModel, 'updateOne', async () => { order.status = 'paid'; order.paymentId = 'pay'; return { matchedCount: 1 } })
  const update = mock.method(appointmentModel, 'updateOne', async () => { appointment.payment = true; return { matchedCount: 1 } })
  const server = createApp().listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try {
    const body = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay', order_id: 'order', status: 'captured', amount: 50000, currency: 'INR' } } } })
    const send = signature => fetch(`http://127.0.0.1:${server.address().port}/api/payments/razorpay/webhook`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-razorpay-signature': signature }, body })
    assert.equal((await send(sign(body + ' ', 'webhook'))).status, 400)
    assert.equal(update.mock.calls.length, 0)
    assert.equal((await send(sign(body, 'webhook'))).status, 200)
    assert.equal((await send(sign(body, 'webhook'))).status, 200)
    assert.equal(update.mock.calls.length, 1)
    assert.deepEqual(update.mock.calls[0].arguments[1], { $set: { payment: true } })
  } finally {
    await new Promise(resolve => server.close(resolve)); mock.restoreAll(); mongoose.connection.readyState = state
    for (const key of ['RAZORPAY_ENABLED', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET']) { if (old[key] === undefined) delete process.env[key]; else process.env[key] = old[key] }
  }
})
