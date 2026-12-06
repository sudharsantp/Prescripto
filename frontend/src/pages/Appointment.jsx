import React, { useContext, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import { assets } from '../assets/assets'
import RelatedDoctors from '../components/RelatedDoctors'
import DemoCheckout from '../components/DemoCheckout'
import { toast } from 'react-toastify'
import axios from 'axios'

// Booking times are clinic-local (Asia/Kolkata), regardless of the visitor's timezone.
const normalizeTime = (value = '') => {
  const match = String(value).trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i)
  if (!match) return ''
  let hour = Number(match[1])
  if (match[3]) hour = hour % 12 + (match[3].toLowerCase() === 'pm' ? 12 : 0)
  return `${String(hour).padStart(2, '0')}:${match[2]}`
}

const Appointment = () => {
  const { docId } = useParams()
  const { doctors, doctorsLoading, doctorsError, getDoctorsData, currencySymbol, backendUrl, token, isDemoMode } = useContext(AppContext)
  const dayOfWeek = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
  const navigate = useNavigate()

  const [docInfo, setDocInfo] = useState(null)
  const [docSlots, setDocSlots] = useState([])
  const [slotIndex, setSlotIndex] = useState(0)
  const [slotTime, setSlotTime] = useState('')
  const [booking, setBooking] = useState(false)
  const [demoCheckout, setDemoCheckout] = useState(null)
  const [demoStatus, setDemoStatus] = useState('')
  const bookingButton = useRef(null)
  const bookingRef = useRef(false)

  useEffect(() => {
    const foundDoc = doctors.find(doc => doc._id === docId) || null
    setDocInfo(foundDoc)
  }, [doctors, docId])

  useEffect(() => {
    setDemoCheckout(null)
    setDemoStatus('')
  }, [docId])

  useEffect(() => {
    if (!docInfo) {
      setDocSlots([])
      return
    }

    const today = new Date(Date.now() + 330 * 60 * 1000)
    const allSlots = []

    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(today)
      currentDate.setUTCDate(today.getUTCDate() + i)

      const endTime = new Date(currentDate)
      endTime.setUTCHours(21, 0, 0, 0)

      if (i === 0) {
        const nextHalfHour = Math.ceil((today.getUTCHours() * 60 + today.getUTCMinutes() + 1) / 30) * 30
        currentDate.setUTCHours(0, Math.max(600, nextHalfHour), 0, 0)
      } else {
        currentDate.setUTCHours(10, 0, 0, 0)
      }

      const timeSlots = []
      while (currentDate < endTime) {
        const formattedTime = `${String(currentDate.getUTCHours()).padStart(2, '0')}:${String(currentDate.getUTCMinutes()).padStart(2, '0')}`
        const day = currentDate.getUTCDate()
        const month = currentDate.getUTCMonth() + 1
        const year = currentDate.getUTCFullYear()

        const slotDate = day + '_' + month + '_' + year
        const bookedForDay = docInfo.slots_booked?.[slotDate]
        const isSlotAvailable = !(Array.isArray(bookedForDay) && bookedForDay.some(value => normalizeTime(value) === formattedTime))

        if (isSlotAvailable) {
          timeSlots.push({
            datetime: new Date(currentDate),
            time: formattedTime
          })
        }

        currentDate.setUTCMinutes(currentDate.getUTCMinutes() + 30)
      }

      allSlots.push(timeSlots)
    }

    const firstAvailableDay = allSlots.findIndex((daySlots) => daySlots.length > 0)
    setDocSlots(allSlots)
    setSlotIndex(firstAvailableDay >= 0 ? firstAvailableDay : 0)
    setSlotTime('')
  }, [docInfo])

  const bookAppointment = async () => {
    if (bookingRef.current) return
    if (!isDemoMode && !token) {
      toast.warn('Login to book appointment')
      return navigate('/login')
    }

    const selectedDaySlots = docSlots[slotIndex]
    if (!selectedDaySlots || selectedDaySlots.length === 0) {
      toast.warn('No slots available for the selected date')
      return
    }

    if (!slotTime) {
      toast.warn('Please select a time slot')
      return
    }

    if (!docInfo.available) {
      toast.warn('This doctor is currently unavailable')
      return
    }

    if (isDemoMode) {
      const date = selectedDaySlots.find(({ time }) => time === slotTime)?.datetime
      if (!date) return
      setDemoStatus('')
      setDemoCheckout({
        doctor: docInfo.name,
        date: new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'UTC' }).format(date),
        time: slotTime,
        fee: `${currencySymbol}${docInfo.fees}`
      })
      return
    }

    bookingRef.current = true
    setBooking(true)
    try {
      const date = selectedDaySlots[0].datetime
      const day = date.getUTCDate()
      const month = date.getUTCMonth() + 1
      const year = date.getUTCFullYear()

      const slotDate = day + '_' + month + '_' + year
      const { data } = await axios.post(
        backendUrl + '/api/user/book-appointment',
        { docId, slotDate, slotTime },
        { headers: { token } }
      )
      if (data.success) {
        toast.success(data.message)
        getDoctorsData()
        navigate('/my-appointments')
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error?.response?.data?.message || error.message)
    } finally {
      bookingRef.current = false
      setBooking(false)
    }
  }

  if (doctorsLoading && !docInfo) {
    return (
      <div className='py-16 text-center text-gray-600'>
        <p>Loading doctor details...</p>
      </div>
    )
  }

  if (doctorsError && !docInfo) {
    return (
      <div className='my-10 border border-red-200 bg-red-50 rounded-xl p-6 text-center'>
        <p className='text-gray-800 font-medium'>Unable to load doctor details</p>
        <p className='text-sm text-gray-600 mt-1'>{doctorsError}</p>
        <button
          onClick={getDoctorsData}
          className='mt-4 bg-primary text-white text-sm px-6 py-2 rounded-full'
        >
          Retry
        </button>
      </div>
    )
  }

  if (!docInfo) {
    return (
      <div className='my-10 border border-gray-200 rounded-xl p-8 text-center text-gray-600'>
        <p className='text-lg font-medium text-gray-800'>Doctor not found</p>
        <p className='text-sm mt-1'>The requested doctor profile is unavailable.</p>
        <button
          onClick={() => navigate('/Doctor')}
          className='mt-4 bg-primary text-white text-sm px-6 py-2 rounded-full'
        >
          Browse All Doctors
        </button>
      </div>
    )
  }

  const currentDaySlots = docSlots[slotIndex] || []

  return (
    <div>
      {/*--------Doctor Details ---------*/}
      <div className='flex flex-col sm:flex-row gap-4'>
        <div>
          <img className='bg-blue-700 w-full sm:max-w-72 rounded-lg ' src={docInfo.image} alt={docInfo.name} />
        </div>
        <div className='flex-1 border border-gray-400 rounded-lg p-8 py-7 bg-white mx-2 sm:mx-0 mt-[-80px] sm:mt-0'>
          {/*----- Doc Info ----*/}
          <p className='flex items-center gap-2 text-2xl font-medium text-gray-900'>{docInfo.name} {!isDemoMode && <img className='w-5' src={assets.verified_icon} alt="" />}</p>
          <div className='flex items-center gap-2 text-sm mt-1 text-gray-600'>
            <p>{docInfo.degree} - {docInfo.speciality}</p>
            <button className='py-0.5 px-2 border text-xs rounded-full'>{docInfo.experience}</button>
          </div>
          {/*-----Doctor About-----*/}
          <div>
            <p className='flex items-center gap-1 text-sm font-medium text-gray-900 mt-3'>About <img src={assets.info_icon} alt="" /></p>
            <p className='text-sm text-gray-500 max-w-[700px] mt-1'>{docInfo.about}</p>
          </div>
          <p className='text-gray-500 font-medium mt-4'>
            Appointment fee:<span className='text-gray-600 font-semibold'>{currencySymbol}{docInfo.fees}</span>
          </p>
        </div>
      </div>
      {/*-----Booking slots----*/}
      <div className='sm:ml-72 sm:pl-4 mt-4 font-medium text-gray-700'>
        <p>Booking Slots</p>
        <div className='flex gap-3 items-center w-full overflow-x-scroll mt-4'>
          {docSlots.map((item, index) => (
            item.length > 0 && (
              <button type='button'
                aria-pressed={slotIndex === index}
                onClick={() => { setSlotIndex(index); setSlotTime(''); setDemoStatus('') }}
                className={`text-center py-6 min-w-16 rounded-full cursor-pointer ${slotIndex === index ? 'bg-primary text-white' : 'border border-gray-200'}`}
                key={index}
              >
                <span className='block'>{dayOfWeek[item[0].datetime.getUTCDay()]}</span>
                <span className='block'>{item[0].datetime.getUTCDate()}</span>
              </button>
            )
          ))}
        </div>
        <div className='flex items-center gap-3 w-full overflow-x-scroll mt-4'>
          {currentDaySlots.length > 0 ? currentDaySlots.map((item, index) => (
            <button type='button'
              aria-pressed={item.time === slotTime}
              onClick={() => { setSlotTime(item.time); setDemoStatus('') }}
              className={`text-sm font-light flex-shrink-0 px-5 py-2 rounded-full cursor-pointer ${item.time === slotTime ? 'bg-primary text-white' : 'text-gray-400 border border-gray-300'}`}
              key={index}
            >
              {item.time.toLowerCase()}
            </button>
          )) : (
            <p className='text-sm text-gray-400 font-light'>No available slots for this day.</p>
          )}
        </div>
        <button ref={bookingButton} onClick={bookAppointment} disabled={booking || !docInfo.available} className='bg-primary text-white text-sm font-light px-14 py-3 rounded-full my-6 disabled:opacity-50'>{booking ? 'Booking...' : docInfo.available ? (isDemoMode ? 'Continue to simulated checkout' : 'Book an Appointment') : 'Doctor unavailable'}</button>
        {demoStatus && <p role='status' className='text-sm text-gray-700 mb-6'>{demoStatus}</p>}
        {isDemoMode && demoCheckout && (
          <DemoCheckout appointment={demoCheckout} onClose={(success) => {
            setDemoCheckout(null)
            setDemoStatus(success ? '' : 'Simulated payment cancelled. No actual appointment or payment has been processed.')
            bookingButton.current?.focus()
          }} />
        )}
      </div>
      {/*-----Listing Related Doctors-----*/}
      <RelatedDoctors docId={docId} speciality={docInfo.speciality} />
    </div>
  )
}

export default Appointment
