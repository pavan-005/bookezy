import { useContext, useState, useEffect, useRef } from 'react'
import { AuthContext } from '../context/AuthContext'
import { useForm, Controller } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { EyeIcon, EyeSlashIcon, ArrowLeftIcon } from '@heroicons/react/24/solid'
import { FilmIcon } from '@heroicons/react/24/outline'
import { FilmIcon as FilmIconSolid } from '@heroicons/react/24/solid'
import Navbar from '../components/Navbar'
import MUICustomTextField from '../components/MUICustomTextField'
import GoogleOAuthButton from '../components/GoogleOAuthButton'

const Register = () => {
	const navigate = useNavigate()
	const { login, api } = useContext(AuthContext)
	const [registerStep, setRegisterStep] = useState(1) // 1: registration form, 2: OTP verification
	const [errorMessage, setErrorMessage] = useState('')
	const [isSendingOtp, setIsSendingOtp] = useState(false)
	const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
	const [showPassword, setShowPassword] = useState(false)
	const [isFormVisible, setIsFormVisible] = useState(false)
	const [otpValue, setOtpValue] = useState('')
	const [registrationData, setRegistrationData] = useState({})
	const [resendCooldown, setResendCooldown] = useState(0)
	const [isDarkMode, setIsDarkMode] = useState(false)

	// Refs for OTP input auto-focus
	const otpInputRefs = useRef([])

	useEffect(() => {
		// Check for dark mode
		const checkDarkMode = () => {
			const isDark = document.documentElement.classList.contains('dark')
			setIsDarkMode(isDark)
		}
		
		checkDarkMode()
		
		// Watch for dark mode changes
		const observer = new MutationObserver(checkDarkMode)
		observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
		
		// Animate form entrance
		const timer = setTimeout(() => setIsFormVisible(true), 100)
		
		return () => {
			clearTimeout(timer)
			observer.disconnect()
		}
	}, [])

	// Auto-focus first OTP input when step changes to 2
	useEffect(() => {
		if (registerStep === 2 && otpInputRefs.current[0]) {
			setTimeout(() => {
				otpInputRefs.current[0].focus()
			}, 100) // Small delay to ensure DOM is ready
		}
	}, [registerStep])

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

	const { register, handleSubmit, control, formState: { errors } } = useForm({
		defaultValues: {
			firstName: '',
			lastName: '',
			email: '',
			password: ''
		}
	})

	// Animation effects
	useEffect(() => {
		setIsFormVisible(true)
	}, [])

	const handleSendRegistrationOTP = async (data) => {
		setIsSendingOtp(true)
		try {
			const response = await api.post('/auth/send-registration-otp', data)
			setRegistrationData(data)
			setRegisterStep(2)
			setResendCooldown(30) // Set 30 second cooldown
			toast.success(`OTP sent to ${data.email}!`, {
				position: 'top-center',
				autoClose: 3000
			})
		} catch (error) {
			console.error('Send registration OTP error:', error)
			let errorMessage = 'Failed to send OTP'

			if (error.response?.data?.message) {
				errorMessage = error.response.data.message
			}

			setErrorMessage(errorMessage)
			toast.error(errorMessage, {
				position: 'top-center',
				autoClose: 3000
			})
		} finally {
			setIsSendingOtp(false)
		}
	}

	const handleGoogleSuccess = (data) => {
		if (data.user) {
			toast.success('Successfully registered with Google!', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
			navigate('/')
		}
	}

	const handleOtpVerification = async (providedOtp = null) => {
		const otpToVerify = providedOtp || otpValue
		if (!otpToVerify || otpToVerify.length !== 6) {
			toast.error('Please enter a valid 6-digit OTP.', {
				position: 'top-center',
				autoClose: 3000
			})
			return
		}

		setIsVerifyingOtp(true)
		try {
			// Verify OTP and create account
			const response = await api.post('/auth/verify-registration-otp', {
				email: registrationData.email,
				otp: otpToVerify
			})

			// Update auth context with the token
			if (response.data.token) {
				// Extract user data from server response
				const userData = {
					name: response.data.name || registrationData.name,
					email: response.data.email || registrationData.email,
					role: response.data.role || 'user', // Use server role if provided, otherwise default to 'user'
					token: response.data.token,
					refreshToken: response.data.refreshToken // May be null if not implemented
				}
				login(userData, true) // Auto-remember for new registrations
			}

			toast.success('Registration successful! Welcome to Cinema Booking!', {
				position: 'top-center',
				autoClose: 3000
			})
			navigate('/')
		} catch (error) {
			console.error('OTP verification error:', error)
			const errorMsg = error.response?.data?.message || 'OTP verification failed'
			setErrorMessage(errorMsg)
			toast.error(errorMsg, {
				position: 'top-center',
				autoClose: 3000
			})
		} finally {
			setIsVerifyingOtp(false)
		}
	}

	const handleBackToRegistration = async () => {
		// Clear pending registration data from backend
		if (registrationData.email) {
			try {
				await api.post('/auth/clear-pending-registration', {
					email: registrationData.email
				})
			} catch (error) {
				console.error('Failed to clear pending registration:', error)
				// Continue anyway - not critical
			}
		}

		setRegisterStep(1)
		setOtpValue('')
		setErrorMessage('')
		setRegistrationData({})
	}

	// OTP input handlers
	const handleOtpChange = (index, value) => {
		if (value.length > 1) return // Prevent multiple characters

		// Clear error message when user starts typing
		if (errorMessage) {
			setErrorMessage('')
		}

		const newOtp = otpValue.split('')
		newOtp[index] = value
		const updatedOtp = newOtp.join('')
		setOtpValue(updatedOtp)

		// Auto-focus next input
		if (value && index < 5) {
			otpInputRefs.current[index + 1]?.focus()
		}

		// Auto-submit when all digits are entered
		if (updatedOtp.length === 6) {
			setTimeout(() => handleOtpVerification(updatedOtp), 100)
		}
	}

	const handleOtpKeyDown = (index, e) => {
		if (e.key === 'Backspace' && !otpValue[index] && index > 0) {
			otpInputRefs.current[index - 1]?.focus()
		}
	}

	return (
		<div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900 transition-colors duration-300 overflow-x-hidden">
			<Navbar />

			<div className={`flex flex-1 items-center justify-center pt-12 pb-32 md:pb-12 px-4 sm:px-6 lg:px-8 relative z-10`}>
				<div className={`w-full max-w-md transition-all duration-700 ease-out ${isFormVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-8 scale-95'}`}>

					{/* Glassmorphism Card */}
					<div className={`relative md:bg-white/80 md:dark:bg-gray-800/80 md:backdrop-blur-xl md:border md:border-gray-200/50 md:dark:border-gray-700/50 md:rounded-3xl md:shadow-2xl md:shadow-black/10 md:dark:shadow-black/50 md:overflow-hidden md:p-8`}>
						{/* Inner Glow Effect */}
						<div className="absolute inset-0 md:bg-gradient-to-br md:from-cyan-500/5 md:via-transparent md:to-blue-500/5 md:rounded-3xl"></div>
						
						{/* Header */}
						<div className="text-center mb-8">
							<div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-2xl mb-6 shadow-lg shadow-cyan-500/25">
								<FilmIcon className="w-10 h-10 text-white" />
							</div>
							<h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
								{registerStep === 1 ? 'Join Bookezy' : 'Verify Your Email'}
							</h2>
							<p className="text-gray-600 dark:text-gray-400">
								{registerStep === 1 ? 'Create your account to start booking' : `We've sent a verification code to ${registrationData.email}`}
							</p>
						</div>

						{/* Step 1: Registration Form */}
						{registerStep === 1 && (
							<div>
								{/* Google OAuth Button */}
								<div className="mb-6">
									<GoogleOAuthButton
										isLoading={isSendingOtp}
										setIsLoading={setIsSendingOtp}
										onSuccess={handleGoogleSuccess}
										buttonText="Sign up with Google"
									/>
								</div>

								{/* Divider */}
								<div className="relative mt-6 mb-8">
									<div className="absolute inset-0 flex items-center">
										<div className="w-full border-t border-gray-200 dark:border-gray-700"></div>
									</div>
									<div className="relative flex justify-center text-sm">
										<span className="bg-white dark:bg-gray-800 px-4 text-gray-500 dark:text-gray-400">
											Or create account with email
										</span>
									</div>
								</div>

								<form className="space-y-6" onSubmit={handleSubmit(handleSendRegistrationOTP)} name="registerForm" method="post" autoComplete="on">
							{/* Name Input */}
							<div>
								<Controller
									name="name"
									control={control}
									rules={{
										required: 'Full name is required',
										minLength: {
											value: 2,
											message: 'Full name must be at least 2 characters long'
										},
										maxLength: {
											value: 50,
											message: 'Full name must be less than 50 characters'
										},
										pattern: {
											value: /^[a-zA-Z]+(?:\s[a-zA-Z]+)*$/,
											message: 'Full name can only contain letters and single spaces between words'
										},
										validate: {
											noConsecutiveSpaces: (value) => 
												!/\s\s/.test(value) || 'Full name cannot contain consecutive spaces',
											noLeadingTrailingSpaces: (value) => 
												value.trim() === value || 'Full name cannot start or end with spaces'
										}
									}}
									render={({ field, fieldState: { error } }) => (
										<MUICustomTextField
											{...field}
											label="Full Name"
											type="text"
											name="name"
											autoComplete="name"
											error={!!(error || errorMessage)}
											helperText={error?.message}
											onKeyDown={(e) => {
												if (e.key === 'Enter') {
													e.preventDefault()
													const emailInput = document.getElementById('register-email')
													if (emailInput) {
														emailInput.focus()
													}
												}
											}}
										/>
									)}
								/>
							</div>

							{/* Email Input */}
							<div>
								<Controller
									name="email"
									control={control}
									rules={{
										required: 'Email is required',
										pattern: {
											value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
											message: 'Please enter a valid email address'
										}
									}}
									render={({ field, fieldState: { error } }) => (
										<MUICustomTextField
											{...field}
											label="Email Address"
											type="email"
											name="email"
											autoComplete="email"
											id="register-email"
											error={!!(error || errorMessage)}
											helperText={error?.message}
											onKeyDown={(e) => {
												if (e.key === 'Enter') {
													e.preventDefault()
													const passwordInput = document.getElementById('register-password')
													if (passwordInput) {
														passwordInput.focus()
													}
												}
											}}
										/>
									)}
								/>
							</div>

							{/* Password Input */}
							<div>
								<Controller
									name="password"
									control={control}
									rules={{
										required: 'Password is required',
										minLength: {
											value: 8,
											message: 'Password must be at least 8 characters long'
										},
										maxLength: {
											value: 128,
											message: 'Password must be less than 128 characters'
										},
										validate: {
											hasUpperCase: (value) => 
												/[A-Z]/.test(value) || 'Password must contain at least one uppercase letter',
											hasLowerCase: (value) => 
												/[a-z]/.test(value) || 'Password must contain at least one lowercase letter',
											hasNumber: (value) => 
												/\d/.test(value) || 'Password must contain at least one number',
											hasSpecialChar: (value) => 
												/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value) || 
												'Password must contain at least one special character (!@#$%^&*()_+-=[]{}|;:,.<>?)'
										}
									}}
									render={({ field, fieldState: { error } }) => (
										<MUICustomTextField
											{...field}
											label="Password"
											type={showPassword ? 'text' : 'password'}
											name="password"
											autoComplete="new-password"
											id="register-password"
											error={!!(error || errorMessage)}
											helperText={error?.message}
											endIcon={
												<div style={{ marginRight: 3 }}>
												{showPassword ? (
													<EyeSlashIcon style={{ width: '30px', height: '22px' }} />
												) : (
													<EyeIcon style={{ width: '30px', height: '22px' }} />
												)}
												</div>
											}
											onEndIconClick={() => setShowPassword(!showPassword)}
											onKeyDown={(e) => {
												if (e.key === 'Enter') {
													e.preventDefault()
													handleSubmit(handleSendRegistrationOTP)()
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

									{/* Submit Button */}
									<button
										type="submit"
										disabled={isSendingOtp}
										className="w-full relative overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 py-4 px-6 font-semibold text-lg text-white shadow-lg shadow-cyan-500/25 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 group"
										style={{ height: '56px' }}
									>
										<span className={`flex items-center justify-center gap-3 transition-all duration-300 ${isSendingOtp ? 'opacity-0' : 'opacity-100'}`}>
											<FilmIconSolid className="w-5 h-5" />
											Create Account
										</span>

										{/* Loading State */}
										{isSendingOtp && (
											<div className="absolute inset-0 flex items-center justify-center">
												<div className="flex items-center gap-3">
													<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
													<span>Sending OTP...</span>
												</div>
											</div>
										)}

										<div className="absolute inset-0 bg-gradient-to-r from-cyan-400/20 to-blue-400/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
									</button>
								</form>

								{/* Login Link */}
								<div className="relative z-20 text-center mt-6">
									<p className="text-slate-400">
										Already have an account?{' '}
										<Link to={'/login'} className="font-semibold text-cyan-600 dark:text-cyan-400 transition-all duration-200 inline-block">
											Log in here
										</Link>
									</p>
								</div>
							</div>
						)}
						{/* Step 2: OTP Verification */}
						{registerStep === 2 && (
							<div className="relative z-10 space-y-6">
								{/* OTP Input */}
								<div className="space-y-4">
									<label className="block text-sm font-medium text-slate-300 text-center">
										Enter the 6-digit verification code
									</label>
									<div className="flex justify-center gap-2">
										{[...Array(6)].map((_, index) => (
											<input
												key={index}
												ref={(el) => (otpInputRefs.current[index] = el)}
												type="text"
												maxLength="1"
												value={otpValue[index] || ''}
												onChange={(e) => handleOtpChange(index, e.target.value)}
												onKeyDown={(e) => handleOtpKeyDown(index, e)}
												className="w-12 h-12 text-center text-xl font-mono font-bold bg-white dark:bg-slate-700/50 border-2 border-gray-300 dark:border-slate-600 rounded-xl text-gray-900 dark:text-white focus:border-cyan-400 dark:focus:border-cyan-400 focus:outline-none transition-all duration-200"
												style={{
													WebkitAppearance: 'none',
													MozAppearance: 'none'
												}}
											/>
										))}
									</div>
								</div>

								{/* Error Message */}
								{errorMessage && (
									<div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
										<p className="text-sm text-red-600 dark:text-red-400">
											{errorMessage}
										</p>
									</div>
								)}

								{/* Resend OTP */}
								<div className="text-center">
									<button
										onClick={() => handleSendRegistrationOTP(registrationData)}
										disabled={isSendingOtp || resendCooldown > 0}
										className="text-cyan-400 md:hover:text-cyan-300 text-sm font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
									>
										{isSendingOtp ? 'Sending...' : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend verification code'}
									</button>
								</div>

								{/* Verify Button */}
								<button
									onClick={() => handleOtpVerification()}
									disabled={isVerifyingOtp || otpValue.length !== 6}
									className="w-full relative overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 py-4 px-6 font-semibold text-white shadow-lg shadow-cyan-500/25 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 group"
								>
									<span className={`flex items-center justify-center gap-3 transition-all duration-300 ${isVerifyingOtp ? 'opacity-0' : 'opacity-100'}`}>
										<FilmIconSolid className="w-5 h-5" />
										Verify & Create Account
									</span>

									{/* Loading State */}
									{isVerifyingOtp && (
										<div className="absolute inset-0 flex items-center justify-center">
											<div className="flex items-center gap-3">
												<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
												<span>Creating account...</span>
											</div>
										</div>
									)}
								</button>

								{/* Back Button */}
								<button
									onClick={handleBackToRegistration}
									disabled={isVerifyingOtp}
									className="w-full px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
								>
									<ArrowLeftIcon className="w-5 h-5" />
									Back to Registration
								</button>
							</div>
						)}
					</div>
				</div>
			</div>
		</div>
	)
}

export default Register
