import { book, cancel } from '../services/appointments.js'
import validator from 'validator'
import bcrypt from 'bcryptjs'
import userModel from '../models/userModel.js'
import jwt from 'jsonwebtoken'
import { v2 as cloudinary } from 'cloudinary'
import doctorModel from '../models/doctorModel.js'
import appointmentModel from '../models/appointmentModel.js'
import razorpay from 'razorpay'
import { unlink } from 'node:fs/promises'



//api to register user
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body
        if (!name || !password || !email) {
            return res.json({ success: false, message: "Missing Details" })
        }
        //validating email
        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: "Enter a valid email" })
        }
        //validating strong password
        if (password.length < 8) {
            return res.json({ success: false, message: "Enter a Strong password" })
        }

        //hashing user password
        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const userData = {
            name,
            email,
            password: hashedPassword
        }
        const newUser = new userModel(userData)
        const user = await newUser.save()

        const token = jwt.sign({ id: user._id, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '1d' })
        res.json({ success: true, token })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })

    }
}
//api for user login
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body
        const user = await userModel.findOne({ email })
        if (!user) {
            return res.json({ success: false, message: 'User does not exist' })
        }
        const isMatch = await bcrypt.compare(password, user.password)
        if (isMatch) {
            const token = jwt.sign({ id: user._id, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '1d' })
            res.json({ success: true, token })
        }
        else {
            res.json({ success: false, message: "Invalid credentials" })
        }


    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })

    }
}
//API get user profile data
const getProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const userData = await userModel.findById(userId).select('-password');
        res.json({ success: true, userData });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message });
    }
};
//api to update user profile
const updateProfile = async (req, res) => {
    try {
        const { name, phone, address, dob, gender } = req.body
        const userId = req.user.id
        const imageFile = req.file
        if (!name || !phone || !dob || !gender) {
            return res.json({ success: false, message: "Data Missing" })
        }
        let parsedAddress
        try { parsedAddress = JSON.parse(address) } catch { return res.json({ success: false, message: 'Invalid address' }) }
        if (typeof name !== 'string' || !name.trim() || typeof phone !== 'string' || !phone.trim() || !parsedAddress || typeof parsedAddress !== 'object' || Array.isArray(parsedAddress) || typeof parsedAddress.line1 !== 'string' || typeof parsedAddress.line2 !== 'string' || typeof gender !== 'string' || typeof dob !== 'string' || Number.isNaN(Date.parse(dob)) || new Date(dob) > new Date()) return res.json({ success: false, message: 'Invalid profile details' })
        const updates = { name, phone, address: parsedAddress, dob, gender }
        if (imageFile) {
            //upload to cloud
            const imageUpload = await cloudinary.uploader.upload(imageFile.path, { resource_type: 'image' })
            const imageURL = imageUpload.secure_url

            updates.image = imageURL
        }
        await userModel.findByIdAndUpdate(userId, updates)
        res.json({ success: true, message: "Profile Updated" })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })

    } finally {
        if (req.file?.path) await unlink(req.file.path).catch(() => {})
    }
}
//API to book appointment
const bookAppointment = async (req, res) => {
    try {
        await book({ ...req.body, userId: req.user.id })
        res.json({ success: true, message: 'Appointment Booked' })
    } catch (error) {
        const known = ['Invalid appointment details', 'Invalid or expired appointment slot', 'Doctor not available', 'User not found', 'Slot not available']
        res.status(known.includes(error.message) ? 400 : 500).json({ success: false, message: known.includes(error.message) ? error.message : 'Unable to book appointment' })
    }
}
//api to get user appointments for frontend my-appointments
const listAppointment = async (req, res) => {
    try {
        const userId = req.user.id
        const appointments = await appointmentModel.find({ userId })
        res.json({ success: true, appointments })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}
//api to cancel appointment
const cancelAppointment = async (req, res) => {
    try {
        await cancel({ appointmentId: req.body.appointmentId, userId: req.user.id })
        res.json({ success: true, message: 'Appointment Cancelled' })
    } catch (error) {
        const known = ['Appointment not found', 'Completed appointment cannot be cancelled']
        res.status(known.includes(error.message) ? 400 : 500).json({ success: false, message: known.includes(error.message) ? error.message : 'Unable to cancel appointment' })
    }
}
const getRazorpayInstance = () => {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim()
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim()

    if (!keyId || !keySecret) {
        throw new Error('Razorpay credentials are not configured')
    }

    return new razorpay({
        key_id: keyId,
        key_secret: keySecret
    })
}

const PAYMENTS_DISABLED_MESSAGE = 'Online payment is temporarily disabled while payment verification is being upgraded. Please pay at the clinic.'

//API to make payment of appointment
const paymentRazorpay = async (req, res) => {
    return res.status(503).json({
        success: false,
        message: PAYMENTS_DISABLED_MESSAGE
    })
}

//api to verify razorpay
const verifyRazorpay = async (req, res) => {
    return res.status(503).json({
        success: false,
        message: PAYMENTS_DISABLED_MESSAGE
    })
}
export { registerUser, loginUser, getProfile, updateProfile, bookAppointment, listAppointment, cancelAppointment, paymentRazorpay, verifyRazorpay, getRazorpayInstance }
