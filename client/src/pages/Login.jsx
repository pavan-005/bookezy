import { useContext, useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { Checkbox, FormControlLabel } from '@mui/material'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import { FilmIcon } from '@heroicons/react/24/outline'
import { FilmIcon as FilmIconSolid } from '@heroicons/react/24/solid'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/solid'
import Navbar from '../components/Navbar'
import { AuthContext } from '../context/AuthContext'
import MUICustomTextField from '../components/MUICustomTextField'
import GoogleOAuthButton from '../components/GoogleOAuthButton'

const Login = () => {
    const { login, api } = useContext(AuthContext)
    const navigate = useNavigate()
    const { register, handleSubmit, control, formState: { errors } } = useForm({
        defaultValues: {
            email: '',
            password: ''
        }
    })
    const [isLoggingIn, setIsLoggingIn] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [isFormVisible, setIsFormVisible] = useState(false)
    const [rememberMe, setRememberMe] = useState(false)
    const [isDarkMode, setIsDarkMode] = useState(false)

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

    // Create MUI theme for checkbox only
    const muiTheme = createTheme({
        palette: {
            mode: isDarkMode ? 'dark' : 'light',
            primary: {
                main: '#06b6d4', // cyan-500
            },
        },
        components: {
            MuiCheckbox: {
                styleOverrides: {
                    root: {
                        color: isDarkMode ? '#9ca3af' : '#6b7280', // gray-400 : gray-500
                        '&.Mui-checked': {
                            color: '#06b6d4', // cyan-500
                        },
                    },
                },
            },
            MuiFormControlLabel: {
                styleOverrides: {
                    label: {
                        color: isDarkMode ? '#d1d5db' : '#111827', // gray-300 : gray-900
                        fontSize: '0.875rem',
                        userSelect: 'none', // Make text unselectable
                    },
                },
            },
        },
    })

    const onSubmit = async (data) => {
        setIsLoggingIn(true)
        setErrorMessage('')

        try {
            const response = await api.post('/auth/login', {
                ...data,
                rememberMe
            })

            if (response && response.data) {
                const userData = {
                    name: response.data.name,
                    email: response.data.email,
                    role: response.data.role,
                    token: response.data.token,
                    refreshToken: response.data.refreshToken
                }

                login(userData, rememberMe)

                toast.success('Login successful!', {
                    position: 'top-center',
                    autoClose: 2000,
                    pauseOnHover: false
                })

                navigate('/')
            } else {
                throw new Error('Invalid response from server')
            }
        } catch (error) {
            console.error('Login error:', error)
            const message = error.response?.data?.message || error.response?.data || error.message || 'Login failed. Please try again.'
            setErrorMessage(message)
            toast.error('Login failed', {
                position: 'top-center',
                autoClose: 3000,
                pauseOnHover: false
            })
        } finally {
            setIsLoggingIn(false)
        }
    }

    const handleGoogleSuccess = (data) => {
        if (data.user) {
            toast.success('Successfully signed in with Google!', {
                position: 'top-center',
                autoClose: 2000,
                pauseOnHover: false
            })
            navigate('/')
        }
    }

    return (
        <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900 transition-colors duration-300 overflow-x-hidden">
            <Navbar />

            <div className="flex flex-1 items-center justify-center pt-12 pb-32 md:pb-12 px-4 sm:px-6 lg:px-8 relative z-10">
                <div className={`w-full max-w-md transition-all duration-700 ease-out ${
                    isFormVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-8 scale-95'
                }`}>

                    {/* Login Form */}
                    <div className="relative">
                        {/* Glassmorphism Card */}
                        <div className="relative md:bg-white/80 md:dark:bg-gray-800/80 md:backdrop-blur-xl md:border md:border-gray-200/50 md:dark:border-gray-700/50 md:rounded-3xl md:shadow-2xl md:shadow-black/10 md:dark:shadow-black/50 md:overflow-hidden md:p-8">

                            {/* Header */}
                            <div className="text-center mb-8">
                                <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-2xl mb-6 shadow-lg shadow-cyan-500/25">
                                    <FilmIcon className="w-10 h-10 text-white" />
                                </div>
                                <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                                    Welcome Back
                                </h2>
                                <p className="text-gray-600 dark:text-gray-400">
                                    Log in to your Bookezy account
                                </p>
                            </div>

                            {/* Google OAuth Button */}
                            <div className="mb-6">
                                <GoogleOAuthButton
                                    isLoading={isLoggingIn}
                                    setIsLoading={setIsLoggingIn}
                                    onSuccess={handleGoogleSuccess}
                                    buttonText="Continue with Google"
                                />
                            </div>

                            {/* Divider */}
                            <div className="relative mt-6 mb-8">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-gray-200 dark:border-gray-700"></div>
                                </div>
                                <div className="relative flex justify-center text-sm">
                                    <span className="bg-white dark:bg-gray-800 px-4 text-gray-500 dark:text-gray-400">
                                        Or continue with email
                                    </span>
                                </div>
                            </div>

                            {/* Form */}
                            <form 
                                className="space-y-6" 
                                onSubmit={handleSubmit(onSubmit)}
                                name="loginForm"
                                method="post"
                                autoComplete="on"
                            >
                                {/* Email Input */}
                                <div>
                                    <Controller
                                        name="email"
                                        control={control}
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
                                                id="email-input"
                                                error={!!(error || errorMessage)}
                                                helperText={error?.message}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault()
                                                        const passwordInput = document.getElementById('password-input')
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
                                        rules={{ required: 'Password is required' }}
                                        render={({ field, fieldState: { error } }) => (
                                            <MUICustomTextField
                                                {...field}
                                                label="Password"
                                                type={showPassword ? 'text' : 'password'}
                                                name="password"
                                                autoComplete="current-password"
                                                id="password-input"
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
                                                        handleSubmit(onSubmit)()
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

                                {/* Remember Me and Forgot Password */}
                                <div className="flex items-center justify-between">
                                    <ThemeProvider theme={muiTheme}>
                                        <FormControlLabel
                                            control={
                                                <Checkbox
                                                    checked={rememberMe}
                                                    onChange={(e) => setRememberMe(e.target.checked)}
                                                    size="small"
                                                />
                                            }
                                            label="Stay logged in"
                                        />
                                    </ThemeProvider>
                                    <Link
                                        to="/forgot-password"
                                        className="text-sm text-cyan-600 dark:text-cyan-400 transition-all duration-200 hover:text-cyan-700 dark:hover:text-cyan-300"
                                    >
                                        Forgot password?
                                    </Link>
                                </div>

                                {/* Login Button */}
                                <button
                                    type="submit"
                                    disabled={isLoggingIn}
                                    className="w-full relative overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 py-4 px-6 font-semibold text-lg text-white shadow-lg shadow-cyan-500/25 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 group"
                                    style={{ height: '56px' }}
                                >
                                    <span className={`flex items-center justify-center gap-3 transition-all duration-300 ${isLoggingIn ? 'opacity-0' : 'opacity-100'}`}>
                                        <FilmIconSolid className="w-5 h-5" />
                                        Log In
                                    </span>

                                    {isLoggingIn && (
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <div className="flex items-center gap-3">
                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                <span>Signing you in...</span>
                                            </div>
                                        </div>
                                    )}

                                    <div className="absolute inset-0 bg-gradient-to-r from-cyan-400/20 to-blue-400/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
                                </button>
                            </form>

                            {/* Register Link */}
                            <div className="text-center mt-6">
                                <p className="text-gray-600 dark:text-gray-400">
                                    New to Bookezy?{' '}
                                    <Link
                                        to="/register"
                                        className="font-semibold text-cyan-600 dark:text-cyan-400 transition-all duration-200 hover:text-cyan-700 dark:hover:text-cyan-300"
                                    >
                                        Create account
                                    </Link>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Login