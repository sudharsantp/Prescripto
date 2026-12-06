import { doctors } from './assets/assets'

export const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true'

// These profiles are fictional and are not associated with real practitioners.
export const demoDoctors = doctors.map((doctor, index) => ({
  _id: doctor._id,
  image: doctor.image,
  name: `Demo Doctor ${String(index + 1).padStart(2, '0')}`,
  speciality: doctor.speciality,
  degree: 'Fictional profile',
  experience: 'Demo',
  about: 'This fictional profile is provided for demonstration purposes only.',
  fees: 500,
  address: { line1: 'Fictional clinic', line2: 'Demonstration only' },
  available: true,
  slots_booked: {}
}))
