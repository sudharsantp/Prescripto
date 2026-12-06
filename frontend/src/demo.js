import { doctors } from './assets/assets'

export const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true'

// These profiles are fictional and are not associated with real practitioners.
const profiles = [
  ['Aditi Kulkarni', 'MBBS, MD (General Medicine)', '11 years', 'Aditi’s fictional practice focuses on preventive checkups and follow-up visits for adults managing high blood pressure.'],
  ['Meera Nair', 'MBBS, MS (Obstetrics and Gynaecology)', '9 years', 'Meera focuses on menstrual health and helps patients prepare questions for their first prenatal consultation.'],
  ['Rohan Sethi', 'MBBS, MD (Dermatology)', '8 years', 'Rohan’s profile centers on acne and eczema, with an emphasis on keeping skin-care routines manageable.'],
  ['Kavya Menon', 'MBBS, MD (Paediatrics)', '12 years', 'Kavya focuses on early childhood growth and makes room for parents’ questions about sleep and feeding.'],
  ['Arjun Rao', 'MBBS, DM (Neurology)', '13 years', 'Arjun takes an interest in recurring headaches and uses symptom timelines to guide discussions about migraine.'],
  ['Nisha Deshpande', 'MBBS, DNB (Neurology)', '10 years', 'Nisha’s fictional caseload includes epilepsy follow-ups and conversations with families about tracking symptoms.'],
  ['Kabir Mehta', 'MBBS, DNB (Family Medicine)', '7 years', 'Kabir focuses on everyday illnesses and helps adults organize questions for routine health reviews.'],
  ['Ananya Bose', 'MBBS, DNB (Obstetrics and Gynaecology)', '14 years', 'Ananya’s interests include perimenopause and explaining what patients can expect at a follow-up visit.'],
  ['Devika Iyer', 'MBBS, MD (Dermatology)', '6 years', 'Devika focuses on contact dermatitis and discusses how changes at work or home can affect the skin.'],
  ['Sameer Joshi', 'MBBS, DNB (Paediatrics)', '9 years', 'Sameer is interested in school-age health and gives children time to describe their concerns in their own words.'],
  ['Neel Shah', 'MBBS, DM (Neurology)', '15 years', 'Neel focuses on movement disorders and asks how symptoms affect everyday activities such as writing and walking.'],
  ['Ishita Bhat', 'MBBS, DNB (Neurology)', '8 years', 'Ishita is interested in nerve-related symptoms and takes time to explain the purpose of a neurological examination.'],
  ['Vikram Anand', 'MBBS, MD (General Medicine)', '16 years', 'Vikram’s profile emphasizes continuity of care for older adults and making medication reviews easier to follow.'],
  ['Tara Mukherjee', 'MBBS, MS (Obstetrics and Gynaecology)', '10 years', 'Tara focuses on postpartum follow-up and encourages patients to raise concerns about their own recovery.'],
  ['Adil Fernandes', 'MBBS, DNB (Dermatology)', '11 years', 'Adil takes an interest in scalp and hair concerns, starting with when symptoms appeared and how they have changed.']
]

export const demoDoctors = doctors.map((doctor, index) => ({
  _id: doctor._id,
  image: doctor.image,
  name: `Dr. ${profiles[index][0]}`,
  speciality: doctor.speciality,
  degree: profiles[index][1],
  experience: profiles[index][2],
  about: profiles[index][3],
  fees: 500,
  address: { line1: 'Fictional clinic', line2: 'Demonstration only' },
  available: true,
  slots_booked: {}
}))
