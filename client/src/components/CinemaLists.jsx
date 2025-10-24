import { PlusIcon, HomeModernIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { useState, useRef, useContext } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import ShimmerLoading from './ShimmerLoading'
import CinemaCard from './CinemaCard'
import { AuthContext } from '../context/AuthContext'

const CinemaLists = ({
	cinemas,
	selectedCinemaIndex,
	setSelectedCinemaIndex,
	fetchCinemas,
	auth,
	isFetchingCinemas = false,
	onCinemaSelect,
	search = '',
	allowSelection = false,
	isAnimating = false
}) => {
	const { api } = useContext(AuthContext)
	const {
		register,
		handleSubmit,
		reset,
		watch,
		formState: { errors }
	} = useForm({
		defaultValues: {
			name: '',
			location: '',
			address: '',
			lastRow: '',
			lastColumn: ''
		}
	})

	const [isAdding, SetIsAdding] = useState(false)
	const [showAddCinemaForm, setShowAddCinemaForm] = useState(false)
	const [screenConfigs, setScreenConfigs] = useState([
		{ id: 1, row: 'H', column: 10, pricePerSeat: 200 }
	])
	const [isCreatingScreens, setIsCreatingScreens] = useState(false)
	const adminSectionRef = useRef(null)

	const onCreateCinema = async (data) => {
		try {
			SetIsAdding(true)
			const response = await api.post('/api/cinema', data)
			reset()
			fetchCinemas(data.name)
			toast.success('Cinema created successfully!', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error(error)
			toast.error('Error creating cinema', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} finally {
			SetIsAdding(false)
		}
	}

	const onCreateCinemaWithScreens = async (data) => {
		try {
			setIsCreatingScreens(true)
			
			// First create the cinema
			const cinemaResponse = await api.post('/api/cinema', { 
				name: data.name,
				location: data.location,
				address: data.address
			})

			const cinemaId = cinemaResponse.data.data._id

			// Create screens sequentially to ensure proper numbering
			for (const config of screenConfigs) {
				await api.post('/api/screen', {
					cinema: cinemaId,
					row: config.row,
					column: config.column,
					pricePerSeat: config.pricePerSeat
				})
			}

			reset()
			// Don't close the form, just reset it
			setScreenConfigs([{ id: 1, row: 'H', column: 10, pricePerSeat: 200 }])
			fetchCinemas()
			
			toast.success(`Cinema with ${screenConfigs.length} screens created successfully!`, {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error(error)
			
			const errorMessage = error.response?.data?.message || 'Error creating cinema with screens'
			toast.error(errorMessage, {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} finally {
			setIsCreatingScreens(false)
		}
	}

	const handleToggleAddCinema = () => {
		setShowAddCinemaForm(!showAddCinemaForm)
		
		// If opening the form, scroll to the admin section after a short delay
		if (!showAddCinemaForm) {
			setTimeout(() => {
				adminSectionRef.current?.scrollIntoView({
					behavior: 'smooth',
					block: 'start'
				})
			}, 150)
		}
	}

	const addScreenConfig = () => {
		const newId = Math.max(...screenConfigs.map(t => t.id)) + 1
		setScreenConfigs([...screenConfigs, { id: newId, row: 'H', column: 10, pricePerSeat: 200 }])
	}

	const removeScreenConfig = (id) => {
		if (screenConfigs.length > 1) {
			setScreenConfigs(screenConfigs.filter(t => t.id !== id))
		}
	}

	const updateScreenConfig = (id, field, value) => {
		setScreenConfigs(screenConfigs.map(t => 
			t.id === id ? { ...t, [field]: value } : t
		))
	}

	const handleDelete = (cinema) => {
		const confirmed = window.confirm(
			`Do you want to delete cinema ${cinema.name}, including all its screens, showtimes and tickets?`
		)
		if (confirmed) {
			onDeleteCinema(cinema._id)
		}
	}

	const onDeleteCinema = async (id) => {
		try {
			const response = await api.delete(`/api/cinema/${id}`)
			fetchCinemas()
			toast.success('Delete cinema successful!', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error(error)
			toast.error('Error deleting cinema', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		}
	}

	const generateRowOptions = () => {
		const rows = []
		for (let i = 0; i < 26; i++) {
			rows.push(String.fromCharCode(65 + i)) // A-Z
		}
		// Add double letter combinations for larger screens
		for (let i = 0; i < 4; i++) {
			for (let j = 0; j < 26; j++) {
				rows.push(String.fromCharCode(65 + i) + String.fromCharCode(65 + j)) // AA-DZ
			}
		}
		return rows.slice(0, 30) // Limit to reasonable number
	}

	const CinemaListsInner = ({ cinemas }) => {
		// Filter cinemas based on search term like MovieLists does
		const cinemasList = cinemas?.filter((cinema) => cinema.name.toLowerCase().includes(search?.toLowerCase() || '')) || []

		return cinemasList.length ? (
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{cinemasList.map((cinema, index) => {
					const originalIndex = cinemas.findIndex(t => t._id === cinema._id)
					const isSelected = allowSelection && selectedCinemaIndex === originalIndex
					return (
						<CinemaCard
							key={cinema._id}
							cinema={cinema}
							showButton={true}
							allowSelection={allowSelection}
							isSelected={isSelected}
							isAnimating={isAnimating}
							index={index}
							auth={auth}
							mobileNoPadding={true}
							enableDesktopHover={true}
							showShadow={false}
							showBottomLine={false}
							noCardOnMobile={true}
							showDesktopBorder={true}
							canManage={auth?.role === 'admin'}
							handleDelete={handleDelete}
							onCinemaClick={() => {
								if (onCinemaSelect) {
									onCinemaSelect(cinema, originalIndex)
								} else if (setSelectedCinemaIndex) {
									// Admin selection mode
									setSelectedCinemaIndex(originalIndex)
									sessionStorage.setItem('selectedCinemaIndex', originalIndex)
								}
							}}
						/>
					)
				})}
			</div>
		) : (
			<div className="flex flex-col items-center justify-center py-20 text-center">
				<div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
					<HomeModernIcon className="w-12 h-12 text-gray-400 dark:text-gray-500" />
				</div>
				<h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">No cinemas found</h3>
				<p className="text-gray-600 dark:text-gray-400 max-w-md text-lg">
					{search ? 
						`No cinemas match "${search}". Try adjusting your search terms.` : 
						'There are no cinemas available at the moment. Please check back later.'
					}
				</p>
			</div>
		)
	}

	return (
		<div className="w-full">

			{/* Admin Add Cinema Form */}
			{auth.role === 'admin' && (
				<div className="mb-12" ref={adminSectionRef}>
					{/* Add Cinema Toggle Button */}
					<div className="flex justify-center mb-6">
						<button
							type="button"
							onClick={handleToggleAddCinema}
							className="flex items-center space-x-3 px-8 py-4 bg-cyan-600 text-white font-semibold rounded-2xl transform hover:bg-cyan-700 hover:shadow-xl transition-all duration-300"
						>
							<PlusIcon className="w-6 h-6" />
							<span>Add New Cinema</span>
							<svg 
								className={`w-5 h-5 transition-transform duration-300 ${showAddCinemaForm ? 'rotate-180' : ''}`} 
								fill="none" 
								stroke="currentColor" 
								viewBox="0 0 24 24"
							>
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
							</svg>
						</button>
					</div>

					{/* Collapsible Add Cinema Form */}
					{showAddCinemaForm && (
						<div className="p-8 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-200 dark:border-gray-700 backdrop-blur-sm animate-fadeIn">
							<form onSubmit={handleSubmit(onCreateCinemaWithScreens)} className="space-y-8">
								<div className="flex items-center gap-4 mb-8">
									<div className="w-12 h-12 rounded-full bg-cyan-600 flex items-center justify-center">
										<HomeModernIcon className="w-6 h-6 text-white" />
									</div>
									<div>
										<h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add New Cinema Complex</h2>
										<p className="text-gray-600 dark:text-gray-300">Create a cinema with multiple screen screens</p>
									</div>
								</div>

								{/* Desktop-Friendly Grid Layout */}
								<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
									{/* Left Column - Cinema Info */}
									<div className="lg:col-span-2 space-y-6">
										{/* Cinema Name and Location - Same row on desktop */}
										<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
											{/* Cinema Name */}
											<div className="space-y-2">
												<label className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Cinema Name</label>
												<input
													placeholder="Enter cinema name..."
													className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
													required
													{...register('name', { required: true })}
												/>
												{errors.name && (
													<p className="text-red-500 dark:text-red-400 text-sm">Cinema name is required</p>
												)}
											</div>

											{/* Location */}
											<div className="space-y-2">
												<label className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Location</label>
												<input
													placeholder="Enter city or area..."
													className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
													required
													{...register('location', { required: true })}
												/>
												{errors.location && (
													<p className="text-red-500 dark:text-red-400 text-sm">Location is required</p>
												)}
											</div>
										</div>

										{/* Address */}
										<div className="space-y-2">
											<label className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Address</label>
											<textarea
												placeholder="Enter full address..."
												className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300 min-h-[60px] resize-vertical"
												required
												{...register('address', { required: true })}
											/>
											{errors.address && (
												<p className="text-red-500 dark:text-red-400 text-sm">Address is required</p>
											)}
										</div>

										{/* Screen Configurations */}
										<div>
											<div className="flex items-center justify-between mb-4">
												<h4 className="text-gray-900 dark:text-white font-semibold text-lg">Cinema Screens ({screenConfigs.length})</h4>
												<button
													type="button"
													onClick={addScreenConfig}
													className="flex items-center space-x-2 px-4 py-2 bg-cyan-600 text-white rounded-lg transition-all duration-300 hover:bg-cyan-700"
												>
													<PlusIcon className="w-4 h-4" />
													<span>Add Screen</span>
												</button>
											</div>

											<div className="space-y-4">
												{screenConfigs.map((config, index) => (
													<div key={config.id} className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
														<div className="flex items-center justify-between mb-4">
															<span className="text-gray-900 dark:text-white font-medium text-lg">Screen {index + 1}</span>
															{screenConfigs.length > 1 && (
																<button
																	type="button"
																	onClick={() => removeScreenConfig(config.id)}
																	className="text-red-400 hover:text-red-300 p-2 hover:bg-red-500/10 rounded-lg transition-all duration-300"
																>
																	<XMarkIcon className="w-5 h-5" />
																</button>
															)}
														</div>
														
														<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
															<div className="space-y-2 relative">
																<label className="block text-gray-700 dark:text-gray-300 text-sm font-medium">Last Row</label>
																<div className="relative">
																	<select
																		value={config.row}
																		onChange={(e) => updateScreenConfig(config.id, 'row', e.target.value)}
																		className="w-full px-3 py-3 pr-10 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300 appearance-none"
																	>
																		{generateRowOptions().map(row => (
																			<option key={row} value={row} className="bg-gray-100 dark:bg-gray-800">{row} ({(row.length === 1 ? row.charCodeAt(0) - 64 : (row.charCodeAt(0) - 64) * 26 + (row.charCodeAt(1) - 64))} rows)</option>
																		))}
																	</select>
																</div>
															</div>
															<div className="space-y-2">
																<label className="block text-gray-700 dark:text-gray-300 text-sm font-medium">Seats per Row</label>
																<input
																	type="number"
																	min="1"
																	max="120"
																	value={config.column}
																	onChange={(e) => updateScreenConfig(config.id, 'column', parseInt(e.target.value))}
																	className="w-full px-3 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
																/>
															</div>
															<div className="space-y-2">
																<label className="block text-gray-700 dark:text-gray-300 text-sm font-medium">Price per Seat (₹)</label>
																<input
																	type="number"
																	min="1"
																	value={config.pricePerSeat}
																	onChange={(e) => updateScreenConfig(config.id, 'pricePerSeat', parseInt(e.target.value))}
																	className="w-full px-3 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
																/>
															</div>
														</div>
														
														{/* Capacity Display */}
														<div className="mt-4 p-4 bg-gray-100 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
															<div className="flex justify-between items-center">
																<span className="text-gray-600 dark:text-gray-300 font-medium">Total Capacity:</span>
																<span className="text-cyan-600 dark:text-cyan-400 font-bold text-lg">
																	{(config.row.length === 1 ? config.row.charCodeAt(0) - 64 : (config.row.charCodeAt(0) - 64) * 26 + (config.row.charCodeAt(1) - 64)) * config.column} seats
																</span>
															</div>
														</div>
													</div>
												))}
											</div>
										</div>
									</div>
									
									{/* Right Column - Summary & Submit */}
									<div className="flex flex-col justify-start space-y-6">
										{/* Summary Card */}
										<div className="p-6 bg-gray-100 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
											<h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Summary</h3>
											<div className="space-y-3">
												<div className="flex justify-between">
													<span className="text-gray-600 dark:text-gray-300">Total Screens:</span>
													<span className="text-cyan-600 dark:text-cyan-400 font-semibold">{screenConfigs.length}</span>
												</div>
												<div className="flex justify-between">
													<span className="text-gray-600 dark:text-gray-300">Total Capacity:</span>
													<span className="text-cyan-600 dark:text-cyan-400 font-semibold">
														{screenConfigs.reduce((total, config) => {
															const rows = config.row.length === 1 ? config.row.charCodeAt(0) - 64 : (config.row.charCodeAt(0) - 64) * 26 + (config.row.charCodeAt(1) - 64)
															return total + (rows * config.column)
														}, 0)} seats
													</span>
												</div>
												<div className="flex justify-between">
													<span className="text-gray-600 dark:text-gray-300">Avg. Price:</span>
													<span className="text-cyan-600 dark:text-cyan-400 font-semibold">
														₹{Math.round(screenConfigs.reduce((sum, config) => sum + config.pricePerSeat, 0) / screenConfigs.length)}
													</span>
												</div>
											</div>
										</div>
										
										{/* Submit Button */}
										<button
											type="submit"
											disabled={isCreatingScreens}
											className="w-full px-8 py-4 bg-cyan-600 text-white font-semibold rounded-2xl transform hover:bg-cyan-700 hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
										>
											{isCreatingScreens ? (
												<div className="flex items-center justify-center space-x-2">
													<div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
													<span>Creating Screens...</span>
												</div>
											) : (
												<div className="flex items-center justify-center space-x-2">
													<PlusIcon className="w-5 h-5" />
													<span>Create Cinema with {screenConfigs.length} Screens</span>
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

			{/* Cinema List Section */}
			<div className="min-h-[400px]">
				{isFetchingCinemas ? (
					<ShimmerLoading variant="cinemas" count={6} />
				) : (
					<CinemaListsInner cinemas={cinemas} />
				)}
			</div>
		</div>
	)
}

export default CinemaLists
