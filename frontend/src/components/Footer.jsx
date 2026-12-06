import React from 'react'
import { assets } from '../assets/assets'
import { isDemoMode } from '../demo'

const Footer = () => {
  return (
    <div className='md:mx-10'>
      <div className='flex flex-col sm:grid grid-cols-[3fr_1fr_1fr] gap-14 my-10 mt-40 text-sm'>
          {/*--------Left Side---------*/}
          <div>
          <img className='mb-5 w-40' src={assets.logo} alt="" />
          <p className='w-full md:w-2/3 text-gray-800 leading-6'>Prescripto brings doctor profiles, specialty browsing and appointment scheduling together in one place.{isDemoMode && ' This portfolio demo uses fictional profiles and simulated bookings.'}</p>
          </div>
           {/*--------Center Side---------*/}
           <div>
            <p className='text-xl font-medium mb-5'>COMPANY</p>
            <ul className='flex flex-col gap-2 text-gray-800'>
                <li>Home</li>
                <li>About</li>
                <li>Contact us</li>
                <li>Privacy Policy</li>
            </ul>
            </div>
             {/*--------Right Side---------*/}
          <div>
            <p className='text-xl font-medium mb-5'>GET IN TOUCH</p>
            <ul className='flex flex-col gap-2 text-gray-800'>
                {isDemoMode ? <li>No clinic contact is available in this demo.</li> : <>
                  <li>7899817908</li>
                  <li>sudhu4007@gmail.com</li>
                </>}
            </ul>
            </div>
      </div>
      {/*-----Copyright----*/}
      <div>
        <hr/>
        <p className='py-5 text-sm text-center'>© {new Date().getFullYear()} Prescripto. All rights reserved.</p>
      </div>
    </div>
  )
}

export default Footer
