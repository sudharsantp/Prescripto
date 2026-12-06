import React from 'react'
import {assets} from '../assets/assets'
import { isDemoMode } from '../demo'

const About = () => {
  return (
    <div>
      <div className='text-center text-2xl pt-10 text-gray-500'>
        <p>ABOUT <span className='text-gray-700 font-medium'>US</span></p>
      </div>
      <div className='my-10 flex flex-col md:flex-row gap-12'>
        <img className='w-full md:max-w-[360px]' src={assets.about_image} alt="" />
        <div className='flex flex-col justify-center gap-6 md:2/4 text-medium text-gray-600'>
          {isDemoMode ? <>
            <p>Prescripto is a portfolio demonstration of an appointment scheduling platform. You can browse fictional doctor profiles, choose a time and try a simulated checkout.</p>
            <p>No clinic, medical services or payment provider is connected to this demo.</p>
          </> : <>
          <p>Welcome to Prescripto, your trusted partner in managing your healthcare needs conveniently and efficiently. At Prescripto, we understand the challenges individuals face when it comes to scheduling doctor appointments and managing their health records.</p>
          <p>
          Prescripto is committed to excellence in healthcare technology. We continuously strive to enhance our platform, integrating the latest advancements to improve user experience and deliver superior service. Whether you're booking your first appointment or managing ongoing care, Prescripto is here to support you every step of the way.</p>
          <b className='text-gray-800'>Our Vision</b>
          <p>Our vision at Prescripto is to create a seamless healthcare experience for every user. We aim to bridge the gap between patients and healthcare providers, making it easier for you to access the care you need, when you need it.</p>
          </>}
        </div>
      </div>
      <div className='text-xl my-4'>
        <p>{isDemoMode ? 'WHAT TO ' : 'WHY '}<span className='text-gray-700 font-semibold'>{isDemoMode ? 'TRY' : 'CHOOSE US'}</span></p>
      </div>

      <div className='flex flex-col md:flex-row mb-20'>
        <div className='border px-10 md:px-16 py-8 sm:py-16 flex flex-col gap-5 text-[16px] hover:bg-primary hover:text-white transition-all duration-300 text-gray-600 cursor-pointer'>
          <b>{isDemoMode ? 'Browse profiles' : 'Efficiency'}</b>
          <p>{isDemoMode ? 'Explore fictional profiles by specialty.' : 'Streamlined appointment scheduling that fits into your busy lifestyle.'}</p>
        </div>
        <div className='border px-10 md:px-16 py-8 sm:py-16 flex flex-col gap-5 text-[16px] hover:bg-primary hover:text-white transition-all duration-300 text-gray-600 cursor-pointer'>
          <b>{isDemoMode ? 'Select a time' : 'Convenience'}</b>
          <p>{isDemoMode ? 'Choose an example consultation date and time.' : 'Access to a network of trusted healthcare professionals in your area.'}</p>
        </div>
        <div className='border px-10 md:px-16 py-8 sm:py-16 flex flex-col gap-5 text-[16px] hover:bg-primary hover:text-white transition-all duration-300 text-gray-600 cursor-pointer'>
          <b>{isDemoMode ? 'Simulate checkout' : 'Personalization'}</b>
          <p>{isDemoMode ? 'Try payment outcomes without entering personal or payment details.' : 'Tailored recommendations and reminders to help you stay on top of your health.'}</p>
        </div>
      </div>
    </div>
  )
}

export default About
