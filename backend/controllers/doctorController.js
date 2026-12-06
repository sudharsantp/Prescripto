import { cancel } from '../services/appointments.js'
import doctorModel from "../models/doctorModel.js"
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import appointmentModel from "../models/appointmentModel.js"

const changeAvailability = async(req,res)=>{
try {
    const {docId} =req.body
    const docData = await doctorModel.findById(docId)
    await doctorModel.findByIdAndUpdate(docId,{available: !docData.available })
    res.json({success:true, message:'Availability Changed'})
    
} catch (error) {
    console.log(error)
    res.json({success:false,message:error.message})
    
}
}
const doctorList = async (req,res) =>{
    try {
        const doctors = await doctorModel.find({}).select(['-password','-email'])
        res.json({success:true,doctors})
        
    } catch (error) {
        res.status(500).json({success:false,message:'Unable to load doctors'})
    }

}
//api for doctor login
const loginDoctor = async (req,res)=>{
    try {
        const {email,password }=req.body
        const doctor = await doctorModel.findOne({email})
        if (!doctor) {
            return res.json({success:false,message:'Invalid credentials'})
            
        }
        const isMatch = await bcrypt.compare(password,doctor.password)
       if (isMatch) {
        const token = jwt.sign({id:doctor._id, role: 'doctor'},process.env.JWT_SECRET, { expiresIn: '1d' })
        res.json({success:true,token})
       }
       else{
        res.json({success:false,message:'Invalid credentials'})
       }


    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }
}
//api to get doctor appointments in doctor panel
const appointmentsDoctor = async (req,res)=>{
    try {
        const docId = req.docId;
       const appointments = await appointmentModel.find({docId})
       res.json({success:true,appointments})
    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }
}
//api to cancel the appointment in doctor panel
const appointmentComplete = async (req,res)=>{
    try {
        const {appointmentId} = req.body
        const docId = req.docId;
       const appointmentData = await appointmentModel.findOneAndUpdate(
        { _id: appointmentId, docId, cancelled: { $ne: true }, isCompleted: { $ne: true } },
        { $set: { isCompleted: true } }
       )
       if (appointmentData) {
        return res.json({success:true,message:'Appointment Completed'})
       }
       else
       {
        return res.json({success:false,message:'Mark Failed'})
       }



    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }
}
//api to cancel the appointment for doctor panel
const appointmentCancel = async (req, res) => {
    try {
        await cancel({ appointmentId: req.body.appointmentId, docId: req.docId })
        res.json({ success: true, message: 'Appointment Cancelled' })
    } catch (error) { res.json({ success: false, message: error.message }) }
}
//api to get dashboard
const doctorDashboard = async (req,res)=>{
    try {
        const docId = req.docId
        
        const appointments = await appointmentModel.find({docId})
        let earnings =0
        appointments.map((item)=>{
          if (item.isCompleted || item.payment) {
            earnings +=item.amount
          }
        })

        const patients = new Set(appointments.map(item => String(item.userId)))
        const dashData={
            earnings,
            appointments: appointments.length,
            patients: patients.size,
            latestAppointments: [...appointments].reverse().slice(0,5)
        }
        res.json({success:true, dashData})
    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }
}
//api to get doctor profile 
const doctorProfile = async (req,res)=>{
    try {
        
            const docId = req.docId;  
        const profileData = await doctorModel.findById(docId).select('-password')
         

        res.json({success:true, profileData})
    } catch (error) {
          console.log(error)
        res.json({success:false,message:error.message})
    }
}
// api to update the profile data from panel
const updateDoctorProfile = async (req,res)=>{
    try {
        const {fees,address,available} = req.body
        const docId =req.docId
        if (fees === '' || fees == null || !Number.isFinite(Number(fees)) || Number(fees) < 0 || !address || typeof address !== 'object' || Array.isArray(address) || typeof address.line1 !== 'string' || typeof address.line2 !== 'string' || typeof available !== 'boolean') return res.json({success:false,message:'Invalid profile details'})
        await doctorModel.findByIdAndUpdate(docId,{fees,address,available})
        res.json({success:true,message:'Profile Updated'})
    } catch (error) {
         console.log(error)
        res.json({success:false,message:error.message})
    }
}
export {changeAvailability,doctorList,loginDoctor,appointmentsDoctor,appointmentCancel,appointmentComplete,doctorDashboard,doctorProfile,updateDoctorProfile}
