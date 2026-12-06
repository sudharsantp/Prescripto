import mongoose from 'mongoose'
import doctorModel from '../models/doctorModel.js'
import userModel from '../models/userModel.js'
import appointmentModel from '../models/appointmentModel.js'

// Times are clinic wall-clock times in Asia/Kolkata, never browser-local instants.
export function canonicalTime(value) {
    if (typeof value !== 'string') return null
    const match = value.trim().replace(/[\u200e\u200f\u202f\u00a0]/g, ' ').match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i)
    if (!match) return null
    let hour = Number(match[1]); const minute = Number(match[2]); const period = match[3]?.toUpperCase()
    if (minute > 59 || (period ? hour < 1 || hour > 12 : hour > 23)) return null
    if (period) hour = hour % 12 + (period === 'PM' ? 12 : 0)
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

export function validDate(value) {
    if (typeof value !== 'string' || !/^[1-9]\d?_[1-9]\d?_\d{4}$/.test(value)) return false
    const [day, month, year] = value.split('_').map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))
    return year >= 1000 && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

async function transaction(work) {
    const session = await mongoose.startSession()
    try {
        let result
        await session.withTransaction(async () => { result = await work(session) })
        return result
    } finally { await session.endSession() }
}

export async function book({ userId, docId, slotDate, slotTime }) {
    const time = canonicalTime(slotTime)
    if (!mongoose.isValidObjectId(docId) || !validDate(slotDate) || !time) throw new Error('Invalid appointment details')
    const [day, month, year] = slotDate.split('_').map(Number)
    const [hour, minute] = time.split(':').map(Number)
    const clinicNow = new Date(Date.now() + 330 * 60000)
    const clinicToday = Date.UTC(clinicNow.getUTCFullYear(), clinicNow.getUTCMonth(), clinicNow.getUTCDate())
    const clinicDay = Date.UTC(year, month - 1, day)
    const slotInstant = clinicDay + (hour * 60 + minute - 330) * 60000
    if (clinicDay < clinicToday || clinicDay > clinicToday + 6 * 86400000 || hour < 10 || hour >= 21 || ![0, 30].includes(minute) || slotInstant <= Date.now()) throw new Error('Invalid or expired appointment slot')
    return transaction(async session => {
        const doctor = await doctorModel.findById(docId).select('-password').session(session)
        if (!doctor || !doctor.available) throw new Error('Doctor not available')
        const user = await userModel.findById(userId).select('-password').session(session)
        if (!user) throw new Error('User not found')
        const slots = doctor.slots_booked || {}
        const booked = slots[slotDate] || []
        if (!Array.isArray(booked)) throw new Error('Invalid booked slots')
        if (booked.some(value => canonicalTime(value) === time)) throw new Error('Slot not available')
        // Updating the doctor document serializes competing reservations in the transaction.
        const updated = await doctorModel.updateOne({ _id: docId, available: true }, { $push: { [`slots_booked.${slotDate}`]: time } }, { session })
        if (updated.matchedCount !== 1) throw new Error('Doctor not available')
        const { name, image, speciality, degree, address, fees } = doctor.toObject()
        const patient = user.toObject()
        const userData = { name: patient.name, image: patient.image, dob: patient.dob }
        const docData = { name, image, speciality, degree, address, fees }
        await appointmentModel.create([{ userId, docId, slotDate, slotTime: time, userData, docData, amount: doctor.fees, date: Date.now() }], { session })
    })
}

export async function cancel({ appointmentId, userId, docId }) {
    if (!mongoose.isValidObjectId(appointmentId)) throw new Error('Appointment not found')
    return transaction(async session => {
        const filter = { _id: appointmentId }
        if (userId != null) filter.userId = userId
        if (docId != null) filter.docId = docId
        const appointment = await appointmentModel.findOne(filter).session(session)
        if (!appointment) throw new Error('Appointment not found')
        if (appointment.cancelled) return
        if (appointment.isCompleted) throw new Error('Completed appointment cannot be cancelled')
        const doctor = await doctorModel.findById(appointment.docId).session(session)
        if (!doctor) throw new Error('Doctor not found')
        const booked = doctor.slots_booked?.[appointment.slotDate] || []
        if (!Array.isArray(booked)) throw new Error('Invalid booked slots')
        const time = canonicalTime(appointment.slotTime)
        if (!time || !validDate(appointment.slotDate)) throw new Error('Invalid appointment slot')
        const matching = booked.filter(value => canonicalTime(value) === time)
        await appointmentModel.updateOne({ _id: appointment._id, cancelled: { $ne: true }, isCompleted: { $ne: true } }, { $set: { cancelled: true } }, { session })
        if (matching.length) await doctorModel.updateOne({ _id: doctor._id }, { $pull: { [`slots_booked.${appointment.slotDate}`]: { $in: matching } } }, { session })
    })
}
