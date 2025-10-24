import { useContext, useEffect, useRef } from 'react'
import { AuthContext } from '../context/AuthContext'

const DateSelector = ({ 
	selectedDate, 
	setSelectedDate
}) => {
	const { auth } = useContext(AuthContext)
	const wrapperRef = useRef(null)
	
	const isAdmin = auth.role === 'admin'

	const formatDate = (date) => {
		const weekday = date.toLocaleString('default', { weekday: 'long' })
		const day = date.getDate()
		const month = date.toLocaleString('default', { month: 'long' })
		const year = date.getFullYear()
		return `${weekday} ${day} ${month} ${year}`
	}

	const DateButton = ({ date, selectedDate }) => {
		const day = date.getDate()
		const weekday = date.toLocaleString('default', { weekday: 'short' })
		const month = date.toLocaleString('default', { month: 'short' })

		const isThisDate =
			selectedDate.getDate() === date.getDate() &&
			selectedDate.getMonth() === date.getMonth() &&
			selectedDate.getFullYear() === date.getFullYear()

		const isToday = new Date(date).setHours(0, 0, 0, 0) === new Date().setHours(0, 0, 0, 0)
		const isPastDate = new Date(date).setHours(0, 0, 0, 0) < new Date().setHours(0, 0, 0, 0)

		return (
			<button
				title={formatDate(date)}
				className={`flex min-w-[60px] flex-col items-center justify-center rounded-xl p-3 font-semibold transition-all duration-200 ${
					isThisDate
						? 'bg-gradient-to-br from-cyan-600 to-blue-600 text-white shadow-lg'
						: isToday
						? 'bg-white dark:bg-gray-800 border-2 border-gray-400 dark:border-gray-500 text-gray-900 dark:text-white'
						: isPastDate && !isAdmin
						? 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 border border-gray-300 dark:border-gray-600 cursor-not-allowed'
						: 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-400 dark:border-gray-500'
				}`}
				onClick={() => {
					setSelectedDate(date)
					// Don't store in sessionStorage to prevent persistence across pages
				}}
				disabled={isPastDate && !isAdmin}
			>
				<p className="text-xs font-medium uppercase tracking-wider">{weekday}</p>
				<p className="text-lg font-bold mt-1">{day}</p>
				<p className="text-xs font-medium mt-1">{month}</p>
			</button>
		)
	}

	const generateDateRange = () => {
		const dates = []
		const today = new Date()
		// Reset time to start of day for consistent comparison
		today.setHours(0, 0, 0, 0)
		
		if (isAdmin) {
			// For admin: show 1 month (30 days) starting from today
			for (let i = 0; i < 30; i++) {
				const date = new Date(today)
				date.setDate(today.getDate() + i)
				dates.push(date)
			}
		} else {
			// For users: show 1 week (7 days) starting from today
			for (let i = 0; i < 7; i++) {
				const date = new Date(today)
				date.setDate(today.getDate() + i)
				dates.push(date)
			}
		}
		
		return dates
	}

	useEffect(() => {
		const handleClickOutside = (event) => {
			if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
				// Handle any cleanup if needed
			}
		}

		document.addEventListener('click', handleClickOutside, false)
		return () => {
			document.removeEventListener('click', handleClickOutside, false)
		}
	}, [])

	return (
		<div ref={wrapperRef} className="w-full">
			<div className="flex gap-2 overflow-x-auto pb-2">
				{generateDateRange().map((date, index) => (
					<DateButton key={index} date={date} selectedDate={selectedDate} />
				))}
			</div>
		</div>
	)
}

export default DateSelector