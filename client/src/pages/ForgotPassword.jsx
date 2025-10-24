import { useState, useEffect, useRef, useContext } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { XMarkIcon, KeyIcon, PaperAirplaneIcon, CheckCircleIcon, CheckIcon, EyeIcon, EyeSlashIcon, ArrowLeftIcon } from '@heroicons/react/24/solid'
import { AuthContext } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import MUICustomTextField from '../components/MUICustomTextField'

const ForgotPassword = () => {
	const [forgotPasswordStep, setForgotPasswordStep] = useState(1) // Always start at step 1
	const [isSendingOtp, setIsSendingOtp] = useState(false)
	const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
	const [isResettingPassword, setIsResettingPassword] = useState(false)
	const [otpValue, setOtpValue] = useState('')
	const [resetEmail, setResetEmail] = useState('')
	const [showNewPassword, setShowNewPassword] = useState(false)
	const [showConfirmPassword, setShowConfirmPassword] = useState(false)
	const [resendCooldown, setResendCooldown] = useState(0)
	const [errorMessage, setErrorMessage] = useState('')
	const [isFormVisible, setIsFormVisible] = useState(false)

	// Refs for OTP input auto-focus
	const otpInputRefs = useRef([])

	const { api } = useContext(AuthContext)
	const navigate = useNavigate()

	// Animate form entrance
	useEffect(() => {
		const timer = setTimeout(() => setIsFormVisible(true), 100)
		return () => clearTimeout(timer)
	}, [])

	// Auto-focus first OTP input when step changes to 2
	useEffect(() => {
		if (forgotPasswordStep === 2 && otpInputRefs.current[0]) {
			setTimeout(() => {
				otpInputRefs.current[0].focus()
			}, 100) // Small delay to ensure DOM is ready
		}
	}, [forgotPasswordStep])

	// Countdown timer for resend cooldown
	useEffect(() => {
		let interval
		if (resendCooldown > 0) {
			interval = setInterval(() => {
				setResendCooldown(prev => prev - 1)
			}, 1000)
		}
		return () => clearInterval(interval)
	}, [resendCooldown])

	// Auto-submit OTP when complete
	useEffect(() => {
		if (otpValue.length === 6 && forgotPasswordStep === 2) {
			handleVerifyOtp()
		}
	}, [otpValue, forgotPasswordStep])

	const {
		control: controlForgotPassword,
		handleSubmit: handleForgotPasswordSubmit,
		formState: { errors: forgotPasswordErrors },
		reset: resetForgotPassword
	} = useForm({
		defaultValues: {
			email: ''
		}
	})

	const {
		control: controlResetPassword,
		handleSubmit: handleResetPasswordSubmit,
		formState: { errors: resetPasswordErrors }
	} = useForm({
		defaultValues: {
			newPassword: '',
			confirmPassword: ''
		}
	})

	// Handle OTP input
	const handleOtpChange = (index, value) => {
		if (value.length > 1) return // Prevent multiple characters

		// Clear error message when user starts typing
		if (errorMessage) {
			setErrorMessage('')
		}

		const newOtp = otpValue.split('')
		newOtp[index] = value
		setOtpValue(newOtp.join(''))

		// Auto-focus next input
		if (value && index < 5) {
			otpInputRefs.current[index + 1]?.focus()
		}
	}

	const handleOtpKeyDown = (index, e) => {
		if (e.key === 'Backspace' && !otpValue[index] && index > 0) {
			otpInputRefs.current[index - 1]?.focus()
		}
	}

	// Send OTP to email
	const handleForgotPasswordEmail = async (data) => {
		setIsSendingOtp(true)
		setErrorMessage('')

		try {
			const response = await api.post('/auth/send-otp', {
				email: data.email
			})

			setResetEmail(data.email)
			setForgotPasswordStep(2)
			setResendCooldown(30) // 30 seconds cooldown

			toast.success('OTP sent to your email!', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error('Forgot password error:', error)
			const message = error.response?.data?.message || error.response?.data || error.message || 'Failed to send OTP'
			setErrorMessage(message)
			toast.error('Failed to send OTP', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} finally {
			setIsSendingOtp(false)
		}
	}

	// Verify OTP
	const handleVerifyOtp = async () => {
		if (otpValue.length !== 6) {
			setErrorMessage('Please enter complete 6-digit OTP')
			return
		}

		setIsVerifyingOtp(true)
		setErrorMessage('')

		try {
			const response = await api.post('/auth/verify-otp', {
				email: resetEmail,
				otp: otpValue
			})

			setForgotPasswordStep(3)

			toast.success('OTP verified successfully!', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error('OTP verification error:', error)
			const message = error.response?.data?.message || error.response?.data || error.message || 'Invalid OTP'
			setErrorMessage(message)
			toast.error('Invalid OTP', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} finally {
			setIsVerifyingOtp(false)
		}
	}

	// Reset password
	const handleResetPassword = async (data) => {
		if (data.newPassword !== data.confirmPassword) {
			setErrorMessage('Passwords do not match')
			return
		}

		setIsResettingPassword(true)
		setErrorMessage('')

		try {
			const response = await api.post('/auth/reset-password', {
				email: resetEmail,
				otp: otpValue,
				newPassword: data.newPassword
			})

			setForgotPasswordStep(4)

			toast.success('Password reset successfully!', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})

			// Auto redirect after success
			setTimeout(() => {
				navigate('/login')
			}, 3000)
		} catch (error) {
			console.error('Password reset error:', error)
			const message = error.response?.data?.message || error.response?.data || error.message || 'Failed to reset password'
			setErrorMessage(message)
			toast.error('Failed to reset password', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} finally {
			setIsResettingPassword(false)
		}
	}

	const handleResendOtp = async () => {
		if (resendCooldown > 0 || !resetEmail) return

		setIsSendingOtp(true)
		setErrorMessage('')

		try {
			await api.post('/auth/send-otp', {
				email: resetEmail
			})

			setResendCooldown(30)

			toast.success('OTP resent to your email!', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error('Resend OTP error:', error)
			const message = error.response?.data?.message || error.response?.data || error.message || 'Failed to resend OTP'
			setErrorMessage(message)
			toast.error('Failed to resend OTP', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} finally {
			setIsSendingOtp(false)
		}
	}

	return (
		<div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900 transition-colors duration-300 overflow-x-hidden">
			<Navbar />

			<div className="flex flex-1 items-center justify-center pt-12 pb-32 md:pb-12 px-4 sm:px-6 lg:px-8 relative z-10">
				<div className={`w-full max-w-md transition-all duration-700 ease-out ${
					isFormVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-8 scale-95'
				}`}>
					{/* Glassmorphism Card */}
					<div className="relative md:bg-white/80 md:dark:bg-gray-800/80 md:backdrop-blur-xl md:border md:border-gray-200/50 md:dark:border-gray-700/50 md:rounded-3xl md:shadow-2xl md:shadow-black/10 md:dark:shadow-black/50 md:overflow-hidden md:p-8">

						{/* Header */}
						<div className="text-center mb-6 md:mb-6">
							<div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-2xl mb-4 md:mb-6 shadow-lg shadow-cyan-500/25">
								<KeyIcon className="w-10 h-10 text-white" />
							</div>
							<h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
								Reset Password
							</h2>
							<p className="text-gray-600 dark:text-gray-400">
								Follow the steps below to reset your password
							</p>
						</div>

						{/* Step Content */}
						<div className="relative z-10">
							{/* Step 1: Email Input */}
							{forgotPasswordStep === 1 && (
								<div className="animate-in slide-in-from-bottom-4 duration-500">
									<form onSubmit={handleForgotPasswordSubmit(handleForgotPasswordEmail)} className="space-y-6" name="forgotPasswordForm" method="post" autoComplete="on">
										<div className="text-center mb-6">
											<div className="inline-flex items-center gap-2 bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400 px-4 py-2 rounded-full text-sm font-medium border border-cyan-200 dark:border-cyan-800">
												Enter Email Address
											</div>
											<p className="text-gray-600 dark:text-gray-400 mt-2">
												Enter the email address associated with your account
										</p>
										</div>

										<div>
											<Controller
												name="email"
												control={controlForgotPassword}
												rules={{
													required: 'Email is required',
													pattern: {
														value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
														message: 'Invalid email address'
													}
												}}
												render={({ field, fieldState: { error } }) => (
													<MUICustomTextField
														{...field}
														label="Email Address"
														type="email"
														name="email"
														autoComplete="email"
														id="forgot-password-email"
														error={!!(error || errorMessage)}
														helperText={error?.message}
														onKeyDown={(e) => {
															if (e.key === 'Enter') {
																e.preventDefault()
																handleForgotPasswordSubmit(handleForgotPasswordEmail)()
															}
														}}
													/>
												)}
											/>
										</div>

										{/* Error Message */}
										{errorMessage && (
											<div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
												<p className="text-sm text-red-600 dark:text-red-400">
													{errorMessage}
												</p>
											</div>
										)}

										<div className="flex flex-col gap-3">
											<button
												type="submit"
												disabled={isSendingOtp}
												className="w-full px-8 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium rounded-xl transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
											>
												{isSendingOtp ? (
													<>
														<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
														Sending...
													</>
												) : (
													<>
														<PaperAirplaneIcon className="w-5 h-5" />
														Send OTP
													</>
												)}
											</button>
											<Link
												to="/login"
												className="w-full px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl transition-all duration-300 flex items-center justify-center gap-2 text-decoration-none"
											>
												<XMarkIcon className="w-5 h-5" />
												Cancel
											</Link>
										</div>
									</form>
								</div>
							)}

							{/* Step 2: OTP Verification */}
							{forgotPasswordStep === 2 && (
								<div className="animate-in slide-in-from-bottom-4 duration-500">
									<div className="text-center mb-6">
										<div className="inline-flex items-center gap-2 bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400 px-4 py-2 rounded-full text-sm font-medium border border-cyan-200 dark:border-cyan-800">
											Enter 6-Digit OTP
										</div>
										<p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
											OTP sent to <span className="font-medium text-cyan-600 dark:text-cyan-400">{resetEmail}</span>
										</p>
									</div>

									{/* OTP Input */}
									<div className="flex justify-center gap-2 mb-6">
										{[...Array(6)].map((_, index) => (
											<input
												key={index}
												ref={(el) => (otpInputRefs.current[index] = el)}
												type="text"
												maxLength="1"
												value={otpValue[index] || ''}
												onChange={(e) => handleOtpChange(index, e.target.value)}
												onKeyDown={(e) => handleOtpKeyDown(index, e)}
												className="w-12 h-12 text-center text-xl font-mono font-bold bg-white dark:bg-slate-700/50 border-2 border-gray-300 dark:border-slate-600 rounded-xl text-gray-900 dark:text-white focus:border-cyan-400 dark:focus:border-cyan-300 focus:outline-none transition-all duration-200"
												style={{
													WebkitAppearance: 'none',
													MozAppearance: 'none'
												}}
											/>
										))}
									</div>

									{/* Error Message */}
									{errorMessage && (
										<div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 mb-6">
											<p className="text-sm text-red-600 dark:text-red-400">
												{errorMessage}
											</p>
										</div>
									)}

									{/* Resend OTP */}
									<div className="text-center mb-6">
										<button
											onClick={handleResendOtp}
											disabled={resendCooldown > 0 || isSendingOtp}
											className="text-cyan-400 md:hover:text-cyan-300 text-sm font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
										>
											{isSendingOtp ? 'Sending...' : resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
										</button>
									</div>

									<div className="flex flex-col gap-3 mb-4">
										<button
											onClick={handleVerifyOtp}
											disabled={isVerifyingOtp || otpValue.length !== 6}
											className="w-full px-8 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium rounded-xl transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
										>
											{isVerifyingOtp ? (
												<>
													<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
													Verifying...
												</>
											) : (
												<>
													<CheckIcon className="w-5 h-5" />
													Verify OTP
												</>
											)}
										</button>
										<button
											type="button"
											onClick={() => {
												setForgotPasswordStep(1)
												setOtpValue('')
												setErrorMessage('')
											}}
											className="w-full px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
										>
											<ArrowLeftIcon className="w-5 h-5" />
											Back
										</button>
									</div>
								</div>
							)}

							{/* Step 3: New Password */}
							{forgotPasswordStep === 3 && (
								<div className="animate-in slide-in-from-bottom-4 duration-500">
									<div className="text-center mb-6">
										<div className="inline-flex items-center gap-2 bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400 px-4 py-2 rounded-full text-sm font-medium border border-cyan-200 dark:border-cyan-800">
											Set New Password
										</div>
									</div>

									<form onSubmit={handleResetPasswordSubmit(handleResetPassword)} className="space-y-6">
										{/* New Password */}
										<div>
											<Controller
												name="newPassword"
												control={controlResetPassword}
												rules={{
													required: 'New password is required',
													minLength: {
														value: 6,
														message: 'Password must be at least 6 characters'
													}
												}}
												render={({ field, fieldState: { error } }) => (
													<MUICustomTextField
														{...field}
														label="New Password"
														type={showNewPassword ? 'text' : 'password'}
														name="newPassword"
														autoComplete="new-password"
														error={!!(error || errorMessage)}
														helperText={error?.message}
														endIcon={
															<div style={{ marginRight: 3 }}>
															{showNewPassword ? (
																<EyeSlashIcon style={{ width: '30px', height: '22px' }} />
															) : (
																<EyeIcon style={{ width: '30px', height: '22px' }} />
															)}
															</div>
														}
														onEndIconClick={() => setShowNewPassword(!showNewPassword)}
														onKeyDown={(e) => {
															if (e.key === 'Enter') {
																e.preventDefault()
																const confirmInput = document.querySelector('input[name="confirmPassword"]')
																if (confirmInput) {
																	confirmInput.focus()
																}
															}
														}}
													/>
												)}
											/>
										</div>

										{/* Confirm Password */}
										<div>
											<Controller
												name="confirmPassword"
												control={controlResetPassword}
												rules={{
													required: 'Please confirm your password',
													validate: (value, formValues) => value === formValues.newPassword || 'Passwords do not match'
												}}
												render={({ field, fieldState: { error } }) => (
													<MUICustomTextField
														{...field}
														label="Confirm New Password"
														type={showConfirmPassword ? 'text' : 'password'}
														name="confirmPassword"
														autoComplete="new-password"
														error={!!(error || errorMessage)}
														helperText={error?.message}
														endIcon={
															<div style={{ marginRight: 3 }}>
															{showConfirmPassword ? (
																<EyeSlashIcon style={{ width: '30px', height: '22px' }} />
															) : (
																<EyeIcon style={{ width: '30px', height: '22px' }} />
															)}
															</div>
														}
														onEndIconClick={() => setShowConfirmPassword(!showConfirmPassword)}
														onKeyDown={(e) => {
															if (e.key === 'Enter') {
																e.preventDefault()
																handleResetPasswordSubmit(handleResetPassword)()
															}
														}}
													/>
												)}
											/>
										</div>

										{/* Error Message */}
										{errorMessage && (
											<div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
												<p className="text-sm text-red-600 dark:text-red-400">
													{errorMessage}
												</p>
											</div>
										)}

										<div className="flex flex-col gap-3">
											<button
												type="submit"
												disabled={isResettingPassword}
												className="w-full px-8 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium rounded-xl transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
											>
												{isResettingPassword ? (
													<>
														<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
														Resetting...
													</>
												) : (
													<>
														<KeyIcon className="w-5 h-5" />
														Reset Password
													</>
												)}
											</button>
											<button
												type="button"
												onClick={() => {
													setForgotPasswordStep(2)
													setOtpValue('')
													setErrorMessage('')
												}}
												className="w-full px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
											>
												<ArrowLeftIcon className="w-5 h-5" />
												Back
											</button>
										</div>
									</form>
								</div>
							)}

							{/* Step 4: Success */}
							{forgotPasswordStep === 4 && (
								<div className="animate-in slide-in-from-bottom-4 duration-500 text-center">
									<div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl mb-6 shadow-lg shadow-green-500/25">
										<CheckCircleIcon className="w-10 h-10 text-white" />
									</div>
									<h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
										Password Reset Successful!
									</h3>
									<p className="text-gray-600 dark:text-gray-400 mb-6">
										Your password has been successfully reset. You will be redirected to the login page in a few seconds.
									</p>
									<Link
										to="/login"
										className="w-full px-8 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium rounded-xl transition-all duration-300 flex items-center justify-center gap-2 text-decoration-none"
									>
										<CheckIcon className="w-5 h-5" />
										Continue to Login
									</Link>
								</div>
							)}
						</div>

						{/* Footer - Back to Login */}
						<div className="mt-1 pt-5">
							<div className="text-center">
								<Link
									to="/login"
									className="inline-flex items-center gap-2 text-sm text-cyan-600 dark:text-cyan-400 transition-all duration-200 md:hover:text-cyan-700 dark:md:hover:text-cyan-300"
								>
									<ArrowLeftIcon className="w-4 h-4" />
									Back to Login
								</Link>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}

export default ForgotPassword
