import { useNavigate } from 'react-router-dom'
import { HomeModernIcon, HeartIcon, TrashIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid'
import { useState, useEffect, useContext } from 'react'
import { toast } from 'react-toastify'
import { AuthContext } from '../context/AuthContext'

const CinemaCard = ({
  cinema,
  showButton = true,
  className = "",
  onCinemaClick,
  isSelected = false,
  isAnimating = false,
  index = 0,
  auth,
  onFavoriteChange,
  disableHover = false,
  noPadding = false,
  mobileNoPadding = false,
  enableDesktopHover = false,
  showShadow = true,
  showBottomLine = false,
  noCardOnMobile = false,
  showDesktopBorder = false,
  noCard = false,
  canManage = false,
  handleDelete
}) => {
  const navigate = useNavigate()
  const [isFavorited, setIsFavorited] = useState(false)
  const { api } = useContext(AuthContext)

  const handleCinemaClick = () => {
    if (onCinemaClick) {
      onCinemaClick(cinema)
    } else {
      navigate(`/cinema/${cinema._id}`)
    }
  }

  // Check favorite status when component mounts or cinema/auth changes
  useEffect(() => {
    const checkFavoriteStatus = async () => {
      if (!auth?.token || !cinema?._id) return

      try {
        const response = await api.get(`/api/favorite/check/cinema/${cinema._id}`)
        setIsFavorited(response.data.data.isFavorited)
      } catch (error) {
        // Silently handle favorite check errors
      }
    }

    checkFavoriteStatus()
  }, [cinema?._id, auth?.token])

  const handleFavoriteClick = async (e) => {
    e.stopPropagation()

    if (!auth?.token) {
      toast.error('Please login to add favorites', {
        position: 'top-center',
        autoClose: 2000
      })
      return
    }

    try {
      if (isFavorited) {
        // Remove from favorites
        await api.delete(`/api/favorite/cinema/${cinema._id}`)
        setIsFavorited(false)
        toast.success('Removed from favorites!', {
          position: 'top-center',
          autoClose: 2000,
          pauseOnHover: false
        })
      } else {
        // Add to favorites
        await api.post('/api/favorite', {
          itemType: 'cinema',
          itemId: cinema._id
        })
        setIsFavorited(true)
        toast.success('Added to favorites!', {
          position: 'top-center',
          autoClose: 2000,
          pauseOnHover: false
        })
      }

      // Call optional callback for parent components
      if (onFavoriteChange) {
        onFavoriteChange(cinema, !isFavorited)
      }
    } catch (error) {
      console.error('Error toggling favorite:', error)
      toast.error('Failed to update favorites', {
        position: 'top-center',
        autoClose: 3000
      })
    }
  }

  return (
    <div
      className={`cinema-card group relative ${noCard ? '' : noCardOnMobile ? 'md:overflow-hidden md:rounded-2xl' : 'overflow-hidden rounded-2xl'} ${!noCard && showShadow ? (noCardOnMobile ? 'md:shadow-xl' : 'shadow-xl') : ''} ${!noCard && !disableHover ? 'md:hover:shadow-2xl' : ''} transition-all duration-500 cursor-pointer ${!noCard && !disableHover ? 'md:transform md:hover:scale-[1.02] md:hover:-translate-y-1' : ''} ${
        isSelected
          ? 'border-cyan-400 ring-2 ring-cyan-400/30 shadow-cyan-500/20'
          : disableHover ? '' : 'md:hover:border-cyan-400/50'
      } ${showDesktopBorder ? 'md:border-2 md:border-gray-300 md:dark:border-gray-600' : ''} ${className}`}
      style={{
        animationDelay: `${index * 100}ms`,
        animation: isAnimating ? 'fadeInUp 0.6s ease-out forwards' : 'none',
        opacity: isAnimating ? 0 : 1
      }}
      onClick={handleCinemaClick}
    >
      {/* Background gradient overlay */}
      {!noCard && <div className={`${noCardOnMobile ? 'md:absolute md:inset-0' : 'absolute inset-0'} bg-cyan-50 dark:bg-cyan-900/20 opacity-0 ${disableHover ? '' : 'md:group-hover:opacity-100'} transition-opacity duration-500`} />}

      {/* Background pattern */}
      {!noCard && <div className={`${noCardOnMobile ? 'md:absolute md:inset-0' : 'absolute inset-0'} opacity-5`}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.15)_1px,transparent_0)] bg-[length:20px_20px]"></div>
      </div>}

      {/* Responsive card content */}
      <div className={`relative ${noPadding ? '' : mobileNoPadding ? 'md:p-6' : 'p-4 md:p-6'}`}>
        {/* Desktop: Horizontal layout, Mobile: Horizontal layout */}
        <div className="flex flex-row items-center">
          {/* Top section: Icon and Cinema info */}
          <div className="flex items-center flex-grow">
            {/* Cinema icon */}
            <div className={`flex items-center justify-center w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-cyan-600 ${showShadow ? 'shadow-lg' : ''} ${disableHover ? '' : 'md:group-hover:scale-110 md:group-hover:shadow-cyan-500/25'} transition-all duration-300 flex-shrink-0`}>
              <HomeModernIcon className="w-7 h-7 md:w-8 md:h-8 text-white" />
            </div>

            {/* Cinema info */}
            <div className="ml-2 md:ml-3 flex-grow">
              {cinema.location ? (
                <h3 className={`text-lg md:text-xl font-bold text-gray-900 dark:text-white mb-0.5 md:mb-1 ${disableHover ? '' : 'md:group-hover:text-cyan-600 md:dark:group-hover:text-cyan-300'} transition-colors duration-300`}>
                  {cinema.name}: <span className="text-lg md:text-xl text-gray-600 dark:text-gray-300 font-medium">{cinema.location}</span>
                </h3>
              ) : (
                <h3 className={`text-lg md:text-xl font-bold text-gray-900 dark:text-white mb-0.5 md:mb-1 ${disableHover ? '' : 'md:group-hover:text-cyan-600 md:dark:group-hover:text-cyan-300'} transition-colors duration-300`}>
                  {cinema.name}
                </h3>
              )}
              {cinema.pricePerSeat && (
                <div className="flex items-center gap-1 text-sm md:text-base text-gray-600 dark:text-gray-300 font-medium">
                  <svg className="w-4 h-4 text-gray-600 dark:text-cyan-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                  <span>${cinema.pricePerSeat} per seat</span>
                </div>
              )}
            </div>
          </div>

          {/* Action section - Always on the side */}
          {showButton && (
            <div className="flex items-center justify-end space-x-2 md:space-x-3 flex-shrink-0 ml-3 md:ml-4">
              {/* Like button */}
              <button
                onClick={handleFavoriteClick}
                className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg transition-colors"
              >
                {isFavorited ? (
                  <HeartIconSolid className="w-4 h-4 md:w-5 md:h-5 text-red-500" />
                ) : (
                  <HeartIcon className="w-4 h-4 md:w-5 md:h-5 text-gray-600 dark:text-gray-400" />
                )}
              </button>

              {/* Delete button for admins */}
              {canManage && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete(cinema)
                  }}
                  className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 bg-red-100 hover:bg-red-200 dark:bg-red-900 dark:hover:bg-red-800 border border-red-300 dark:border-red-600 rounded-lg transition-colors"
                >
                  <TrashIcon className="w-4 h-4 md:w-5 md:h-5 text-red-600 dark:text-red-400" />
                </button>
              )}

              {/* Arrow button */}
              {isSelected ? (
                <div className="w-6 h-6 flex items-center justify-center">
                  <div className="w-4 h-4 bg-cyan-400 rounded-full animate-pulse"></div>
                </div>
              ) : !disableHover && !enableDesktopHover && (
                <svg
                  className="w-5 h-5 md:w-6 md:h-6 text-gray-400 dark:text-gray-500 md:group-hover:text-cyan-400 md:group-hover:translate-x-1 transition-all duration-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              )}
            </div>
          )}
        </div>

        {/* Hover effect indicator */}
        {!disableHover && enableDesktopHover && (
          <div className="hidden md:block absolute bottom-0 left-0 w-full h-1 bg-cyan-600 transform scale-x-0 md:group-hover:scale-x-100 transition-transform duration-500 origin-left" />
        )}
      </div>

      {showBottomLine && !noCardOnMobile && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-200 dark:bg-gray-700"></div>
      )}
    </div>
  )
}

export default CinemaCard

// Add custom CSS for animations
const style = document.createElement('style')
style.textContent = `
  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(30px) scale(0.95);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
`
if (!document.querySelector('style[data-cinema-card]')) {
  style.setAttribute('data-cinema-card', 'true')
  document.head.appendChild(style)
}