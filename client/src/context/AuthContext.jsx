import axios from 'axios'
import { createContext, useEffect, useState, useCallback } from 'react'

// Create axios instance with interceptors
const api = axios.create({
	baseURL: import.meta.env.VITE_SERVER_URL || '',
	timeout: 10000,
})

// Request interceptor to add auth token
api.interceptors.request.use(
	(config) => {
		const currentAuth = JSON.parse(sessionStorage.getItem('auth') || localStorage.getItem('auth') || 'null')
		if (currentAuth?.token) {
			config.headers.Authorization = `Bearer ${currentAuth.token}`
		}
		return config
	},
	(error) => Promise.reject(error)
)

// Response interceptor to handle token expiration
api.interceptors.response.use(
	(response) => {
		// Extend session for "Remember Me" users on successful API calls
		const currentAuth = JSON.parse(sessionStorage.getItem('auth') || localStorage.getItem('auth') || 'null')
		if (currentAuth?.storageType === 'local' && currentAuth?.refreshToken) {
			// Extend session by another 30 days for active "Remember Me" users
			const newExpirationTime = Date.now() + (30 * 24 * 60 * 60 * 1000)
			const extendedAuth = {
				...currentAuth,
				expiresAt: newExpirationTime
			}
			localStorage.setItem('auth', JSON.stringify(extendedAuth))
			// Note: Context state will be updated when getStoredAuth() is called
		}
		return response
	},
	async (error) => {
		const originalRequest = error.config

		if (error.response?.status === 401 && !originalRequest._retry) {
			originalRequest._retry = true

			try {
				// Try to refresh token
				const authData = JSON.parse(sessionStorage.getItem('auth') || localStorage.getItem('auth') || 'null')
				if (authData?.refreshToken) {
					const refreshResponse = await api.post('/auth/refresh-token', {
						refreshToken: authData.refreshToken
					})

					// Update stored auth data with extended session for "Remember Me" users
					const newExpirationTime = authData.storageType === 'local'
						? Date.now() + (30 * 24 * 60 * 60 * 1000) // Extend by 30 days for remember me
						: Date.now() + (15 * 60 * 1000) // 15 minutes for session

					const newAuthData = {
						...authData,
						token: refreshResponse.data.token,
						expiresAt: newExpirationTime
					}

					const storage = authData.storageType === 'local' ? localStorage : sessionStorage
					storage.setItem('auth', JSON.stringify(newAuthData))

					// Update context state
					setAuth(newAuthData)

					// Retry original request with new token
					originalRequest.headers.Authorization = `Bearer ${refreshResponse.data.token}`
					return api(originalRequest)
				}
			} catch (refreshError) {
				console.error('Token refresh failed:', refreshError)
				// Clear auth data and redirect to login
				sessionStorage.removeItem('auth')
				localStorage.removeItem('auth')
				setAuth({
					name: null,
					email: null,
					role: null,
					token: null,
					expiresAt: null,
					refreshToken: null,
					storageType: 'session'
				})
				window.location.href = '/login'
			}
		}

		return Promise.reject(error)
	}
)

const AuthContext = createContext()

