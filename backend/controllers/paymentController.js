import crypto from 'crypto'
import mongoose from 'mongoose'
import Razorpay from 'razorpay'
import appointmentModel from '../models/appointmentModel.js'
import paymentOrderModel from '../models/paymentOrderModel.js'

const disabled = res => res.status(503).json({ success: false, message: 'Online payment is temporarily unavailable.' })
const enabled = () => process.env.RAZORPAY_ENABLED === 'true'
const configured = () => Boolean(process.env.RAZORPAY_KEY_ID?.trim().startsWith('rzp_test_') && process.env.RAZORPAY_KEY_SECRET?.trim() && process.env.RAZORPAY_WEBHOOK_SECRET?.trim())
const client = () => new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID.trim(), key_secret: process.env.RAZORPAY_KEY_SECRET.trim() })
const validSignature = (payload, signature, secret) => {
    if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature) || !secret) return false
    const expected = crypto.createHmac('sha256', secret).update(payload).digest()
    return crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'))
}
const fail = (res, status, message) => res.status(status).json({ success: false, message })

export const paymentRazorpay = async (req, res) => {
    if (!enabled() || !configured()) return disabled(res)
    const { appointmentId } = req.body || {}
    if (!mongoose.isValidObjectId(appointmentId)) return fail(res, 400, 'Invalid appointment')
    try {
        const appointment = await appointmentModel.findOne({ _id: appointmentId, userId: req.user.id })
        if (!appointment) return fail(res, 404, 'Appointment not found')
        if (appointment.cancelled || appointment.isCompleted || appointment.payment) return fail(res, 409, 'Appointment cannot be paid')
        const amount = Math.round(appointment.amount * 100)
        if (!Number.isSafeInteger(amount) || amount <= 0) return fail(res, 400, 'Invalid appointment amount')
        const currency = (process.env.CURRENCY || 'INR').trim().toUpperCase()
        let order = await paymentOrderModel.findOne({ appointmentId })
        let created = false
        if (!order) {
            try {
                order = await paymentOrderModel.create({ appointmentId, userId: req.user.id, amount, currency })
                created = true
            } catch (error) {
                if (error.code !== 11000) throw error
                order = await paymentOrderModel.findOne({ appointmentId })
            }
        }
        if (!order || order.userId !== req.user.id || order.amount !== amount || order.currency !== currency) return fail(res, 409, 'Payment order unavailable')
        if (created) {
            try {
                const remote = await client().orders.create({ amount, currency, receipt: String(appointmentId) })
                order.orderId = remote.id
                order.status = 'created'
                await order.save()
            } catch (error) {
                // An ambiguous gateway failure must not create another payable order automatically.
                await paymentOrderModel.updateOne({ _id: order._id }, { $set: { status: 'error' } })
                throw error
            }
        }
        if (order.status !== 'created') return fail(res, 409, 'Payment order is being prepared or requires support')
        return res.json({ success: true, order: { id: order.orderId, amount: order.amount, currency: order.currency } })
    } catch {
        return fail(res, 500, 'Unable to create payment order')
    }
}

export const settle = async (order, payment) => {
    if (!payment || payment.status !== 'captured' || payment.order_id !== order.orderId || payment.amount !== order.amount || payment.currency !== order.currency || typeof payment.id !== 'string') return false
    const session = await mongoose.startSession()
    try {
        let settled = false
        await session.withTransaction(async () => {
            settled = false
            const current = await paymentOrderModel.findOne({ _id: order._id, orderId: payment.order_id }).session(session)
            if (!current || current.amount !== payment.amount || current.currency !== payment.currency || (current.paymentId && current.paymentId !== payment.id)) return
            const appointment = await appointmentModel.findOne({ _id: current.appointmentId, userId: current.userId }).session(session)
            if (!appointment) throw new Error('Appointment missing during payment settlement')
            if (current.status === 'paid') {
                if (current.paymentId !== payment.id || !appointment.payment) throw new Error('Payment requires reconciliation')
                settled = true
                return
            }
            if (current.status !== 'created' || appointment.payment) return
            // A captured payment must be recorded even if cancellation raced with capture.
            // A cancelled paid appointment requires a separate refund/reconciliation workflow.
            const changed = await appointmentModel.updateOne({ _id: current.appointmentId, userId: current.userId, payment: { $ne: true } }, { $set: { payment: true } }, { session })
            if (changed.matchedCount !== 1) throw new Error('Appointment payment state changed')
            const updated = await paymentOrderModel.updateOne({ _id: current._id, status: 'created', $or: [{ paymentId: { $exists: false } }, { paymentId: payment.id }] }, { $set: { paymentId: payment.id, status: 'paid' } }, { session })
            if (updated.matchedCount !== 1) throw new Error('Payment order state changed')
            settled = true
        })
        return settled
    } finally { await session.endSession() }
}

export const verifyRazorpay = async (req, res) => {
    if (!enabled() || !configured()) return disabled(res)
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {}
    if (typeof orderId !== 'string' || typeof paymentId !== 'string' || !validSignature(`${orderId}|${paymentId}`, signature, process.env.RAZORPAY_KEY_SECRET.trim())) return fail(res, 400, 'Invalid payment verification')
    try {
        const order = await paymentOrderModel.findOne({ orderId, userId: req.user.id })
        if (!order) return fail(res, 404, 'Payment order not found')
        const payment = await client().payments.fetch(paymentId)
        if (!await settle(order, payment)) return fail(res, 400, 'Payment not captured or does not match order')
        return res.json({ success: true, message: 'Payment verified' })
    } catch {
        return fail(res, 500, 'Unable to verify payment')
    }
}

export const razorpayWebhook = async (req, res) => {
    if (!enabled() || !configured()) return disabled(res)
    if (!Buffer.isBuffer(req.body) || !validSignature(req.body, req.get('x-razorpay-signature'), process.env.RAZORPAY_WEBHOOK_SECRET.trim())) return fail(res, 400, 'Invalid webhook signature')
    let event
    try { event = JSON.parse(req.body.toString('utf8')) } catch { return fail(res, 400, 'Invalid webhook payload') }
    if (event.event !== 'payment.captured') return res.json({ success: true })
    try {
        if (mongoose.connection.readyState !== 1) return fail(res, 503, 'Database unavailable')
        const payment = event.payload?.payment?.entity
        if (!payment || typeof payment.order_id !== 'string') return fail(res, 400, 'Invalid webhook payload')
        const order = await paymentOrderModel.findOne({ orderId: payment.order_id })
        if (!order || !await settle(order, payment)) return fail(res, 400, 'Payment does not match order')
        return res.json({ success: true })
    } catch {
        return fail(res, 500, 'Unable to process webhook')
    }
}
