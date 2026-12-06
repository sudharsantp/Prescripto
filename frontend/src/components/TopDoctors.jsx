import React, { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'

const TopDoctors = () => {
  const navigate = useNavigate()
  const { doctors, doctorsLoading, doctorsError, getDoctorsData, isDemoMode } = useContext(AppContext)
  return (
    <div className='flex flex-col items-center gap-4 my-16 text-gray-900 md:mx-10'>
      <h1 className='text-3xl font-medium'>{isDemoMode ? 'Featured Demo Doctors' : 'Top Doctors to Book'}</h1>
      <p className='sm:w-1/3 text-center text-sm'>{isDemoMode ? 'Select a fictional profile to try booking.' : 'Browse our list of doctors.'}</p>
      {doctorsLoading ? (
        <div className='w-full grid grid-cols-auto gap-4 pt-5 gap-y-6 px-3 sm:px-0'>
          {Array.from({ length: 5 }).map((_, idx) => (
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
      ) : doctorsError ? (
        <div className='w-full border border-red-200 bg-red-50 rounded-xl p-6 text-center mt-4'>
          <p className='text-gray-800 font-medium'>Unable to load doctors</p>
          <p className='text-sm text-gray-600 mt-1'>{doctorsError}</p>
          <button
            onClick={getDoctorsData}
            className='mt-4 bg-primary text-white text-sm px-6 py-2 rounded-full'
          >
            Retry
          </button>
        </div>
      ) : doctors.length === 0 ? (
        <div className='w-full border border-gray-200 rounded-xl p-6 text-center mt-4 text-gray-600'>
          <p>No doctors available right now.</p>
          <button
            onClick={getDoctorsData}
            className='mt-3 border border-gray-300 text-gray-700 text-sm px-6 py-2 rounded-full'
          >
            Refresh
          </button>
        </div>
      ) : (
        <div className='w-full grid grid-cols-auto gap-4 pt-5 gap-y-6 px-3 sm:px-0'>
          {doctors.slice(0, 10).map((item, index) => (
            <div onClick={() => { navigate(`/Appointment/${item._id}`); scrollTo(0, 0) }} className='border border-blue-200 rounded-xl overflow-hidden cursor-pointer hover:translate-y-[-10px] transition-all duration-500' key={item._id || index}>
              <img className='bg-blue-100' src={item.image} alt={item.name} />
              <div className='p-4'>
                <div className={`flex items-center gap-2 text-sm text-center ${item.available ? ' text-green-500' : 'text-gray-500'}`}>
                  <p className={`w-2 h-2 ${item.available ? ' bg-green-500' : 'bg-gray-500'} rounded-full`}></p><p>{item.available ? 'Available' : 'Not Available'}</p>
                </div>
                <p className='text-gray-900 text-lg font-medium'>{item.name}</p>
                <p className='text-gray-600 text-sm font-sans'>{item.speciality}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      <button onClick={() => { navigate('/Doctor'); scrollTo(0, 0) }} className='bg-blue-100 text-gray-600 px-12 py-3 rounded-full mt-10'>more</button>
    </div>
  )
}

export default TopDoctors
