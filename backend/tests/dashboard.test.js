import test from 'node:test'
import assert from 'node:assert/strict'
import appointmentModel from '../models/appointmentModel.js'
import { doctorDashboard, appointmentComplete } from '../controllers/doctorController.js'
import { createApp } from '../server.js'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'

test('doctor dashboard scopes appointments and computes distinct patients and earnings', async t => {
  const find = t.mock.method(appointmentModel, 'find', async () => [
    { userId:'a', amount:100, isCompleted:true },
    { userId:'a', amount:200, payment:true },
    { userId:'b', amount:300 }
  ])
  let body
  await doctorDashboard({docId:'doctor-a'}, {json: value => {body = value}})
  assert.deepEqual(find.mock.calls[0].arguments[0], {docId:'doctor-a'})
  assert.equal(body.dashData.earnings, 300)
  assert.equal(body.dashData.patients, 2)
  assert.equal(body.dashData.appointments, 3)
})

test('admin doctor management rejects patient tokens and non-image uploads', async () => {
  const previous = process.env.JWT_SECRET
  const state = mongoose.connection.readyState
  process.env.JWT_SECRET = 'isolated-test-secret'
  mongoose.connection.readyState = 1
  const server = createApp().listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try {
    const url = `http://127.0.0.1:${server.address().port}/api/admin/add-doctor`
    const form = new FormData()
    form.append('image', new Blob(['not an image'], {type:'text/plain'}), 'test.txt')
    const patient = jwt.sign({id:'patient',role:'user'}, process.env.JWT_SECRET)
    const admin = jwt.sign({role:'admin'}, process.env.JWT_SECRET)
    assert.equal((await fetch(url, {method:'POST',headers:{atoken:patient},body:form})).status, 401)
    assert.equal((await fetch(url, {method:'POST',headers:{atoken:admin},body:form})).status, 400)
  } finally {
    await new Promise(resolve => server.close(resolve))
    mongoose.connection.readyState = state
    if (previous === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previous
  }
})

test('doctor completion includes doctor ownership in the update', async t => {
  const update = t.mock.method(appointmentModel, 'findOneAndUpdate', async () => null)
  let body
  await appointmentComplete({docId:'doctor-a',body:{appointmentId:'appointment'}}, {json: value => {body = value}})
  assert.equal(update.mock.calls[0].arguments[0].docId, 'doctor-a')
  assert.equal(body.success, false)
})
