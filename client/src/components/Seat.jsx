import { memo, useState } from 'react'

const Seat = ({ seat, setSelectedSeats, selectable, isAvailable, isReserved }) => {
	const [isSelected, setIsSelected] = useState(false)

	return !isAvailable ? (
		<button
			title={`${seat.row}${seat.number} - Booked`}
			className="flex h-10 w-10 items-center justify-center transition-all duration-200"
			disabled
		>
			<div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-transparent ring-1 ring-gray-900/50 dark:ring-gray-200/30">
				<span className="text-3xl text-gray-400 dark:text-gray-300 font-light dark:font-thin">×</span>
			</div>
		</button>
	) : isReserved ? (
		<button
			title={`${seat.row}${seat.number} - Reserved (Temporary)`}
			className="flex h-10 w-10 items-center justify-center transition-all duration-200"
			disabled
		>
			<div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-900/30 ring-1 ring-orange-400/50">
				<span className="text-lg text-orange-600 dark:text-orange-400 font-medium">R</span>
			</div>
		</button>
	) : isSelected ? (
		<button
			title={`${seat.row}${seat.number} - Selected`}
			className="flex h-10 w-10 items-center justify-center transition-all duration-200"
			onClick={() => {
				setIsSelected(false)
				setSelectedSeats((prev) => prev.filter((e) => e !== `${seat.row}${seat.number}`))
			}}
		>
			<div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-cyan-600 ring-2 ring-cyan-400/50">
				<span className="text-xs text-white drop-shadow-sm">{seat.number}</span>
			</div>
		</button>
	) : (
		<button
			title={`${seat.row}${seat.number} - Available`}
			className={`flex h-10 w-10 items-center justify-center transition-all duration-200 ${selectable ? '' : 'cursor-not-allowed opacity-60'}`}
			onClick={() => {
				if (selectable) {
					setSelectedSeats((prev) => {
						if (prev.length >= 10) {
							alert('You can only select a maximum of 10 seats per booking.');
							return prev;
						}
						setIsSelected(true);
						return [...prev, `${seat.row}${seat.number}`];
					});
				}
			}}
		>
			<div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-transparent ring-1 ring-gray-900 dark:ring-gray-200/50">
				<span className="text-xs text-gray-700 dark:text-gray-300">{seat.number}</span>
			</div>
		</button>
	)
}

export default memo(Seat)
