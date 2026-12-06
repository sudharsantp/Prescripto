import test from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import doctorModel from '../models/doctorModel.js'
import appointmentModel from '../models/appointmentModel.js'
import { canonicalTime, validDate, cancel, book } from '../services/appointments.js'
import userModel from '../models/userModel.js'

test('canonical times preserve legacy 12-hour and 24-hour slots', () => {
    for (const value of ['2:30 PM', '02:30 pm', '14:30', '2:30\u202fPM']) assert.equal(canonicalTime(value), '14:30')
    assert.equal(canonicalTime('12:00 AM'), '00:00')
    assert.equal(canonicalTime('12:00 PM'), '12:00')
    for (const value of ['24:00', '00:30 PM', '1:60', 'bad', null]) assert.equal(canonicalTime(value), null)
    assert.equal(validDate('29_2_2024'), true)
    assert.equal(validDate('29_2_2025'), false)
    assert.equal(validDate('01_2_2024'), false)
})

test('cancellation scopes ownership and releases legacy equivalents inside the transaction', async t => {
    const session = { withTransaction: async fn => fn(), endSession: async () => {} }
    t.mock.method(mongoose, 'startSession', async () => session)
    const id = '507f1f77bcf86cd799439011'
    let filter, released, updated
    t.mock.method(appointmentModel, 'findOne', query => {
        filter = query
        return { session: async () => ({ _id: id, docId: id, slotDate: '6_12_2026', slotTime: '14:30' }) }
    })
    t.mock.method(doctorModel, 'findById', () => ({ session: async () => ({ _id: id, slots_booked: { '6_12_2026': ['2:30 PM', '14:30', '15:00'] } }) }))
    t.mock.method(appointmentModel, 'updateOne', async (...args) => { updated = args })
    t.mock.method(doctorModel, 'updateOne', async (...args) => { released = args })
    await cancel({ appointmentId: id, userId: 'owner' })
    assert.equal(filter.userId, 'owner')
    assert.equal(updated[2].session, session)
    assert.deepEqual(released[1].$pull['slots_booked.6_12_2026'].$in, ['2:30 PM', '14:30'])
    assert.equal(released[2].session, session)
})

test('cancellation rejects a non-owner without changing slots', async t => {
    const session = { withTransaction: async fn => fn(), endSession: async () => {} }
    t.mock.method(mongoose, 'startSession', async () => session)
    t.mock.method(appointmentModel, 'findOne', () => ({ session: async () => null }))
    const update = t.mock.method(doctorModel, 'updateOne', async () => {})
    await assert.rejects(cancel({ appointmentId: '507f1f77bcf86cd799439011', docId: 'other' }), /not found/)
    assert.equal(update.mock.callCount(), 0)
})

test('booking rejects expired slots and legacy-format conflicts', async t => {
    const id = '507f1f77bcf86cd799439011'
    await assert.rejects(book({userId:id, docId:id, slotDate:'1_1_2000', slotTime:'10:00'}), /expired/)
    const future = new Date(Date.now() + 330 * 60000 + 86400000)
    const date = `${future.getUTCDate()}_${future.getUTCMonth()+1}_${future.getUTCFullYear()}`
    const session = { withTransaction: async fn => fn(), endSession: async () => {} }
    t.mock.method(mongoose, 'startSession', async () => session)
    t.mock.method(doctorModel, 'findById', () => ({select: () => ({session: async () => ({available:true, slots_booked:{[date]:['2:30 PM']}})})}))
    t.mock.method(userModel, 'findById', () => ({select: () => ({session: async () => ({})})}))
    const update = t.mock.method(doctorModel, 'updateOne', async () => ({}))
    await assert.rejects(book({userId:id, docId:id, slotDate:date, slotTime:'14:30'}), /Slot not available/)
    assert.equal(update.mock.callCount(), 0)
})
