import { useEffect, useRef, useState } from 'react'

const methods = ['UPI', 'Card', 'Net banking']
const disclosure = 'No actual appointment or payment has been processed.'

const DemoCheckout = ({ appointment, onClose }) => {
  const dialog = useRef(null)
  const heading = useRef(null)
  const [method, setMethod] = useState(methods[0])
  const [outcome, setOutcome] = useState('')
  const success = outcome === 'success'

  useEffect(() => {
    const modal = dialog.current
    modal.showModal()
    return () => modal.close()
  }, [])

  useEffect(() => {
    if (success) heading.current.focus()
  }, [success])

  const close = () => {
    dialog.current.close()
    onClose(success)
  }

  return (
    <dialog ref={dialog} aria-labelledby='demo-checkout-title'
      onCancel={(event) => { event.preventDefault(); close() }}
      className='m-auto w-[calc(100%-2rem)] max-w-lg max-h-[calc(100%-2rem)] rounded-xl border border-gray-200 bg-white p-6 text-gray-700 shadow-xl backdrop:bg-black/40 sm:p-8'>
      <h2 ref={heading} tabIndex={-1} id='demo-checkout-title' className='text-xl font-semibold text-gray-900'>
        {success ? 'Simulated payment successful' : 'Simulated checkout'}
      </h2>
      <p className='mt-2 text-sm' role='status'>
        {success ? 'Demo appointment confirmation. ' : 'No payment details are required. '}
        {disclosure}
      </p>
      <dl className='my-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg bg-blue-50 p-4 text-sm'>
        <dt>Doctor</dt><dd className='text-right font-medium'>{appointment.doctor}</dd>
        <dt>Date</dt><dd className='text-right font-medium'>{appointment.date}</dd>
        <dt>Time</dt><dd className='text-right font-medium'>{appointment.time} IST</dd>
        <dt>Consultation fee</dt><dd className='text-right font-medium'>{appointment.fee}</dd>
        {success && <><dt>Simulated method</dt><dd className='text-right font-medium'>{method}</dd></>}
      </dl>
      {success ? (
        <button type='button' onClick={close} className='rounded-full bg-primary px-6 py-2 text-sm text-white'>Done</button>
      ) : (
        <>
          <fieldset>
            <legend className='mb-2 text-sm font-medium'>Simulated payment method</legend>
            <div className='flex flex-wrap gap-2'>
              {methods.map((option) => (
                <label key={option} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-sm ${method === option ? 'border-primary bg-blue-50' : 'border-gray-200'}`}>
                  <input type='radio' name='demo-payment-method' value={option} checked={method === option}
                    onChange={() => { setMethod(option); setOutcome('') }} className='accent-primary' />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>
          {outcome === 'failure' && <p role='alert' className='mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800'>Simulated payment failed. You can retry or cancel. Nothing was charged or booked.</p>}
          <div className='mt-5 flex flex-wrap gap-2 text-sm'>
            <button type='button' onClick={() => setOutcome('success')} className='rounded-full bg-primary px-4 py-2 text-white'>Simulate success</button>
            <button type='button' onClick={() => setOutcome('failure')} className='rounded-full border border-gray-300 px-4 py-2'>Simulate failure</button>
            <button type='button' onClick={close} className='rounded-full border border-gray-300 px-4 py-2'>Cancel simulation</button>
          </div>
        </>
      )}
    </dialog>
  )
}

export default DemoCheckout
