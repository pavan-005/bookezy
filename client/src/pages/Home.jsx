import axios from 'axios'
import { useContext, useEffect, useState } from 'react'
import 'react-toastify/dist/ReactToastify.css'
import Navbar from '../components/Navbar'
import NowShowing from '../components/NowShowing'
import Banner from '../components/Banner'
import UpcomingTickets from '../components/UpcomingTickets'
import { AuthContext } from '../context/AuthContext'
import { useSearch } from '../context/SearchContext'

const Home = () => {
	const { auth } = useContext(AuthContext)
	const { searchTerm } = useSearch()
	const [selectedMovieIndex, setSelectedMovieIndex] = useState(parseInt(sessionStorage.getItem('selectedMovieIndex')))
	const [movies, setMovies] = useState([])
	const [isFetchingMoviesDone, setIsFetchingMoviesDone] = useState(false)

	const fetchMovies = async (data) => {
		try {
			setIsFetchingMoviesDone(false)
			let response
			if (auth.role === 'admin') {
				response = await axios.get('/api/movie/unreleased/showing', {
					headers: {
						Authorization: `Bearer ${auth.token}`
					}
				})
			} else {
				response = await axios.get('/api/movie/showing')
			}
			// console.log(response.data.data)
			setMovies(response.data.data)
		} catch (error) {
			console.error(error)
		} finally {
			setIsFetchingMoviesDone(true)
		}
	}

	useEffect(() => {
		// Scroll to top when component mounts
		window.scrollTo(0, 0)
		
		fetchMovies()
	}, [])

	const props = {
		movies,
		selectedMovieIndex,
		setSelectedMovieIndex,
		auth,
		isFetchingMoviesDone,
		searchTerm
	}
	return (
		<div className="min-h-screen bg-white text-gray-900 dark:bg-gray-900 dark:text-white">
			<Navbar />
			
			{/* Banner Section */}
			<div className="mx-auto max-w-7xl px-6 py-4">
				<Banner />
			</div>
			
			{/* Upcoming Tickets Section */}
			<div className="mx-auto max-w-7xl px-6 pb-4">
				<UpcomingTickets />
			</div>
			
			{/* Main Content */}
			<div className="mx-auto max-w-7xl px-6 pb-20">
				<NowShowing {...props} />
			</div>
		</div>
	)
}

export default Home
