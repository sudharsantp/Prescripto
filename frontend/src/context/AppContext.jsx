import { createContext, useCallback, useEffect, useRef, useState } from "react";
import axios from 'axios';
import { toast } from 'react-toastify'
import { demoDoctors, isDemoMode } from '../demo'

export const AppContext = createContext()

const ATTEMPT_TIMEOUTS_MS = [30000, 35000]
const RETRY_DELAY_MS = 2000

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const isRetryableError = (error) => {
    if (!error) return false
    if (error.code === 'ECONNABORTED' || !error.response) return true
    return error.response.status >= 500
}

const AppContextProvider = (props) => {
    const currencySymbol = '₹'
    const backendUrl = isDemoMode ? '' : import.meta.env.VITE_BACKEND_URL
    const [doctors, setDoctors] = useState(isDemoMode ? demoDoctors : [])
    const [doctorsLoading, setDoctorsLoading] = useState(!isDemoMode)
    const [doctorsError, setDoctorsError] = useState(null)
    const [doctorsStatus, setDoctorsStatus] = useState('Loading doctors...')
    const [token, setToken] = useState(() => isDemoMode ? false : localStorage.getItem('token') || false)
    const [userData, setUserData] = useState(false)
    const inFlightRef = useRef(null)

    const getDoctorsData = useCallback(async () => {
        if (isDemoMode) return
        if (inFlightRef.current) {
            return inFlightRef.current
        }

        const runFetch = async () => {
            if (!backendUrl) {
                const msg = 'Backend URL is not configured.'
                setDoctorsError(msg)
                setDoctorsLoading(false)
                return
            }

            setDoctorsLoading(true)
            setDoctorsError(null)
            setDoctorsStatus('Loading doctors... Initial server wake-up may take a few seconds.')

            let lastErrorMessage = 'Unable to load doctors right now. Please try again.'

            for (let i = 0; i < ATTEMPT_TIMEOUTS_MS.length; i++) {
                const timeout = ATTEMPT_TIMEOUTS_MS[i]
                try {
                    const { data } = await axios.get(`${backendUrl}/api/doctor/list`, {
                        timeout
                    })

                    if (data?.success && Array.isArray(data.doctors)) {
                        setDoctors(data.doctors)
                        setDoctorsError(null)
                        setDoctorsLoading(false)
                        return
                    }

                    lastErrorMessage = data?.message || 'Unable to load doctors.'
                    break
                } catch (error) {
                    const serverMessage = error?.response?.data?.message
                    if (error?.code === 'ECONNABORTED') {
                        lastErrorMessage = 'Server took too long to respond (possible cold start). Please retry.'
                    } else if (serverMessage) {
                        lastErrorMessage = serverMessage
                    } else {
                        lastErrorMessage = error?.message || 'Network error while loading doctors.'
                    }

                    if (i < ATTEMPT_TIMEOUTS_MS.length - 1 && isRetryableError(error)) {
                        setDoctorsStatus('Server is waking up... retrying automatically.')
                        await sleep(RETRY_DELAY_MS)
                        continue
                    }
                    break
                }
            }

            setDoctorsError(lastErrorMessage)
            setDoctorsLoading(false)
            toast.error(lastErrorMessage)
        }

        inFlightRef.current = runFetch().finally(() => {
            inFlightRef.current = null
        })

        return inFlightRef.current
    }, [backendUrl])

    const loadUserProfileData = useCallback(async () => {
        if (isDemoMode) return
        try {
            const { data } = await axios.get(`${backendUrl}/api/user/get-profile`, {
                headers: { token },
                timeout: ATTEMPT_TIMEOUTS_MS[0]
            })
            if (data.success) {
                setUserData(data.userData)
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            console.log(error)
            toast.error(error?.response?.data?.message || error.message)
        }
    }, [backendUrl, token])

    const value = {
        getDoctorsData,
        doctors,
        doctorsLoading,
        doctorsError,
        doctorsStatus,
        currencySymbol,
        token, setToken,
        backendUrl,
        userData, setUserData,
        loadUserProfileData,
        isDemoMode
    }

    useEffect(() => {
        getDoctorsData()
    }, [getDoctorsData])

    useEffect(() => {
        if (token) {
            loadUserProfileData()
        } else {
            setUserData(false)
        }
    }, [token, loadUserProfileData])

    return (
        <AppContext.Provider value={value}>
            {props.children}
        </AppContext.Provider>
    )
}
export default AppContextProvider
