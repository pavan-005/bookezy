import { FilmIcon } from '@heroicons/react/24/outline'
import axios from 'axios'
import { useContext, useEffect, useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import MovieLists from '../components/MovieLists'
import Navbar from '../components/Navbar'
import ShimmerLoading from '../components/ShimmerLoading'
import { AuthContext } from '../context/AuthContext'

const Movie = () => {
	const { auth, api } = useContext(AuthContext)
	const {
		register,
		handleSubmit,
		reset,
		watch
	} = useForm({
		defaultValues: {
			name: '',
			img: '',
			description: '',
			releaseDate: new Date().toISOString().split('T')[0],
			trailerUrl: '',
			director: '',
			genre: '',
			length: '',
			minutes: ''
		}
	})

	const [movies, setMovies] = useState([])
	const [isFetchingMoviesDone, setIsFetchingMoviesDone] = useState(false)
	const [isAddingMovie, SetIsAddingMovie] = useState(false)
	const [showAddMovieForm, setShowAddMovieForm] = useState(false)
	const [currentPage, setCurrentPage] = useState(1)
	const [hasMoreMovies, setHasMoreMovies] = useState(true)
	const [isLoadingMore, setIsLoadingMore] = useState(false)
	const adminSectionRef = useRef(null)

	const fetchMovies = async (page = 1, isLoadMore = false) => {
		const fetchStart = Date.now()
		try {
			if (!isLoadMore) {
				setIsFetchingMoviesDone(false)
			} else {
				setIsLoadingMore(true)
			}
			
			const response = await axios.get(`/api/movie?page=${page}&limit=20`)
			// console.log(response.data)
			
			const newMovies = response.data.data || []
			const hasMore = response.data.hasMore || false
			
			if (isLoadMore) {
				setMovies(prevMovies => [...prevMovies, ...newMovies])
			} else {
				reset()
				setMovies(newMovies)
			}
			
			// Use backend's hasMore response
			setHasMoreMovies(hasMore)
			setCurrentPage(page)
			
		} catch (error) {
			console.error(error)
		} finally {
			const elapsed = Date.now() - fetchStart
			const delay = Math.max(0, 1000 - elapsed)
			
			if (!isLoadMore) {
				setTimeout(() => setIsFetchingMoviesDone(true), delay)
			} else {
				setTimeout(() => setIsLoadingMore(false), delay)
			}
		}
	}

	useEffect(() => {
		// Scroll to top when component mounts
		window.scrollTo(0, 0)
		
		fetchMovies()
	}, [])

	// Infinite scroll effect
	useEffect(() => {
		const handleScroll = () => {
			// Check if user has reached the bottom (with small tolerance for precision)
			const isAtBottom = window.innerHeight + window.scrollY >= document.documentElement.offsetHeight - 50
			
			if (isAtBottom && hasMoreMovies && !isLoadingMore && isFetchingMoviesDone) {
				fetchMovies(currentPage + 1, true)
			}
		}

		window.addEventListener('scroll', handleScroll)
		return () => window.removeEventListener('scroll', handleScroll)
	}, [hasMoreMovies, isLoadingMore, isFetchingMoviesDone, currentPage])

	const onAddMovie = async (data) => {
		try {
			data.length = (parseInt(data.lengthHr) || 0) * 60 + (parseInt(data.lengthMin) || 0)
			// Convert genre string to array
			if (data.genre) {
				data.genre = data.genre.split(',').map(genre => genre.trim()).filter(genre => genre)
			}
			// Convert stars string to array
			if (data.stars) {
				data.stars = data.stars.split(',').map(star => star.trim()).filter(star => star)
			}
			// Convert director string to array
			if (data.director) {
				data.director = data.director.split(',').map(director => director.trim()).filter(director => director)
			}
			// Convert writer string to array
			if (data.writer) {
				data.writer = data.writer.split(',').map(writer => writer.trim()).filter(writer => writer)
			}
			// Convert releaseDate to proper format
			if (data.releaseDate) {
				data.releaseDate = new Date(data.releaseDate)
			}
			SetIsAddingMovie(true)
			const response = await api.post('/api/movie', data)
			// console.log(response.data)
			// Reset pagination when adding new movie
			setCurrentPage(1)
			setHasMoreMovies(true)
			fetchMovies(1, false)
			toast.success('Add movie successful!', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error(error)
			toast.error('Error', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} finally {
			SetIsAddingMovie(false)
		}
	}

	const handleDelete = (movie) => {
		const confirmed = window.confirm(
			`Do you want to delete movie ${movie.name}, including its showtimes and tickets?`
		)
		if (confirmed) {
			onDeleteMovie(movie._id)
		}
	}

	const onDeleteMovie = async (id) => {
		try {
			const response = await api.delete(`/api/movie/${id}`)
			// console.log(response.data)
			// Reset pagination when deleting movie
			setCurrentPage(1)
			setHasMoreMovies(true)
			fetchMovies(1, false)
			toast.success('Delete movie successful!', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error(error)
			toast.error('Error', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		}
	}

	const inputHr = parseInt(watch('lengthHr')) || 0
	const inputMin = parseInt(watch('lengthMin')) || 0
	const sumMin = inputHr * 60 + inputMin
	const hr = Math.floor(sumMin / 60)
	const min = sumMin % 60

	const handleToggleAddMovie = () => {
		setShowAddMovieForm(!showAddMovieForm)
		
		// If opening the form, scroll to the admin section after a short delay
		if (!showAddMovieForm) {
			setTimeout(() => {
				adminSectionRef.current?.scrollIntoView({
					behavior: 'smooth',
					block: 'start'
				})
			}, 150)
		}
	}

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900">
			<Navbar />
			{/* Main Content */}
			<div className="max-w-7xl mx-auto px-6 py-4 pb-20">
				{/* Page Title */}
				<div className="text-center mb-8">
					<h1 className="text-5xl md:text-6xl font-bold text-gray-900 dark:text-white mb-4">
						{auth.role === 'admin' ? 'Movie Management' : 'Discover Movies'}
					</h1>
					<p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
						{auth.role === 'admin' 
							? 'Manage your cinema\'s movie collection with powerful tools' 
							: 'Explore our curated collection of amazing films'
						}
					</p>
					<div className="mt-6 w-24 h-1 bg-cyan-600 mx-auto rounded-full"></div>
				</div>

				{/* Admin Section */}
				{auth.role === 'admin' && (
					<div className="mb-8" ref={adminSectionRef}>
						{/* Add Movie Toggle Button */}
						<div className="flex justify-center mb-6">
							<button
								type="button"
								onClick={handleToggleAddMovie}
								className="flex items-center space-x-3 px-8 py-4 bg-cyan-600 text-white font-semibold rounded-2xl transform hover:bg-cyan-700 hover:shadow-xl transition-all duration-300"
							>
								<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
								</svg>
								<span>Add New Movie</span>
								<svg 
									className={`w-5 h-5 transition-transform duration-300 ${showAddMovieForm ? 'rotate-180' : ''}`} 
									fill="none" 
									stroke="currentColor" 
									viewBox="0 0 24 24"
								>
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
								</svg>
							</button>
						</div>

						{/* Collapsible Add Movie Form */}
						{showAddMovieForm && (
							<div className="p-8 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
								<form
									onSubmit={handleSubmit(onAddMovie)}
									className="space-y-8"
								>
									<div className="flex items-center gap-4 mb-8">
										<div className="w-12 h-12 rounded-full bg-cyan-600 flex items-center justify-center">
											<FilmIcon className="w-6 h-6 text-white" />
										</div>
										<div>
											<h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add New Movie</h2>
											<p className="text-gray-600 dark:text-gray-300">Fill in the details to add a new movie to your collection</p>
										</div>
									</div>

									{/* Desktop-Friendly Grid Layout */}
									<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
										{/* Left Column - Form Fields */}
										<div className="lg:col-span-2 space-y-6">
											<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
												<div className="space-y-2">
													<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Movie Title</label>
													<input
														type="text"
														required
														className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
														placeholder="Enter movie title..."
														{...register('name', { required: true })}
													/>
												</div>
												
												<div className="space-y-2">
													<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Poster URL</label>
													<input
														type="text"
														required
														className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
														placeholder="https://example.com/poster.jpg"
														{...register('img', { required: true })}
													/>
												</div>
											</div>
											
											<div className="space-y-2">
												<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Description</label>
												<textarea
													rows="4"
													required
													className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300 resize-none"
													placeholder="Enter movie description..."
													{...register('description', { required: true })}
												/>
											</div>
											
											<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
												<div className="space-y-2">
													<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Genre</label>
													<input
														type="text"
														required
														className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
														placeholder="Action, Adventure, Sci-Fi"
														{...register('genre', { required: true })}
													/>
												</div>
												
												<div className="space-y-2">
													<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Age Rating</label>
													<select
														required
														className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
														{...register('ageRating', { required: true })}
													>
														<option value="" className="bg-gray-100 dark:bg-gray-800">Select Age Rating</option>
														<option value="G" className="bg-gray-100 dark:bg-gray-800">G</option>
														<option value="PG" className="bg-gray-100 dark:bg-gray-800">PG</option>
														<option value="PG-13" className="bg-gray-100 dark:bg-gray-800" defaultValue>PG-13</option>
														<option value="R" className="bg-gray-100 dark:bg-gray-800">R</option>
														<option value="NC-17" className="bg-gray-100 dark:bg-gray-800">NC-17</option>
													</select>
												</div>
												
												<div className="space-y-2">
													<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Release Date</label>
													<input
														type="date"
														required
														className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
														defaultValue={new Date().toISOString().split('T')[0]}
														{...register('releaseDate', { required: true })}
													/>
												</div>
											</div>
											
											<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
												<div className="space-y-2">
													<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Trailer URL</label>
													<input
														type="url"
														required
														className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
														placeholder="https://youtube.com/watch?v=..."
														{...register('trailerUrl', { required: true })}
													/>
												</div>
												
												<div className="grid grid-cols-2 gap-4">
													<div className="space-y-2">
														<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Hours</label>
														<input
															type="number"
															min="0"
															max="20"
															required
															className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
															placeholder="2"
															{...register('lengthHr', { required: true })}
														/>
													</div>
													
													<div className="space-y-2">
														<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Minutes</label>
														<input
															type="number"
															min="0"
															max="59"
															required
															className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
															placeholder="30"
															{...register('lengthMin', { required: true })}
														/>
													</div>
												</div>
											</div>
											
											<div className="text-right">
												<span className="text-cyan-400 font-semibold">{`${hr}h ${min}m / ${sumMin}m total`}</span>
											</div>

											{/* Cast and Crew Section */}
											<div className="space-y-4">
												<h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-600 pb-2">Cast and Crew</h3>

												<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
													<div className="space-y-2">
														<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Director(s)</label>
														<input
															type="text"
															className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
															placeholder="Enter director name..."
															{...register('director')}
														/>
													</div>

													<div className="space-y-2">
														<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Writer(s)</label>
														<input
															type="text"
															className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
															placeholder="Enter writer name..."
															{...register('writer')}
														/>
													</div>
												</div>

												<div className="space-y-2">
													<label className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Stars</label>
													<input
														type="text"
														className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
														placeholder="Enter star names (comma separated)..."
														{...register('stars')}
													/>
												</div>
											</div>
										</div>
										
										{/* Right Column - Preview & Submit */}
										<div className="flex flex-col items-center justify-start space-y-6">
											{watch('img') && (
												<div className="relative group">
													<img 
														src={watch('img')} 
														className="h-80 w-56 rounded-2xl object-cover shadow-2xl" 
														alt="Movie poster preview"
													/>
												</div>
											)}
											
											<button
												className="w-full px-8 py-4 bg-cyan-600 text-white font-semibold rounded-2xl hover:bg-cyan-700 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
												type="submit"
												disabled={isAddingMovie}
											>
												{isAddingMovie ? (
													<div className="flex items-center justify-center space-x-2">
														<div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
														<span>Adding Movie...</span>
													</div>
												) : (
													<div className="flex items-center justify-center space-x-2">
														<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
															<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
														</svg>
														<span>Add Movie</span>
													</div>
												)}
											</button>
										</div>
									</div>
								</form>
							</div>
						)}
					</div>
				)}

				{/* Movies Grid */}
				<div>
					<MovieLists
						movies={movies}
						search={''}
						canManage={auth.role === 'admin'}
						isLoading={!isFetchingMoviesDone}
						auth={auth}
						{...(auth.role === 'admin' ? { handleDelete } : {})}
					/>
					
					{/* Loading More Indicator */}
					{isLoadingMore && (
						<div className="mt-8">
							<ShimmerLoading variant="movie-loading-more" count={8} />
						</div>
					)}
					
					{/* End of content indicator */}
					{!hasMoreMovies && movies.length > 0 && (
						<div className="text-center py-8 md:pt-16">
							<div className="inline-flex items-center px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-full border border-gray-300 dark:border-gray-600">
								<span className="text-gray-600 dark:text-gray-300 text-sm">You've reached the end</span>
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	)
}

export default Movie
