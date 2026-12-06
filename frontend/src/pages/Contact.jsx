import React from 'react'
import { assets } from '../assets/assets'
import { isDemoMode } from '../demo'

const Contact = () => {
  return (
    <div>
      <div className='text-center text-2xl pt-10 text-gray-500'>
        <p>CONTACT <span className='text-gray-700 font-semibold'>US</span></p>
      </div>
      
      <div className='my-10 flex flex-col justify-center md:flex-row gap-10 mb-28 text-sm '>
        <img className='w-full md:max-w-[360px]' src={assets.contact_image} alt="" />
        <div className='flex flex-col justify-center items-start gap-6 '>
          {isDemoMode ? <>
            <p className='font-semibold text-lg text-gray-600'>Portfolio demonstration</p>
            <p className='text-gray-500'>Prescripto does not operate a clinic or provide patient support in this demo.</p>
          </> : <>
          <p className='font-semibold text-lg text-gray-600'>OUR OFFICE</p>
          <p className='text-gray-500'>Sri Krishna College of Technology<br/>Kovaipudur,Coimbatore</p>
          <p className='text-gray-500'>Phone:7899817909<br/>Email: sudhu4007@gmail.com</p>
          <p className='font-semibold text-lg text-gray-600'>Careers at PRESCRIPTO</p>
          <p className='text-gray-500'>Learn more about our teams and job openings.</p>
          <button className='border border-black px-8 py-4 text-sm hover:bg-black hover:text-white transition-all duration-500'>Explore Jobs</button>
          </>}
        </div>


      </div>
    </div>
  )
}

export default Contact
