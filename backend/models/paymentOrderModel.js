import mongoose from 'mongoose'

// One durable order per appointment prevents concurrent requests creating multiple charges.
const paymentOrderSchema = new mongoose.Schema({
    appointmentId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
    userId: { type: String, required: true },
    orderId: { type: String, unique: true, sparse: true },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    paymentId: String,
    status: { type: String, enum: ['creating', 'created', 'paid', 'error'], default: 'creating' }
}, { timestamps: true })

export default mongoose.models.paymentOrder || mongoose.model('paymentOrder', paymentOrderSchema)
