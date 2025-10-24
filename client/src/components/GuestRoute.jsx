import { useContext, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'

const GuestRoute = ({ children }) => {
    const { auth } = useContext(AuthContext)
    const navigate = useNavigate()

    useEffect(() => {
        if (auth?.token) {
            // User is authenticated, redirect to home
            navigate('/', { replace: true })
        }
    }, [auth, navigate])

    // Only render children if user is not authenticated
    return auth?.token ? null : children
}

export default GuestRoute