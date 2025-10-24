import { UserCircleIcon, XMarkIcon, CheckIcon, ShieldCheckIcon, CalendarIcon, EnvelopeIcon, PaperAirplaneIcon, UserIcon, HeartIcon, FilmIcon, HomeModernIcon } from '@heroicons/react/24/outline'
import { useContext, useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import Navbar from '../components/Navbar'
import ShimmerLoading from '../components/ShimmerLoading'
import MovieCard from '../components/MovieCard'
import CinemaCard from '../components/CinemaCard'
import { AuthContext } from '../context/AuthContext'
import { Edit as EditIcon, Visibility, VisibilityOff } from '@mui/icons-material'
import { IconButton } from '@mui/material'
import MUICustomTextField from '../components/MUICustomTextField'

const Profile = () => {
	const { auth, setAuth, api } = useContext(AuthContext)
	const navigate = useNavigate()
	const [userProfile, setUserProfile] = useState(null)
	const [isLoading, setIsLoading] = useState(true)
	const [isUpdatingEmail, setIsUpdatingEmail] = useState(false)
	const [isChangingPassword, setIsChangingPassword] = useState(false)
	const [isEditingEmail, setIsEditingEmail] = useState(false)
	const [isEditingName, setIsEditingName] = useState(false)
	const [isUpdatingName, setIsUpdatingName] = useState(false)
	const [showCurrentPassword, setShowCurrentPassword] = useState(false)
	const [showNewPassword, setShowNewPassword] = useState(false)
	const [showConfirmPassword, setShowConfirmPassword] = useState(false)
	const [activeSection, setActiveSection] = useState('info')
	const [emailUpdateStep, setEmailUpdateStep] = useState('input') // 'input', 'otp'
	const [emailUpdateData, setEmailUpdateData] = useState({ newEmail: '', otp: '' })
	const [isSendingEmailOTP, setIsSendingEmailOTP] = useState(false)
	const [isVerifyingEmailOTP, setIsVerifyingEmailOTP] = useState(false)
	const [resendCooldown, setResendCooldown] = useState(0)
	const [favorites, setFavorites] = useState({ movies: [], cinemas: [] })
	const [isLoadingFavorites, setIsLoadingFavorites] = useState(false)
	const [activeFavoritesTab, setActiveFavoritesTab] = useState('movies')

	// Refs for OTP input auto-focus
	const otpInputRefs = useRef([])

	const {
		register: registerEmail,
		handleSubmit: handleEmailSubmit,
		formState: { errors: emailErrors },
		setValue: setEmailValue
	} = useForm({
		defaultValues: {
			email: ''
		}
	})

	const {
		register: registerEmailOTP,
		handleSubmit: handleEmailOTPSubmit,
		formState: { errors: emailOTPErrors },
		setValue: setEmailOTPValue
	} = useForm({
		defaultValues: {
			otp: ''
		}
	})

	const {
		register: registerName,
		handleSubmit: handleNameSubmit,
		formState: { errors: nameErrors },
		setValue: setNameValue
	} = useForm({
		defaultValues: {
			name: ''
		}
	})

	const {
		register: registerPassword,
		handleSubmit: handlePasswordSubmit,
		formState: { errors: passwordErrors },
		reset: resetPasswordForm,
		watch
	} = useForm({
		mode: 'onChange',
		defaultValues: {
			currentPassword: '',
			newPassword: '',
			confirmPassword: ''
		}
	})

	const watchNewPassword = watch('newPassword')

	useEffect(() => {
		// Scroll to top when component mounts
		window.scrollTo(0, 0)
		
		fetchUserProfile()
	}, [])

	// Fetch favorites when favorites section becomes active
	useEffect(() => {
		if (activeSection === 'favorites') {
			fetchFavorites()
		}
	}, [activeSection])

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

	// Auto-focus first OTP input when step changes to 'otp'
	useEffect(() => {
		if (emailUpdateStep === 'otp' && otpInputRefs.current[0]) {
			setTimeout(() => {
				otpInputRefs.current[0].focus()
			}, 100) // Small delay to ensure DOM is ready
		}
	}, [emailUpdateStep])

	const fetchUserProfile = async () => {
		try {
			const response = await api.get('/auth/profile')
			setUserProfile(response.data)
			setEmailValue('email', response.data.email)
		} catch (error) {
			console.error('Error fetching profile:', error)
			toast.error('Failed to load profile', {
				position: 'top-center',
				autoClose: 3000
			})
		} finally {
			// Add minimum delay to show shimmer loading effect
			setTimeout(() => {
				setIsLoading(false)
			}, 750)
		}
	}

	const fetchFavorites = async () => {
		try {
			setIsLoadingFavorites(true)
			// Fetch data immediately but ensure minimum shimmer display time
			const [response] = await Promise.all([
				api.get('/api/favorite'),
				new Promise(resolve => setTimeout(resolve, 1500)) // Frontend delay for shimmer experience
			])
			setFavorites(response.data.data)
		} catch (error) {
			console.error('Error fetching favorites:', error)
			toast.error('Failed to load favorites', {
				position: 'top-center',
				autoClose: 3000
			})
			// Still wait for minimum shimmer time even on error
			await new Promise(resolve => setTimeout(resolve, 1500))
		} finally {
			setIsLoadingFavorites(false)
		}
	}

	const onEmailSubmit = async (data) => {
		setIsSendingEmailOTP(true)
		try {
			const response = await api.post('/auth/send-email-update-otp', { newEmail: data.email })
			setEmailUpdateData({ newEmail: data.email, otp: '' })
			setEmailUpdateStep('otp')
			setResendCooldown(30) // Set 30 second cooldown
			toast.success('Verification code sent to your new email address!', {
				position: 'top-center',
				autoClose: 3000
			})
		} catch (error) {
			console.error('Error sending email update OTP:', error)
			toast.error(error.response?.data?.message || 'Failed to send verification code', {
				position: 'top-center',
				autoClose: 3000
			})
		} finally {
			setIsSendingEmailOTP(false)
		}
	}

	const onEmailOTPSubmit = async (providedOtp = null) => {
		// Use provided OTP (from auto-submit) or fall back to state management
		const otpToVerify = providedOtp || emailUpdateData.otp

		if (!otpToVerify || otpToVerify.length !== 6) {
			toast.error('Please enter a valid 6-digit verification code.', {
				position: 'top-center',
				autoClose: 3000
			})
			return
		}

		setIsVerifyingEmailOTP(true)
		try {
			const response = await api.post('/auth/verify-email-update-otp', { otp: otpToVerify })
			setUserProfile(prev => ({ ...prev, email: emailUpdateData.newEmail }))
			setAuth(prev => ({ ...prev, email: emailUpdateData.newEmail }))
			setIsEditingEmail(false)
			setEmailUpdateStep('input')
			setEmailUpdateData({ newEmail: '', otp: '' })
			toast.success('Email updated successfully!', {
				position: 'top-center',
				autoClose: 3000
			})
		} catch (error) {
			console.error('Error verifying email update OTP:', error)
			toast.error(error.response?.data?.message || 'Failed to verify code', {
				position: 'top-center',
				autoClose: 3000
			})
		} finally {
			setIsVerifyingEmailOTP(false)
		}
	}

	// OTP input handlers
	const handleOtpChange = (index, value) => {
		if (value.length > 1) return // Prevent multiple characters

		// Create array from current OTP, ensuring it's 6 characters
		const currentOtpArray = (emailUpdateData.otp + '      ').slice(0, 6).split('')
		currentOtpArray[index] = value || ''
		const updatedOtp = currentOtpArray.join('').replace(/\s/g, '')

		setEmailUpdateData(prev => ({ ...prev, otp: updatedOtp }))

		// Auto-focus next input
		if (value && index < 5) {
			otpInputRefs.current[index + 1]?.focus()
		}

		// Auto-submit when all digits are entered
		if (updatedOtp.length === 6) {
			setTimeout(() => onEmailOTPSubmit(updatedOtp), 100)
		}
	}

	const handleOtpKeyDown = (index, e) => {
		if (e.key === 'Backspace' && !emailUpdateData.otp[index] && index > 0) {
			otpInputRefs.current[index - 1]?.focus()
		}
	}

	const resendEmailOTP = async () => {
		setIsSendingEmailOTP(true)
		try {
			const response = await api.post('/auth/send-email-update-otp', { newEmail: emailUpdateData.newEmail })
			toast.success('Verification code resent to your new email address!', {
				position: 'top-center',
				autoClose: 3000
			})
			setResendCooldown(30) // Set 30 second cooldown
		} catch (error) {
			console.error('Error resending email update OTP:', error)
			toast.error(error.response?.data?.message || 'Failed to resend verification code', {
				position: 'top-center',
				autoClose: 3000
			})
		} finally {
			setIsSendingEmailOTP(false)
		}
	}

	const onNameSubmit = async (data) => {
		setIsUpdatingName(true)
		try {
			await api.put('/auth/profile/name', { name: data.name })
			setUserProfile(prev => ({ ...prev, name: data.name }))
			setAuth(prev => ({ ...prev, name: data.name }))
			setIsEditingName(false)
			toast.success('Name updated successfully!', {
				position: 'top-center',
				autoClose: 3000
			})
		} catch (error) {
			console.error('Error updating name:', error)
			toast.error(error.response?.data?.message || 'Failed to update name', {
				position: 'top-center',
				autoClose: 3000
			})
		} finally {
			setIsUpdatingName(false)
		}
	}

	const cancelEmailEdit = () => {
		setIsEditingEmail(false)
		setEmailUpdateStep('input')
		setEmailUpdateData({ newEmail: '', otp: '' })
		setEmailValue('email', userProfile?.email)
		setEmailOTPValue('otp', '')
	}

	const cancelNameEdit = () => {
		setIsEditingName(false)
		setNameValue('name', userProfile?.name)
	}

	const onPasswordSubmit = async (data) => {
		setIsChangingPassword(true)
		try {
			await api.put('/auth/profile/password', {
				currentPassword: data.currentPassword,
				newPassword: data.newPassword
			})
			resetPasswordForm()
			toast.success('Password changed successfully!', {
				position: 'top-center',
				autoClose: 3000
			})
		} catch (error) {
			console.error('Error changing password:', error)
			toast.error(error.response?.data?.message || 'Failed to change password', {
				position: 'top-center',
				autoClose: 3000
			})
		} finally {
			setIsChangingPassword(false)
		}
	}

	const handleCancelPasswordChange = () => {
		setIsChangingPassword(false)
		resetPasswordForm()
		setShowCurrentPassword(false)
		setShowNewPassword(false)
		setShowConfirmPassword(false)
	}

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
			<Navbar />
			
			{/* Main Content */}
			<div className="max-w-7xl mx-auto px-6 py-4 pb-20">
				{isLoading ? (
					<ShimmerLoading variant="profile" />
				) : (
					<>
						{/* Header */}
				<div className="text-center mb-8">
					<h1 className="mt-6 text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl">
						<span className="bg-gradient-to-r from-gray-900 to-cyan-600 dark:from-white dark:to-cyan-200 bg-clip-text text-transparent">
							Profile Settings
						</span>
					</h1>
					<p className="mt-4 text-xl text-gray-600 dark:text-cyan-300">
						Manage your account, security, and preferences
					</p>
				</div>				{/* Navigation Tabs */}
				<div className="flex justify-center mb-8">
					<div className="inline-flex items-center bg-gray-100 dark:bg-slate-800 backdrop-blur-sm rounded-2xl p-1 border border-gray-300 dark:border-slate-600/50 w-full sm:max-w-lg overflow-hidden">
						<button
							onClick={() => setActiveSection('info')}
							className={`flex-1 sm:w-42 px-2 sm:px-4 lg:px-6 py-2.5 sm:py-3 rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm lg:text-base ${
								activeSection === 'info'
									? 'bg-white text-slate-900 shadow-lg'
									: 'text-gray-600 dark:text-white/70 md:hover:text-gray-900 dark:md:hover:text-white md:hover:bg-white/10 dark:md:hover:bg-white/10'
							}`}
						>
							<UserCircleIcon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
							<span className="truncate">Account Info</span>
						</button>
						<button
							onClick={() => setActiveSection('security')}
							className={`flex-1 sm:w-42 px-2 sm:px-4 lg:px-6 py-2.5 sm:py-3 rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm lg:text-base ${
								activeSection === 'security'
									? 'bg-white text-slate-900 shadow-lg'
									: 'text-gray-600 dark:text-white/70 md:hover:text-gray-900 dark:md:hover:text-white md:hover:bg-white/10 dark:md:hover:bg-white/10'
							}`}
						>
							<ShieldCheckIcon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
							<span className="truncate">Security</span>
						</button>
						<button
							onClick={() => setActiveSection('favorites')}
							className={`flex-1 sm:w-42 px-2 sm:px-4 lg:px-6 py-2.5 sm:py-3 rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm lg:text-base ${
								activeSection === 'favorites'
									? 'bg-white text-slate-900 shadow-lg'
									: 'text-gray-600 dark:text-white/70 md:hover:text-gray-900 dark:md:hover:text-white md:hover:bg-white/10 dark:md:hover:bg-white/10'
							}`}
						>
							<HeartIcon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
							<span className="truncate">Favorites</span>
						</button>
					</div>
				</div>

				{/* Content Sections */}
				<div className="space-y-8">
					{activeSection === 'info' && (
						<div className="flex justify-center">
							{/* User Information Card */}
							<div className="group relative overflow-hidden md:bg-gray-50/80 dark:md:bg-white/10 md:backdrop-blur-xl md:rounded-3xl md:border md:border-gray-300 dark:md:border-white/20 md:hover:border-gray-500 dark:md:hover:border-white/30 transition-all duration-500 max-w-2xl w-full">
								<div className="absolute inset-0 bg-gradient-to-br from-gray-100/60 dark:from-white/5 to-transparent opacity-0 md:group-hover:opacity-100 transition-opacity duration-500" />
								<div className="relative md:p-8">
									<div className="flex items-center gap-4 mb-6">
										<div className="p-3 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-2xl">
											<UserCircleIcon className="w-8 h-8 text-white" />
										</div>
										<div>
											<h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Account Details</h2>
											<p className="text-sm sm:text-base text-gray-600 dark:text-cyan-300">Your personal information</p>
										</div>
									</div>

									<div className="space-y-6">
										{/* Name Field */}
										<div className="group/item">
											{!isEditingName ? (
												<div className="relative">
													<MUICustomTextField
														label="Full Name"
														type="text"
														value={userProfile?.name || ''}
														readOnly={true}
														starticon={<UserIcon className="w-5 h-5" />}
														sx={{
															'& .MuiInputBase-root': {
																pointerEvents: 'none',
																userSelect: 'none'
															}
														}}
													/>
													<div className="absolute right-3 top-1/2 transform -translate-y-1/2">
														<IconButton
															onClick={() => {
																setIsEditingName(true)
																setNameValue('name', userProfile?.name)
															}}
															size="small"
															sx={{
																color: 'rgba(6, 182, 212, 1)', // cyan-500 - darker for light mode
																'&:hover': {
																	backgroundColor: 'rgba(255, 255, 255, 0.1)'
																}
															}}
															title="Edit name"
														>
															<EditIcon fontSize="small" />
														</IconButton>
													</div>
												</div>
											) : (
												<form onSubmit={handleNameSubmit(onNameSubmit)} className="space-y-4">
													<MUICustomTextField
														label="Full Name"
														type="text"
														autoComplete="name"
														autoFocus={true}
														starticon={<UserIcon className="w-5 h-5" />}
														{...registerName('name', {
															required: 'Name is required',
															minLength: {
																value: 2,
																message: 'Name must be at least 2 characters long'
															},
															maxLength: {
																value: 50,
																message: 'Name must be less than 50 characters'
															},
															pattern: {
																value: /^[a-zA-Z]+(?:\s[a-zA-Z]+)*$/,
																message: 'Name can only contain letters and single spaces between words'
															},
															validate: {
																noConsecutiveSpaces: (value) => 
																	!/\s\s/.test(value) || 'Name cannot contain consecutive spaces',
																noLeadingTrailingSpaces: (value) => 
																	value.trim() === value || 'Name cannot start or end with spaces'
															}
														})}
														error={!!nameErrors.name}
														helperText={nameErrors.name?.message}
													/>
													<div className="flex gap-2">
														<button
															type="submit"
															disabled={isUpdatingName}
															className="flex-1 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium rounded-xl transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
														>
															{isUpdatingName ? (
																<>
																	<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
																	Updating...
																</>
															) : (
																<>
																	<CheckIcon className="w-4 h-4" />
																	Update Name
																</>
															)}
														</button>
														<button
															type="button"
															onClick={() => {
																setIsEditingName(false)
																setNameValue('name', userProfile?.name)
															}}
															className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
														>
															<XMarkIcon className="w-4 h-4" />
															Cancel
														</button>
													</div>
												</form>
											)}
										</div>

										{/* Email Field */}
										<div className="group/item">
											{!isEditingEmail ? (
												<div className="relative">
													<MUICustomTextField
														label="Email Address"
														type="email"
														value={userProfile?.email || ''}
														readOnly={true}
														starticon={<EnvelopeIcon className="w-5 h-5" />}
														sx={{
															'& .MuiInputBase-root': {
																pointerEvents: 'none',
																userSelect: 'none'
															}
														}}
													/>
													<div className="absolute right-3 top-1/2 transform -translate-y-1/2">
														<IconButton
															onClick={() => setIsEditingEmail(true)}
															size="small"
															sx={{
																color: 'rgba(6, 182, 212, 1)', // cyan-500 - darker for light mode
																'&:hover': {
																	backgroundColor: 'rgba(255, 255, 255, 0.1)'
																}
															}}
															title="Edit email"
														>
															<EditIcon fontSize="small" />
														</IconButton>
													</div>
												</div>
											) : (
													<div className="space-y-4">
														{emailUpdateStep === 'input' ? (
															<form onSubmit={handleEmailSubmit(onEmailSubmit)} className="space-y-4">
															<MUICustomTextField
																label="New Email Address"
																type="email"
																autoComplete="email"
																autoFocus={true}
																starticon={<EnvelopeIcon className="w-5 h-5" />}
																{...registerEmail('email', {
																	required: 'Email is required',
																	pattern: {
																		value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
																		message: 'Please enter a valid email address'
																	}
																})}
																error={!!emailErrors.email}
																helperText={emailErrors.email?.message}
															/>
																<div className="flex gap-2">
																	<button
																		type="submit"
																		disabled={isSendingEmailOTP}
																		className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium py-2 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
																	>
																		{isSendingEmailOTP ? (
																			<div className="flex items-center justify-center gap-2">
																				<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
																				Sending...
																			</div>
																		) : (
																			<div className="flex items-center justify-center gap-2">
																				<PaperAirplaneIcon className="w-4 h-4" />
																				Send Code
																			</div>
																		)}
																	</button>
																	<button
																		type="button"
																		onClick={cancelEmailEdit}
																		className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-white/10 dark:hover:bg-white/20 text-gray-900 dark:text-white rounded-lg transition-all duration-200"
																	>
																		<XMarkIcon className="w-4 h-4" />
																	</button>
																</div>
															</form>
														) : (
															<form onSubmit={(e) => { e.preventDefault(); onEmailOTPSubmit(); }} className="space-y-4">
																<div className="text-center mb-4">
																	<p className="text-gray-600 dark:text-cyan-200 text-sm mb-2">
																		Verification code sent to:
																	</p>
																	<p className="text-gray-900 dark:text-white font-medium">{emailUpdateData.newEmail}</p>
																</div>
																<div className="mb-6">
																	<div className="flex justify-center gap-2">
																		{[...Array(6)].map((_, index) => (
																			<input
																				key={index}
																				type="text"
																				maxLength="1"
																				value={emailUpdateData.otp[index] || ''}
																				onChange={(e) => handleOtpChange(index, e.target.value.replace(/\D/g, ''))}
																				onKeyDown={(e) => handleOtpKeyDown(index, e)}
																				className="w-12 h-12 text-center text-xl font-mono font-bold bg-gray-100 dark:bg-slate-700/50 border-2 border-gray-300 dark:border-slate-600 rounded-xl text-gray-900 dark:text-white focus:border-cyan-400 focus:outline-none transition-all duration-200"
																				style={{
																					WebkitAppearance: 'none',
																					MozAppearance: 'none'
																				}}
																				ref={(el) => otpInputRefs.current[index] = el}
																			/>
																		))}
																	</div>
																</div>

																{/* Resend OTP */}
																<div className="text-center mb-4">
																	<button
																		onClick={resendEmailOTP}
																		disabled={isSendingEmailOTP || resendCooldown > 0}
																		className="text-cyan-400 md:hover:text-cyan-300 text-sm font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
																	>
																		{isSendingEmailOTP ? 'Sending...' : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend verification code'}
																	</button>
																</div>

																<div className="flex gap-2">
																	<button
																		type="submit"
																		disabled={isVerifyingEmailOTP || emailUpdateData.otp.length !== 6}
																		className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium py-2 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
																	>
																		{isVerifyingEmailOTP ? (
																			<div className="flex items-center justify-center gap-2">
																				<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
																				Verifying...
																			</div>
																		) : (
																			<div className="flex items-center justify-center gap-2">
																				<CheckIcon className="w-4 h-4" />
																				Verify & Update
																			</div>
																		)}
																	</button>
																	<button
																		type="button"
																		onClick={cancelEmailEdit}
																		className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-white/10 dark:hover:bg-white/20 text-gray-900 dark:text-white rounded-lg transition-all duration-200"
																	>
																		<XMarkIcon className="w-4 h-4" />
																	</button>
																</div>
															</form>
														)}
													</div>
												)}
										</div>

										{/* Role Field */}
										<div className="group/item">
											<MUICustomTextField
												label="Role"
												type="text"
												value={userProfile?.role === 'admin' ? 'Administrator' : 'User'}
												readOnly={true}
												starticon={<ShieldCheckIcon className="w-5 h-5" />}
												sx={{
													'& .MuiInputBase-root': {
														pointerEvents: 'none',
														userSelect: 'none'
													}
												}}
											/>
										</div>

										{/* Member Since Field */}
										<div className="group/item">
											<MUICustomTextField
												label="Member Since"
												type="text"
												value={userProfile?.createdAt ? new Date(userProfile.createdAt).toLocaleDateString('en-US', {
													year: 'numeric',
													month: 'long',
													day: 'numeric'
												}) : 'N/A'}
												readOnly={true}
												starticon={<CalendarIcon className="w-5 h-5" />}
												sx={{
													'& .MuiInputBase-root': {
														pointerEvents: 'none',
														userSelect: 'none'
													}
												}}
											/>
										</div>
									</div>
								</div>
							</div>
						</div>
					)}

					{activeSection === 'security' && (
						<div className="flex justify-center">
							{/* Password Change Card */}
							<div className="group relative overflow-hidden md:bg-gray-50/80 dark:md:bg-white/10 md:backdrop-blur-xl md:rounded-3xl md:border md:border-gray-300 dark:md:border-white/20 md:hover:border-gray-500 dark:md:hover:border-white/30 transition-all duration-500 max-w-2xl w-full">
								<div className="absolute inset-0 bg-gradient-to-br from-gray-100/60 dark:from-white/5 to-transparent opacity-0 md:group-hover:opacity-100 transition-opacity duration-500" />
								<div className="relative md:p-8">
									<div className="flex items-center gap-4 mb-8">
										<div className="p-3 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-2xl">
											<ShieldCheckIcon className="w-8 h-8 text-white" />
										</div>
										<div>
											<h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Security Settings</h2>
											<p className="text-sm sm:text-base text-gray-600 dark:text-cyan-300">Manage your account security</p>
										</div>
									</div>

									<form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="space-y-6">
											<div className="space-y-6">
												{/* Current Password */}
												<div className="group/field">
													<MUICustomTextField
														label="Current Password"
														type={showCurrentPassword ? 'text' : 'password'}
														autoComplete="current-password"
														{...registerPassword('currentPassword', {
															required: 'Current password is required'
														})}
														error={!!passwordErrors.currentPassword}
														helperText={passwordErrors.currentPassword?.message}
														endIcon={
															<div style={{ marginRight: 3 }}>
																{showCurrentPassword ? (
																	<VisibilityOff style={{ width: '30px', height: '22px' }} />
																) : (
																	<Visibility style={{ width: '30px', height: '22px' }} />
																)}
															</div>
														}
														onEndIconClick={() => setShowCurrentPassword(!showCurrentPassword)}
													/>
												</div>

												{/* New Password */}
												<div className="group/field">
													<MUICustomTextField
														label="New Password"
														type={showNewPassword ? 'text' : 'password'}
														autoComplete="new-password"
														{...registerPassword('newPassword', {
															required: 'New password is required',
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
														})}
														error={!!passwordErrors.newPassword}
														helperText={passwordErrors.newPassword?.message}
														endIcon={
															<div style={{ marginRight: 3 }}>
																{showNewPassword ? (
																	<VisibilityOff style={{ width: '30px', height: '22px' }} />
																) : (
																	<Visibility style={{ width: '30px', height: '22px' }} />
																)}
															</div>
														}
														onEndIconClick={() => setShowNewPassword(!showNewPassword)}
													/>
												</div>												{/* Confirm Password */}
												<div className="group/field">
													<MUICustomTextField
														label="Confirm New Password"
														type={showConfirmPassword ? 'text' : 'password'}
														autoComplete="new-password"
														{...registerPassword('confirmPassword', {
															required: 'Please confirm your password',
															validate: value =>
																value === watchNewPassword || 'Passwords do not match'
														})}
														error={!!passwordErrors.confirmPassword}
														helperText={passwordErrors.confirmPassword?.message}
														endIcon={
															<div style={{ marginRight: 3 }}>
																{showConfirmPassword ? (
																	<VisibilityOff style={{ width: '30px', height: '22px' }} />
																) : (
																	<Visibility style={{ width: '30px', height: '22px' }} />
																)}
															</div>
														}
														onEndIconClick={() => setShowConfirmPassword(!showConfirmPassword)}
													/>
												</div>
											</div>

											<div className="pt-4">
												<button
													type="submit"
													disabled={isChangingPassword}
													className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium py-4 px-6 rounded-xl transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-3"
												>
													{isChangingPassword ? (
														<>
															<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
															Changing Password...
														</>
													) : (
														<>
															<ShieldCheckIcon className="w-5 h-5" />
															Change Password
														</>
													)}
												</button>
											</div>
										</form>
								</div>
							</div>
						</div>
					)}

					{activeSection === 'favorites' && (
						<div className="flex justify-center">
							{/* Favorites Header */}
							<div className="group relative overflow-hidden md:bg-gray-50/80 dark:md:bg-white/10 md:backdrop-blur-xl md:rounded-3xl md:border md:border-gray-300 dark:md:border-white/20 md:hover:border-gray-500 dark:md:hover:border-white/30 transition-all duration-500 mb-8 max-w-2xl w-full">
								<div className="absolute inset-0 bg-gradient-to-br from-gray-100/60 dark:from-white/5 to-transparent opacity-0 md:group-hover:opacity-100 transition-opacity duration-500" />
								<div className="relative md:p-8">
									<div className="flex items-center gap-4 mb-6">
										<div className="p-3 bg-gradient-to-br from-red-500 to-pink-500 rounded-2xl">
											<HeartIcon className="w-8 h-8 text-white" />
										</div>
										<div>
											<h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">My Favorites</h2>
											<p className="text-sm sm:text-base text-gray-600 dark:text-cyan-300">Your favorite movies and cinemas</p>
										</div>
									</div>

									{/* Favorites Tabs */}
									<div className="flex justify-center mb-6">
										<div className="inline-flex items-center bg-gray-100 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl p-1 border border-gray-300 dark:border-slate-600/30 w-full sm:max-w-lg overflow-hidden">
											<button
												onClick={() => setActiveFavoritesTab('movies')}
												className={`flex-1 sm:w-42 px-3 sm:px-6 py-2.5 sm:py-3 rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 text-sm sm:text-base ${
													activeFavoritesTab === 'movies'
														? 'bg-cyan-500 text-white shadow-lg'
														: 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-slate-700/50'
												}`}
											>
												<FilmIcon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
												<span className="truncate">Movies ({favorites.movies?.length || 0})</span>
											</button>
											<button
												onClick={() => setActiveFavoritesTab('cinemas')}
												className={`flex-1 sm:w-42 px-3 sm:px-6 py-2.5 sm:py-3 rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 text-sm sm:text-base ${
													activeFavoritesTab === 'cinemas'
														? 'bg-cyan-500 text-white shadow-lg'
														: 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-slate-700/50'
												}`}
											>
												<HomeModernIcon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
												<span className="truncate">Cinemas ({favorites.cinemas?.length || 0})</span>
											</button>
										</div>
									</div>

									{/* Favorites Content - Inside the same card */}
									<div className="mt-6">
										{isLoadingFavorites ? (
											<ShimmerLoading variant="favorites" count={4} />
										) : (
											<>
												{activeFavoritesTab === 'movies' && (
													<div className="space-y-4">
														{favorites.movies?.length > 0 ? (
															<div className="space-y-4">
																{favorites.movies.map((movie) => (
																	<MovieCard
																		key={movie._id}
																		movie={movie}
																		showBorder={false}
																		auth={auth}
																		className="bg-gray-50 dark:bg-slate-800/30 rounded-xl p-4 hover:bg-gray-100 dark:hover:bg-slate-800/50 transition-colors duration-200"
																	/>
																))}
															</div>
														) : (
															<div className="text-center py-12">
																<FilmIcon className="w-16 h-16 text-gray-400 dark:text-slate-500 mx-auto mb-4" />
																<h3 className="text-xl font-semibold text-gray-700 dark:text-slate-300 mb-2">No Favorite Movies</h3>
																<p className="text-gray-500 dark:text-slate-400">Start exploring and add movies to your favorites!</p>
															</div>
														)}
													</div>
												)}

												{activeFavoritesTab === 'cinemas' && (
													<div className="space-y-6">
														{favorites.cinemas?.length > 0 ? (
															<div className="space-y-6">
																{favorites.cinemas.map((cinema, index) => (
																	<CinemaCard
																		key={cinema._id}
																		cinema={cinema}
																		showButton={true}
																		showBorder={false}
																		isAnimating={false}
																		index={index}
																		auth={auth}
																		mobileNoPadding={true}
																		disableHover={true}
																		noCardOnMobile={true}
																		showShadow={false}
																		onCinemaClick={() => navigate(`/cinema/${cinema._id}`)}
																	/>
																))}
															</div>
														) : (
															<div className="text-center py-12">
																<HomeModernIcon className="w-16 h-16 text-gray-400 dark:text-slate-500 mx-auto mb-4" />
																<h3 className="text-xl font-semibold text-gray-700 dark:text-slate-300 mb-2">No Favorite Cinemas</h3>
																<p className="text-gray-500 dark:text-slate-400">Start exploring and add cinemas to your favorites!</p>
															</div>
														)}
													</div>
												)}
											</>
										)}
									</div>
								</div>
							</div>
						</div>
					)}
				</div>
				</>
				)}
			</div>
		</div>
	)
}

export default Profile