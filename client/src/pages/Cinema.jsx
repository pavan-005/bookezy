import axios from 'axios'
import { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import 'react-toastify/dist/ReactToastify.css'
import CinemaLists from '../components/CinemaLists'
import Navbar from '../components/Navbar'
import { AuthContext } from '../context/AuthContext'

const Cinema = () => {
	const { auth } = useContext(AuthContext)
	const navigate = useNavigate()
	const [cinemas, setCinemas] = useState([])
	const [isFetchingCinemas, setIsFetchingCinemas] = useState(true)
	const [isAnimating, setIsAnimating] = useState(false)

	const fetchCinemas = async () => {
		const fetchStart = Date.now()
		try {
			setIsFetchingCinemas(true)
			let response
			if (auth.role === 'admin') {
				response = await axios.get('/api/cinema/unreleased', {
					headers: {
						Authorization: `Bearer ${auth.token}`
					}
				})
			} else {
				response = await axios.get('/api/cinema')
			}

			setCinemas(response.data.data)
		} catch (error) {
			console.error(error)
		} finally {
			const elapsed = Date.now() - fetchStart
			const delay = Math.max(0, 750 - elapsed)
			setTimeout(() => setIsFetchingCinemas(false), delay)
		}
	}

	const handleCinemaSelect = (cinema, index) => {
		setIsAnimating(true)
		
		sessionStorage.setItem('selectedCinemaId', cinema._id)
		sessionStorage.setItem('selectedCinemaName', cinema.name)
		sessionStorage.setItem('selectedCinemaIndex', index)
		
		setTimeout(() => {
			navigate(`/cinema/${cinema._id}/movies`)
		}, 200)
	}

	useEffect(() => {
		// Scroll to top when component mounts
		window.scrollTo(0, 0)

		fetchCinemas()

	}, [auth, navigate])

	const cinemaListsProps = {
		cinemas,
		selectedCinemaIndex: null,
		setSelectedCinemaIndex: null,
		fetchCinemas,
		auth,
		isFetchingCinemas,
		onCinemaSelect: handleCinemaSelect,
		search: '',
		allowSelection: false,
		isAnimating
	}

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900">
			<Navbar />
			
			{/* Main Content */}
			<div className="max-w-7xl mx-auto px-6 py-4 pb-20">
				
				{/* Page Title */}
				<div className="text-center mb-8">
					<h1 className="text-5xl md:text-6xl font-bold text-gray-900 dark:text-white mb-4">
						{auth.role === 'admin' ? 'Cinema Management' : 'Choose Your Cinema'}
					</h1>
					<p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
						{auth.role === 'admin' 
							? 'Manage your cinema locations with powerful tools' 
							: 'Select from our premium cinemas and discover the magic of cinema'
						}
					</p>
					<div className="mt-6 w-24 h-1 bg-cyan-600 mx-auto rounded-full"></div>
				</div>

				{/* Cinema Lists Component */}
				<div>
					<CinemaLists {...cinemaListsProps} />
				</div>
			</div>
		</div>
	)
}

export default Cinema
