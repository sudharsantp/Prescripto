import multer from 'multer'

const upload = multer({
    storage: multer.diskStorage({}),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
            return callback(new Error('Please upload a JPEG, PNG or WebP image'))
        }
        callback(null, true)
    }
})

// Return upload validation errors in the same JSON format as the API.
export default {
    single: (field) => (req, res, next) => upload.single(field)(req, res, (error) => {
        if (error) return res.status(400).json({ success: false, message: error.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller' : error.message })
        next()
    })
}
