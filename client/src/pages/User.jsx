import {
	ChevronDoubleDownIcon,
	ChevronDoubleUpIcon,
	MagnifyingGlassIcon,
	TicketIcon,
	TrashIcon,
	UserIcon,
	EnvelopeIcon,
	ShieldCheckIcon
} from '@heroicons/react/24/outline'
import { useContext, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import Navbar from '../components/Navbar'
import ShowtimeDetails from '../components/ShowtimeDetails'
import ShimmerLoading from '../components/ShimmerLoading'
import { AuthContext } from '../context/AuthContext'

const User = () => {
	const { auth, api } = useContext(AuthContext)
	const [users, setUsers] = useState(null)
	const [ticketsUser, setTicketsUser] = useState(null)
	const [tickets, setTickets] = useState([])
	const [isUpdating, SetIsUpdating] = useState(false)
	const [isDeleting, SetIsDeleting] = useState(false)
	const [isLoading, setIsLoading] = useState(true)
	const [searchTerm, setSearchTerm] = useState('')

	const {
		register,
		handleSubmit,
		reset,
		watch,
		formState: { errors }
	} = useForm({
		defaultValues: {
			id: '',
			role: ''
		}
	})

	const fetchUsers = async () => {
		try {
			setIsLoading(true)
			const response = await api.get('/auth/user')
			setUsers(response.data.data)
		} catch (error) {
			console.error(error)
			toast.error('Failed to load users', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} finally {
			// Add delay to experience shimmer effect
			setTimeout(() => {
				setIsLoading(false)
			}, 750)
		}
	}

	useEffect(() => {
		window.scrollTo(0, 0)
		fetchUsers()
	}, [])

	const onUpdateUser = async (data) => {
		try {
			SetIsUpdating(true)
			const response = await api.put(`/auth/user/${data.id}`, data)
			fetchUsers()
			toast.success(`Updated ${response.data.data.name} to ${response.data.data.role} successfully!`, {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error(error)
			toast.error('Failed to update user role', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} finally {
			SetIsUpdating(false)
		}
	}

	const handleDelete = (data) => {
		const confirmed = window.confirm(`Are you sure you want to delete user "${data.name}"? This action cannot be undone.`)
		if (confirmed) {
			onDeleteUser(data)
		}
	}

	const onDeleteUser = async (data) => {
		try {
			SetIsDeleting(true)
			const response = await api.delete(`/auth/user/${data.id}`)
			fetchUsers()
			toast.success(`User "${data.name}" deleted successfully!`, {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error(error)
			toast.error('Failed to delete user', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		} finally {
			SetIsDeleting(false)
		}
	}

	const filteredUsers = users?.filter((user) =>
		user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
		user.email.toLowerCase().includes(searchTerm.toLowerCase())
	) || []

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900">
			<Navbar />

			{/* Main Content */}
			<div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20">

				{/* Page Title */}
				<div className="text-center mb-8">
					<h1 className="text-5xl md:text-6xl font-bold text-gray-900 dark:text-white mb-4">
						User Management
					</h1>
					<p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
						Manage user accounts and permissions with powerful admin tools
					</p>
					<div className="mt-6 w-24 h-1 bg-cyan-600 mx-auto rounded-full"></div>
				</div>
				{/* Search Section */}
				<div className="mb-8 -mx-4 sm:-mx-8">
					<div className="relative px-4 sm:px-8">
						<div className="absolute inset-y-0 left-8 sm:left-12 flex items-center z-10">
							<MagnifyingGlassIcon className="h-6 w-6 text-slate-400" />
						</div>
						<input
							type="text"
							placeholder="Search users by name or email..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className="w-full pl-16 sm:pl-20 pr-4 py-4 bg-white dark:bg-white/10 border border-gray-300 dark:border-white/20 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300 text-lg"
						/>
					</div>
				</div>

				{/* Users Grid */}
				{isLoading ? (
					<ShimmerLoading variant="users" count={8} />
				) : (
					<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
						{filteredUsers.map((user, index) => (
							<div
								key={user._id}
								className="group relative overflow-hidden rounded-2xl bg-white dark:bg-white/10 backdrop-blur-md shadow-2xl transition-all duration-500 hover:bg-gray-50 dark:hover:bg-white/15 hover:shadow-cyan-500/25 hover:scale-105 hover:-translate-y-1"
							>
								{/* User Header */}
								<div className="relative p-6 pb-4">
									<div className="flex items-start justify-between">
										<div className="flex items-center space-x-3">
											<div className="relative">
												<div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-blue-500 shadow-lg">
													<UserIcon className="h-6 w-6 text-white" />
												</div>
												<div className={`absolute -bottom-1 -right-1 rounded-full p-1 ${
													user.role === 'admin'
														? 'bg-gradient-to-r from-yellow-400 to-orange-500'
														: 'bg-gradient-to-r from-cyan-400 to-cyan-500'
												}`}>
													<ShieldCheckIcon className="h-3 w-3 text-white" />
												</div>
											</div>
											<div className="min-w-0 flex-1">
												<h3 className="truncate text-lg font-semibold text-gray-900 dark:text-white">
													{user.name}
												</h3>
												<div className="flex items-center space-x-1 text-sm text-gray-600 dark:text-cyan-200">
													<EnvelopeIcon className="h-4 w-4 flex-shrink-0" />
													<span className="truncate">{user.email}</span>
												</div>
											</div>
										</div>
									</div>

									{/* Role Badge */}
									<div className="mt-4">
										<span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
											user.role === 'admin'
												? 'bg-gradient-to-r from-yellow-500/20 to-orange-500/20 text-yellow-800 dark:text-yellow-200 border border-yellow-500/30'
												: 'bg-gradient-to-r from-cyan-500/20 to-cyan-500/20 text-cyan-800 dark:text-cyan-200 border border-cyan-500/30'
										}`}>
											<ShieldCheckIcon className="h-3 w-3" />
											{user.role.charAt(0).toUpperCase() + user.role.slice(1)}
										</span>
									</div>
								</div>

								{/* Tickets Info */}
								<div className="px-6 pb-4">
									<button
										className={`w-full flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-300 ${
											ticketsUser === user.name
												? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg'
												: 'bg-white dark:bg-white/10 text-gray-700 dark:text-cyan-200 hover:bg-gray-50 dark:hover:bg-white/20 hover:text-gray-900 dark:hover:text-white'
										}`}
										onClick={() => {
											fetchUserTickets(user._id, user.name)
										}}
									>
										<TicketIcon className="h-4 w-4" />
										{user.bookingCount || 0} Ticket{(user.bookingCount || 0) !== 1 ? 's' : ''}
									</button>
								</div>

								{/* Action Buttons */}
								<div className="border-t border-white/10 px-6 py-4">
									<div className="flex gap-2">
										{user.role === 'user' && (
											<button
												className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 px-3 py-2 text-sm font-medium text-white shadow-lg transition-all duration-300 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
												onClick={() => onUpdateUser({ id: user._id, role: 'admin' })}
												disabled={isUpdating}
											>
												<ChevronDoubleUpIcon className="h-4 w-4" />
												Promote
											</button>
										)}
										{user.role === 'admin' && (
											<button
												className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-orange-600 to-red-600 px-3 py-2 text-sm font-medium text-white shadow-lg transition-all duration-300 hover:from-orange-500 hover:to-red-500 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
												disabled={true}
											>
												<ChevronDoubleDownIcon className="h-4 w-4" />
												Demote
											</button>
										)}
										<button
											className="flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 px-3 py-2 text-sm font-medium text-white shadow-lg transition-all duration-300 hover:from-red-500 hover:to-rose-500 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
											onClick={() => handleDelete({ id: user._id, name: user.name })}
											disabled={isDeleting || user.role === 'admin'}
										>
											<TrashIcon className="h-4 w-4" />
										</button>
									</div>
								</div>

								{/* Hover Effect Overlay */}
								<div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-cyan-500/0 to-blue-500/0 transition-all duration-500 group-hover:from-cyan-500/5 group-hover:to-blue-500/5 pointer-events-none"></div>
							</div>
						))}
					</div>
				)}

				{/* No Users Found */}
				{!isLoading && filteredUsers.length === 0 && (
					<div className="text-center py-16">
						<UserIcon className="mx-auto h-16 w-16 text-gray-400 dark:text-cyan-400/50" />
						<h3 className="mt-4 text-xl font-medium text-gray-900 dark:text-white">No users found</h3>
						<p className="mt-2 text-gray-600 dark:text-cyan-200">
							{searchTerm ? 'Try adjusting your search terms.' : 'No users are available.'}
						</p>
					</div>
				)}

				{/* Tickets Section */}
				{ticketsUser && (
					<div className="mt-12">
						<div className="mb-8 text-center">
							<h2 className="text-3xl font-bold text-gray-900 dark:text-white">
								{ticketsUser}'s Tickets
							</h2>
							<p className="mt-2 text-gray-600 dark:text-cyan-200">
								Viewing {tickets.length} ticket{tickets.length !== 1 ? 's' : ''}
							</p>
						</div>

						{tickets.length === 0 ? (
							<div className="text-center py-16">
								<TicketIcon className="mx-auto h-16 w-16 text-gray-400 dark:text-cyan-400/50" />
								<h3 className="mt-4 text-xl font-medium text-gray-900 dark:text-white">No tickets found</h3>
								<p className="mt-2 text-gray-600 dark:text-cyan-200">
									This user hasn't purchased any tickets yet.
								</p>
							</div>
						) : (
							<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
								{tickets.map((ticket, index) => (
									<div
										key={index}
										className="group overflow-hidden rounded-2xl bg-white dark:bg-white/10 backdrop-blur-md shadow-2xl transition-all duration-500 hover:bg-gray-50 dark:hover:bg-white/15 hover:shadow-cyan-500/25 hover:scale-105"
									>
										<ShowtimeDetails showtime={ticket.showtime} />
										<div className="p-6">
											<div className="flex items-center justify-between">
												<div className="flex items-center space-x-2">
													<TicketIcon className="h-5 w-5 text-cyan-500 dark:text-cyan-400" />
													<span className="text-sm font-medium text-gray-900 dark:text-white">
														{ticket.seats.length} seat{ticket.seats.length !== 1 ? 's' : ''}
													</span>
												</div>
												<div className="rounded-lg bg-cyan-100 dark:bg-cyan-500/20 px-3 py-1">
													<span className="text-sm font-medium text-cyan-800 dark:text-cyan-200">
														{ticket.seats.map((seat) => seat.row + seat.number).join(', ')}
													</span>
												</div>
											</div>
										</div>
									</div>
								))}
							</div>
						)}
					</div>
				)}
			</div>

		</div>
	)
}

export default User
