import { v2 as cloudinary } from 'cloudinary'

const connectCloudinary = () => {
    const cloudName = process.env.CLOUDINARY_NAME?.trim()
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim()
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim()

    if (!cloudName || !apiKey || !apiSecret) {
        console.warn('Cloudinary configuration incomplete: image uploads will fail until CLOUDINARY_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are configured.')
        return false
    }

    cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret
    })

    return true
}

export default connectCloudinary