const AuthContextProvider = ({ children }) => {
	// Function to decode JWT token and get user ID
	const decodeToken = (token) => {
		try {
			const payload = JSON.parse(atob(token.split('.')[1]))
			return payload.id
		} catch (error) {
			console.error('Error decoding token:', error)
			return null
		}
	}

	// Check both sessionStorage and localStorage for persisted auth
	const getStoredAuth = () => {
		const sessionAuth = sessionStorage.getItem('auth')
		const localAuth = localStorage.getItem('auth')

	// Check both storages for valid auth data
	let validAuth = null
	let storageType = 'session'

	// First check sessionStorage
	if (sessionAuth && sessionAuth !== 'null') {
		try {
			const authData = JSON.parse(sessionAuth)
			if (authData.expiresAt && Date.now() < authData.expiresAt) {
				// If id is missing, decode it from token
				if (!authData.id && authData.token) {
					authData.id = decodeToken(authData.token)
				}
				validAuth = authData
				storageType = 'session'
			}
		} catch (error) {
			console.error('Error parsing session auth:', error)
			sessionStorage.removeItem('auth')
		}
	}

	// If no valid session auth, check localStorage
	if (!validAuth && localAuth && localAuth !== 'null') {
		try {
			const authData = JSON.parse(localAuth)
			if (authData.expiresAt && Date.now() < authData.expiresAt) {
				// If id is missing, decode it from token
				if (!authData.id && authData.token) {
					authData.id = decodeToken(authData.token)
				}
				validAuth = authData
				storageType = authData.storageType || 'local'
			}
		} catch (error) {
			console.error('Error parsing local auth:', error)
			localStorage.removeItem('auth')
		}
	}		if (validAuth) {
			// If we added the id by decoding the token, save it back to storage
			if (validAuth.id && validAuth.token) {
				const storage = storageType === 'local' ? localStorage : sessionStorage
				storage.setItem('auth', JSON.stringify(validAuth))
			}
			return { ...validAuth, storageType }
		}

		return {
			id: null,
			name: null,
			email: null,
			role: null,
			token: null,
			expiresAt: null,
			refreshToken: null,
			storageType: 'session' // Default to session storage
		}
	}

	const [auth, setAuth] = useState(getStoredAuth)

	const [isRefreshing, setIsRefreshing] = useState(false)

	// Extend session for "Remember Me" users on activity
	const extendSession = useCallback(() => {
		if (auth.storageType === 'local' && auth.refreshToken) {
			// Only extend for "Remember Me" users (localStorage with refresh token)
			const newExpirationTime = Date.now() + (30 * 24 * 60 * 60 * 1000) // Extend by another 30 days
			const extendedAuth = {
				...auth,
				expiresAt: newExpirationTime
			}

			setAuth(extendedAuth)
			localStorage.setItem('auth', JSON.stringify(extendedAuth))
		}
	}, [auth])

		// Enhanced login with persistent storage option
	const login = useCallback((userData, rememberMe = false) => {
		// Set expiration based on remember me preference
		const expirationTime = rememberMe
			? Date.now() + (30 * 24 * 60 * 60 * 1000) // 30 days for "Stay logged in" (gets extended on activity)
			: Date.now() + (24 * 60 * 60 * 1000) // 24 hours for session-only (until browser closes)

		const authData = {
			id: userData.id,
			name: userData.name,
			email: userData.email,
			role: userData.role,
			token: userData.token,
			refreshToken: userData.refreshToken || null, // Only "Stay logged in" users get refresh tokens
			expiresAt: expirationTime,
			storageType: rememberMe ? 'local' : 'session'
		}

		setAuth(authData)

		// Store in appropriate storage
		if (rememberMe) {
			// "Stay logged in" users: store in localStorage only
			localStorage.setItem('auth', JSON.stringify(authData))
			sessionStorage.removeItem('auth') // Clear session storage
		} else {
			// Session-only users: store in both localStorage and sessionStorage for cross-tab access
			localStorage.setItem('auth', JSON.stringify(authData))
			sessionStorage.setItem('auth', JSON.stringify(authData))
		}
	}, [])

	// Secure logout with storage cleanup
	const logout = useCallback(() => {
		// Clear auth state first
		setAuth({
			name: null,
			email: null,
			role: null,
			token: null,
			expiresAt: null,
			refreshToken: null,
			storageType: 'session'
		})

		// Clear storage to trigger logout in other tabs
		// Set to null instead of removeItem to ensure storage event fires
		localStorage.setItem('auth', null)
		sessionStorage.setItem('auth', null)

		// Clear any cached data (but preserve the auth key as null)
		// Note: We don't clear all localStorage to avoid affecting other app data
	}, [])

	// Check if token is expired
	const isTokenExpired = useCallback(() => {
		if (!auth.token || !auth.expiresAt) return false
		// Check 5 minutes before expiration to allow refresh
		return Date.now() > (auth.expiresAt - 5 * 60 * 1000)
	}, [auth])

	// Refresh token function
	const refreshToken = useCallback(async () => {
		if (isRefreshing || !auth.refreshToken) return

		try {
			setIsRefreshing(true)
			const response = await api.post('/auth/refresh-token', {
				refreshToken: auth.refreshToken
			})

			const newAuthData = {
				...auth,
				token: response.data.token,
				expiresAt: Date.now() + (15 * 60 * 1000) // 15 minutes
			}

			setAuth(newAuthData)
			const storage = auth.storageType === 'local' ? localStorage : sessionStorage
			storage.setItem('auth', JSON.stringify(newAuthData))
		} catch (error) {
			console.error('Token refresh failed:', error)
			logout()
		} finally {
			setIsRefreshing(false)
		}
	}, [auth, isRefreshing, logout])

	// Get current user data
	const getUser = useCallback(async () => {
		try {
			if (!auth.token) return

			// Check if token needs refresh
			if (isTokenExpired()) {
				await refreshToken()
			}

			const response = await api.get('/auth/me')
			const updatedAuth = {
				...auth,
				name: response.data.data.name,
				email: response.data.data.email,
				role: response.data.data.role
			}

			if (
				updatedAuth.name !== auth.name ||
				updatedAuth.email !== auth.email ||
				updatedAuth.role !== auth.role
			) {
				setAuth(updatedAuth)
				sessionStorage.setItem('auth', JSON.stringify(updatedAuth))
			}
		} catch (error) {
			console.error('Failed to get user data:', error)
			if (error.response?.status === 401) {
				logout()
			}
		}
	}, [auth, isTokenExpired, refreshToken, logout])

	// Periodic token validation
	useEffect(() => {
		const interval = setInterval(() => {
			if (auth.token && isTokenExpired()) {
				refreshToken()
			}
		}, 5 * 60 * 1000) // Check every 5 minutes

		return () => clearInterval(interval)
	}, [auth.token, isTokenExpired, refreshToken])

	// Initial user data fetch
	useEffect(() => {
		if (auth.token) {
			getUser()
		}
	}, [])

	// Save to appropriate storage when auth changes
	useEffect(() => {
		if (auth.token) {
			const storage = auth.storageType === 'local' ? localStorage : sessionStorage
			storage.setItem('auth', JSON.stringify(auth))
		} else {
			// When logging out, set storage to null instead of removing
			localStorage.setItem('auth', 'null')
			sessionStorage.setItem('auth', 'null')
		}
	}, [auth])

	// Listen for storage changes to sync context with extended sessions and handle logout
	useEffect(() => {
		const handleStorageChange = (e) => {
			if (e.key === 'auth') {
				try {
					if (e.newValue && e.newValue !== 'null') {
						// Auth data was added/updated
						const newAuth = JSON.parse(e.newValue)
						if (newAuth && newAuth.token) {
							// Only update if the data is different to avoid unnecessary re-renders
							setAuth(prevAuth => {
								if (prevAuth.token !== newAuth.token ||
									prevAuth.expiresAt !== newAuth.expiresAt) {
									return newAuth
								}
								return prevAuth
							})
						}
					} else {
						// Auth data was cleared (logout from another tab) or set to null
						setAuth({
							name: null,
							email: null,
							role: null,
							token: null,
							expiresAt: null,
							refreshToken: null,
							storageType: 'session'
						})
						// Only redirect if this is not the initiating tab
						// The initiating tab handles its own redirect
						if (window.location.pathname !== '/login') {
							window.location.href = '/login'
						}
					}
				} catch (error) {
					console.error('Error parsing storage auth:', error)
					// If parsing fails, assume logout for security
					setAuth({
						name: null,
						email: null,
						role: null,
						token: null,
						expiresAt: null,
						refreshToken: null,
						storageType: 'session'
					})
					if (window.location.pathname !== '/login') {
						window.location.href = '/login'
					}
				}
			}
		}

		window.addEventListener('storage', handleStorageChange)
		return () => window.removeEventListener('storage', handleStorageChange)
	}, [])

	// Tab counting for session logout on browser close
	useEffect(() => {
		// Increment tab count on page load
		const currentCount = parseInt(localStorage.getItem('tabCount') || '0', 10)
		localStorage.setItem('tabCount', (currentCount + 1).toString())

		const handleBeforeUnload = () => {
			// Decrement tab count on page unload
			const count = parseInt(localStorage.getItem('tabCount') || '0', 10) - 1
			if (count <= 0) {
				// Last tab closed, clear session auth data
				localStorage.removeItem('tabCount')
				const authData = localStorage.getItem('auth')
				if (authData && authData !== 'null') {
					try {
						const parsed = JSON.parse(authData)
						if (parsed.storageType === 'session') {
							localStorage.removeItem('auth')
						}
					} catch (error) {
						console.error('Error clearing session auth on browser close:', error)
					}
				}
			} else {
				localStorage.setItem('tabCount', count.toString())
			}
		}

		window.addEventListener('beforeunload', handleBeforeUnload)

		return () => {
			window.removeEventListener('beforeunload', handleBeforeUnload)
			// Also handle cleanup on component unmount
			const count = parseInt(localStorage.getItem('tabCount') || '0', 10) - 1
			if (count <= 0) {
				localStorage.removeItem('tabCount')
				const authData = localStorage.getItem('auth')
				if (authData && authData !== 'null') {
					try {
						const parsed = JSON.parse(authData)
						if (parsed.storageType === 'session') {
							localStorage.removeItem('auth')
						}
					} catch (error) {
						console.error('Error clearing session auth on unmount:', error)
					}
				}
			} else {
				localStorage.setItem('tabCount', count.toString())
			}
		}
	}, [])

	const value = {
		auth,
		setAuth,
		login,
		logout,
		isTokenExpired,
		refreshToken,
		api, // Export configured axios instance
		isRefreshing
	}

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export { AuthContext, AuthContextProvider }
