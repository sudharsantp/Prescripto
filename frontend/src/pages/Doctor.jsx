import React, { useContext, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AppContext } from '../context/AppContext'

const SPECIALITIES = [
  'General physician',
  'Gynecologist',
  'Dermatologist',
  'Pediatricians',
  'Neurologist',
  'Gastroenterologist'
]

const normalizeSpeciality = (value = '') => {
  try {
    return decodeURIComponent(value).trim().toLowerCase()
  } catch {
    return String(value).trim().toLowerCase()
  }
}

const Doctor = () => {
  const { speciality } = useParams()
  const [filterDoc, setFilterDoc] = useState([])
  const [showFilter, setShowFilter] = useState(false)
  const navigate = useNavigate()

  const { doctors, doctorsLoading, doctorsError, doctorsStatus, getDoctorsData } = useContext(AppContext)
  const activeSpeciality = normalizeSpeciality(speciality)

  useEffect(() => {
    if (activeSpeciality) {
      setFilterDoc(
        doctors.filter((doc) => normalizeSpeciality(doc.speciality) === activeSpeciality)
      )
    } else {
      setFilterDoc(doctors)
    }
  }, [doctors, activeSpeciality])

  return (
    <div>
      <p className='text-gray-600'>Browse through the doctors specialist.</p>
      <div className='flex flex-col sm:flex-row items-start gap-5 mt-5'>
        <button
          className={`py-1 px-3 border rounded text-sm transition-all sm:hidden ${showFilter ? 'bg-primary text-white' : ''}`}
          onClick={() => setShowFilter(prev => !prev)}
        >
          Filters
        </button>
        <div className={`flex flex-col gap-4 text-sm text-gray-600 ${showFilter ? 'flex' : 'hidden sm:flex'}`}>
          {SPECIALITIES.map((item) => {
            const isActive = activeSpeciality === normalizeSpeciality(item)
            return (
              <p
                key={item}
                onClick={() => isActive ? navigate('/Doctor') : navigate(`/Doctor/${item}`)}
                className={`w-[94vw] sm:w-auto pl-3 py-1.5 pr-16 border border-gray-300 rounded transition-all cursor-pointer ${isActive ? 'bg-indigo-100 text-black' : ''}`}
              >
                {item === 'General physician' ? 'General Physician' : item}
              </p>
            )
          })}
        </div>

        <div className='w-full'>
          {doctorsLoading ? (
            <div>
              <p className='text-sm text-gray-500 mb-4'>{doctorsStatus || 'Loading doctors... Initial server wake-up may take a few seconds.'}</p>
              <div className='w-full grid grid-cols-auto gap-4 gap-y-6'>
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div key={idx} className='border border-blue-100 rounded-xl overflow-hidden animate-pulse'>
                    <div className='bg-blue-50 h-48 w-full' />
                    <div className='p-4 space-y-2'>
                      <div className='h-3 w-20 bg-gray-200 rounded' />
                      <div className='h-5 w-3/4 bg-gray-200 rounded' />
                      <div className='h-3 w-1/2 bg-gray-200 rounded' />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : doctorsError ? (
            <div className='border border-red-200 bg-red-50 rounded-xl p-6 text-center'>
              <p className='text-gray-800 font-medium'>Unable to load doctors</p>
              <p className='text-sm text-gray-600 mt-1'>{doctorsError}</p>
              <button
                onClick={getDoctorsData}
                className='mt-4 bg-primary text-white text-sm px-6 py-2 rounded-full'
              >
                Retry
              </button>
            </div>
          ) : filterDoc.length === 0 ? (
            <div className='border border-gray-200 rounded-xl p-8 text-center text-gray-600'>
              <p className='font-medium text-gray-800'>
                {activeSpeciality ? 'No doctors found for this speciality.' : 'No doctors available right now.'}
              </p>
              <div className='mt-4 flex justify-center gap-3'>
                {activeSpeciality && (
                  <button
                    onClick={() => navigate('/Doctor')}
                    className='bg-primary text-white text-sm px-6 py-2 rounded-full'
                  >
                    Show All Doctors
                  </button>
                )}
                <button
                  onClick={getDoctorsData}
                  className='border border-gray-300 text-gray-700 text-sm px-6 py-2 rounded-full'
                >
                  Refresh
                </button>
              </div>
            </div>
          ) : (
            <div className='w-full grid grid-cols-auto gap-4 gap-y-6'>
              {filterDoc.map((item, index) => (
                <div
                  onClick={() => navigate(`/Appointment/${item._id}`)}
                  className='border border-blue-200 rounded-xl overflow-hidden cursor-pointer hover:translate-y-[-10px] transition-all duration-500'
                  key={item._id || index}
                >
                  <img className='bg-blue-100' src={item.image} alt={item.name} />
                  <div className='p-4'>
                    <div className={`flex items-center gap-2 text-sm text-center ${item.available ? 'text-green-500' : 'text-gray-500'}`}>
                      <p className={`w-2 h-2 ${item.available ? 'bg-green-500' : 'bg-gray-500'} rounded-full`}></p>
                      <p>{item.available ? 'Available' : 'Not Available'}</p>
                    </div>
                    <p className='text-gray-900 text-lg font-medium'>{item.name}</p>
                    <p className='text-gray-600 text-sm font-sans'>{item.speciality}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Doctor
