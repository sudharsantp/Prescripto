import React from 'react'
import { Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Doctor from './pages/Doctor'
import Login from './pages/Login'
import About from './pages/About'
import Contact from './pages/Contact'
import MyProfile from './pages/MyProfile'
import MyAppointments from './pages/MyAppointments'
import Appointment from './pages/Appointment'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { isDemoMode } from './demo'

const DemoAccountNotice = () => (
  <div className='my-10 border border-gray-200 rounded-xl p-8 text-center text-gray-600'>
    <p className='font-medium text-gray-800'>Demo mode: accounts are unavailable.</p>
    <p className='mt-2 text-sm'>No registration, login, profile changes or real appointments are available.</p>
  </div>
)

const App = () => {
  return (
    <div className='mx-4 sm:mx-[10%]'>
      <ToastContainer/>
      {isDemoMode && <p role='note' className='text-center text-sm text-gray-700 bg-blue-50 px-4 py-2'>Portfolio demonstration — fictional doctors; no real appointments or payments.</p>}
      <Navbar/>
      <Routes>
        <Route path='/' element={<Home/>} />
        <Route path='/Doctor' element={<Doctor/>} />
        <Route path='/Doctor/:speciality' element={<Doctor/>} />
        <Route path='/Login' element={isDemoMode ? <DemoAccountNotice/> : <Login/>} />
        <Route path='/About' element={<About/>} />
        <Route path='/Contact' element={<Contact/>} />
        <Route path='/My-Profile' element={isDemoMode ? <DemoAccountNotice/> : <MyProfile/>} />
        <Route path='/My-Appointments' element={isDemoMode ? <DemoAccountNotice/> : <MyAppointments/>} />
        <Route path='/Appointment/:docId' element={<Appointment/>} />
      </Routes>
      <Footer/>
    </div>
  )
}

export default App
