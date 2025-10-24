import { TicketIcon } from '@heroicons/react/24/solid';
import { useContext, useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import ShowtimeDetails from '../components/ShowtimeDetails';
import { AuthContext } from '../context/AuthContext';

const Purchase = () => {
  const navigate = useNavigate();
  const { auth, api } = useContext(AuthContext);
  const location = useLocation();
  const { id } = useParams();
  
  // Handle both cases: direct navigation with state and reload with sessionStorage
  const [showtime, setShowtime] = useState(location.state?.showtime || null);
  const [selectedSeats, setSelectedSeats] = useState(location.state?.selectedSeats || []);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [totalPrice, setTotalPrice] = useState(0);
  const [loading, setLoading] = useState(true); // Start with loading true, set to false after restore attempt
  const [bookingConfirmed, setBookingConfirmed] = useState(false); // Prevent multiple confirmations
  const [lockExpiryTime, setLockExpiryTime] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(300); // 5 minutes in seconds
  const [lockId, setLockId] = useState(null);
  const [copiedField, setCopiedField] = useState(null); // Track which field was copied
  const hasMounted = useRef(false);
  const locksFetched = useRef(false);

  // Function to handle copying test card details
  const handleCopy = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000); // Reset after 2 seconds
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  // Restore data from sessionStorage if not available (for reload case)
  useEffect(() => {
    const restoreData = () => {
      // Check if we already have data from navigation state
      if (selectedSeats.length > 0 && showtime) {
        setLoading(false);
        return;
      }

      // Try to restore from sessionStorage
      const savedSeats = sessionStorage.getItem('selectedSeats');
      const savedShowtime = sessionStorage.getItem('showtimeData');
      const savedTotalPrice = sessionStorage.getItem('totalPrice');
      
      if (savedSeats) {
        try {
          const parsedSeats = JSON.parse(savedSeats);
          setSelectedSeats(parsedSeats);
          
          if (savedShowtime) {
            setShowtime(JSON.parse(savedShowtime));
          }
          
          if (savedTotalPrice) {
            setTotalPrice(parseFloat(savedTotalPrice));
          }
        } catch (error) {
          console.error('Error restoring from sessionStorage:', error);
          // Clear corrupted data
          sessionStorage.removeItem('selectedSeats');
          sessionStorage.removeItem('showtimeData');
          sessionStorage.removeItem('totalPrice');
        }
      }
      
      // Always set loading to false after restore attempt
      setLoading(false);
    };

    restoreData();
  }, []); // Run once on mount

  // Fetch cinema data to get pricePerSeat
  useEffect(() => {
    // Scroll to top when component mounts
		window.scrollTo(0, 0)
    
    const fetchCinema = async () => {
      try {
        const response = await api.get(`/api/screen/${showtime.screen._id}`);
        const pricePerSeat = response.data.data.pricePerSeat;
        const calculatedTotal = pricePerSeat * selectedSeats.length;
        setTotalPrice(calculatedTotal);
      } catch (error) {
        console.error('Error fetching screen:', error);
      }
    };

    if (selectedSeats.length > 0) {
      fetchCinema();
    }
  }, [showtime, selectedSeats]);

  // Function to handle Stripe checkout
  const handleStripeCheckout = async () => {
    setIsPurchasing(true);
    try {
      // Save all necessary data to sessionStorage for retrieval after Stripe redirect
      sessionStorage.setItem('selectedSeats', JSON.stringify(selectedSeats));
      sessionStorage.setItem('showtimeData', JSON.stringify(showtime));
      sessionStorage.setItem('totalPrice', totalPrice.toString());

      const response = await api.post(`/create-checkout-session`, {
        products: selectedSeats.map(seat => ({
          name: `Seat ${seat}`,
          price: totalPrice / selectedSeats.length,
          quantity: 1
        })),
        showtimeId: id,
        seats: selectedSeats
      });

      const session = await response.data;
      
      // For hosted checkout, simply redirect to the Stripe URL
      // This is the modern approach that replaces redirectToCheckout
      if (session.url) {
        window.location.href = session.url;
      } else {
        throw new Error('No checkout URL returned from server');
      }
    } catch (error) {
      console.error('Error making payment:', error);
      toast.error('Failed to make payment');
      setIsPurchasing(false);
    }
  };

  // Function to handle initial purchase button click
  const onPurchase = async () => {
    setIsPurchasing(true);
    try {
      // First verify that seats are still locked before proceeding to payment
      const verifyResponse = await api.post('/api/booking/verify-locks', {
        showtimeId: id,
        seats: selectedSeats
      });

      if (!verifyResponse.data.success) {
        console.error('Lock verification failed:', verifyResponse.data.message);
        toast.error(verifyResponse.data.message || 'Seats are no longer available', {
          position: 'top-center',
          autoClose: 5000,
          pauseOnHover: false
        });
        // Redirect back to showtime page
        setTimeout(() => {
          navigate(`/showtime/${id}?from=purchase`);
        }, 3000);
        return;
      }

      // Now proceed with Stripe checkout
      await handleStripeCheckout();
    } catch (error) {
      console.error('Error verifying locks or initiating payment:', error);
      toast.error(error.response?.data?.message || 'Failed to verify seats or initiate payment', {
        position: 'top-center',
        autoClose: 5000,
        pauseOnHover: false
      });
      setIsPurchasing(false);
    }
  };

  // Function to poll booking status after Stripe redirect
  const pollBookingStatus = async (sessionId) => {
    const maxAttempts = 30; // 30 attempts = 30 seconds max
    const pollInterval = 1000; // 1 second
    let attempts = 0;

    const poll = async () => {
      try {
        attempts++;

        const response = await api.get(`/api/booking/status/${sessionId}`);

        if (response.data.success) {
          const { status, bookingId, data, message } = response.data;

          if (status === 'confirmed') {

            toast.success('Booking confirmed successfully!', {
              position: 'top-center',
              autoClose: 2000,
              pauseOnHover: false
            });

            // Clean up sessionStorage
            sessionStorage.removeItem('selectedSeats');
            sessionStorage.removeItem('showtimeData');
            sessionStorage.removeItem('totalPrice');

            // Navigate to specific ticket details page
            if (bookingId) {
              navigate(`/ticket/${bookingId}`);
            } else {
              navigate('/ticket');
            }
            return;
          } else if (status === 'processing') {

            if (attempts < maxAttempts) {
              setTimeout(poll, pollInterval);
            } else {
              toast.error('Booking is taking longer than expected. Please check your tickets page.', {
                position: 'top-center',
                autoClose: 5000,
                pauseOnHover: false
              });
              setIsPurchasing(false);
            }
          } else if (status === 'not_found') {

            if (attempts < maxAttempts) {
              setTimeout(poll, pollInterval);
            } else {
              toast.error('Unable to confirm booking. Please contact support if payment was processed.', {
                position: 'top-center',
                autoClose: 5000,
                pauseOnHover: false
              });
              setIsPurchasing(false);
            }
          }
        } else {
          console.error('❌ Error polling booking status:', response.data.message);

          if (attempts < maxAttempts) {
            setTimeout(poll, pollInterval);
          } else {
            toast.error('Error checking booking status. Please check your tickets page.', {
              position: 'top-center',
              autoClose: 5000,
              pauseOnHover: false
            });
            setIsPurchasing(false);
          }
        }
      } catch (error) {
        console.error('❌ Error during polling:', error);

        if (attempts < maxAttempts) {
          setTimeout(poll, pollInterval);
        } else {
          toast.error('Network error while checking booking. Please check your tickets page.', {
            position: 'top-center',
            autoClose: 5000,
            pauseOnHover: false
          });
          setIsPurchasing(false);
        }
      }
    };

    // Start polling
    poll();
  };

  // Check if redirected from Stripe with session_id
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const sessionId = query.get('session_id');

    // Wait for auth to be loaded before starting polling
    if (sessionId && selectedSeats.length > 0 && showtime && !loading && !bookingConfirmed && auth && auth.token) {
      setBookingConfirmed(true);
      setIsPurchasing(true); // Show processing state
      pollBookingStatus(sessionId);
    }
  }, [location.search, selectedSeats, showtime, loading, bookingConfirmed, auth]);

  // Check if this is a Stripe success redirect
  const isStripeSuccess = new URLSearchParams(location.search).get('session_id') !== null;

  // Initialize lock timer when component mounts
  useEffect(() => {
    if (selectedSeats.length > 0 && showtime) {
      // Small delay to ensure locks are created before fetching status
      const timer = setTimeout(() => {
        fetchLockStatus();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [selectedSeats, showtime]);

  // Function to fetch current lock status from backend
  const fetchLockStatus = async () => {
    // Don't fetch if user is not authenticated
    if (!auth.id) {
      locksFetched.current = true;
      return;
    }

    try {
      const response = await api.get(`/api/booking/showtime/${id}/seats`);

      if (response.data.success) {
        const lockedSeatsData = response.data.data.lockedSeats;
        
        // Find locks for the selected seats that belong to the current user
        const relevantLocks = lockedSeatsData.filter(lock => {
          const matches = selectedSeats.includes(lock.seat) && auth.id && lock.userId === auth.id;
          return matches;
        });

        if (relevantLocks.length > 0) {
          // Use the earliest expiry time among selected seats
          const earliestExpiry = Math.min(...relevantLocks.map(lock => lock.expiresAt));
          const now = Date.now();
          const remainingMs = Math.max(0, earliestExpiry - now);
          const remainingSeconds = Math.floor(remainingMs / 1000);
          
          setLockExpiryTime(new Date(earliestExpiry));
          setTimeRemaining(remainingSeconds);
          locksFetched.current = true;
        } else {
          // No locks found - seats may have expired or been released
          setTimeRemaining(0);
          locksFetched.current = true;
          // Only show expired notification if booking hasn't been confirmed yet
          if (!bookingConfirmed) {
            toast.warning('Your seat reservation has expired', {
              position: 'top-center',
              autoClose: 3000,
              pauseOnHover: false
            });
          }
        }
      }
    } catch (error) {
      console.error('Error fetching lock status:', error);
      // Fallback to default 5-minute timer
      setLockExpiryTime(new Date(Date.now() + 5 * 60 * 1000));
      setTimeRemaining(300);
      locksFetched.current = true;
    }
  };

  // Timer countdown effect
  useEffect(() => {
    if (timeRemaining > 0 && lockExpiryTime && !bookingConfirmed) {
      const timer = setInterval(() => {
        const now = new Date();
        const remaining = Math.max(0, Math.floor((lockExpiryTime - now) / 1000));
        setTimeRemaining(remaining);

        // Extend lock every 2 minutes (when 3 minutes remaining)
        if (remaining === 180 && selectedSeats.length > 0) {
          extendLock();
        }

        // Refresh lock status every minute to ensure accuracy
        if (remaining > 0 && remaining % 60 === 0) {
          fetchLockStatus();
        }

        // Warn user when 1 minute remaining (only if booking not confirmed)
        if (remaining === 60 && !bookingConfirmed) {
          toast.warning('Your seat reservation expires in 1 minute. Please complete your purchase!', {
            position: 'top-center',
            autoClose: 5000,
            pauseOnHover: false
          });
        }

        // Auto redirect when time expires (only if booking not confirmed)
        if (remaining === 0 && !bookingConfirmed) {
          toast.error('Your seat reservation has expired. Redirecting back to showtime...', {
            position: 'top-center',
            autoClose: 3000,
            pauseOnHover: false
          });
          setTimeout(() => {
            navigate(`/showtime/${showtime._id}?from=purchase`);
          }, 3000);
        }
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [timeRemaining, lockExpiryTime, selectedSeats, showtime, navigate]);

  // Function to extend seat lock
  const extendLock = async () => {
    if (!selectedSeats.length) return;

    try {
      const response = await api.post('/api/booking/extend-lock', {
        showtimeId: id,
        seats: selectedSeats
      });

      if (response.data.success) {
        // Update expiry time based on the response or calculate new time
        const newExpiryTime = new Date(Date.now() + 5 * 60 * 1000);
        setLockExpiryTime(newExpiryTime);
        setTimeRemaining(300);
      }
    } catch (error) {
      console.error('Error extending lock:', error);
    }
  };

    // Function to handle going back and releasing locks
  const handleGoBack = async () => {

    if (selectedSeats.length > 0 && !bookingConfirmed) {
      try {
        const response = await api.post('/api/booking/release', {
          showtimeId: id,
          seats: selectedSeats
        });

        if (response.data.success) {
          toast.success('Seat reservation cancelled', {
            position: 'top-center',
            autoClose: 2000,
            pauseOnHover: false
          });
        } else {
          toast.warning('Seat reservation may not have been cancelled properly', {
            position: 'top-center',
            autoClose: 3000,
            pauseOnHover: false
          });
        }
      } catch (error) {
        console.error('Error releasing locks:', error);
        console.error('Error details:', error.response?.data || error.message);
        toast.error('Failed to release seat reservation, but returning to seat selection', {
          position: 'top-center',
          autoClose: 3000,
          pauseOnHover: false
        });
      }
    } else {
    }

    // Clear sessionStorage since user is going back
    sessionStorage.removeItem('selectedSeats');
    sessionStorage.removeItem('showtimeData');
    sessionStorage.removeItem('totalPrice');

    // Navigate back to showtime page with indicator
    navigate(`/showtime/${id}?from=purchase`);
  };  // Cleanup lock when component unmounts or user navigates away
  // Cleanup locks when navigating away from purchase page
  useEffect(() => {
    const cleanupLock = async () => {
      
      if (locksFetched.current && selectedSeats.length > 0 && !bookingConfirmed) {
        try {
          await api.post('/api/booking/release', {
            showtimeId: id,
            seats: selectedSeats
          });
        } catch (error) {
          console.error('❌ Error releasing lock on navigation away:', error);
        }
      }
    };

    // Listen for navigation away from purchase page
    const handleNavigation = () => {
      // Check if we're leaving the purchase page
      if (!window.location.pathname.includes('/purchase/')) {
        cleanupLock();
      }
    };

    // Use pagehide instead of beforeunload for better cross-browser support
    window.addEventListener('pagehide', handleNavigation);

    return () => {
      window.removeEventListener('pagehide', handleNavigation);
      // Only cleanup if we're actually navigating away (not reloading)
      if (!window.location.pathname.includes('/purchase/')) {
        cleanupLock();
      }
    };
  }, [selectedSeats, id, bookingConfirmed]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900">
        <Navbar />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-300 dark:border-white/20 border-t-gray-900 dark:border-t-white mb-4"></div>
            <p className="text-gray-900 dark:text-white text-lg font-medium animate-pulse">Loading your booking details...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      <Navbar />

      {/* Show processing screen for Stripe success redirects */}
      {isStripeSuccess ? (
        <div className="flex items-center justify-center min-h-[80vh]">
          <div className="text-center max-w-md mx-auto px-6">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-cyan-200 dark:border-cyan-800 border-t-cyan-600 dark:border-t-cyan-400 mb-6"></div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Processing Your Payment
            </h2>
            <p className="text-gray-600 dark:text-gray-300 text-lg mb-6">
              Please wait while we confirm your booking...
            </p>
            <div className="flex items-center justify-center gap-2 text-cyan-600 dark:text-cyan-400">
              <svg className="animate-pulse h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="font-medium">Verifying payment details</span>
            </div>
          </div>
        </div>
      ) : showtime && (
        <div className="mx-auto max-w-7xl px-6 py-4 pb-20">
          {/* Back Button */}
          <div className="mb-4">
            <button
              onClick={handleGoBack}
              className="group flex items-center gap-2 text-cyan-600 dark:text-cyan-200 transition-all duration-300 hover:text-cyan-700 dark:hover:text-white hover:translate-x-1"
            >
              <svg className="h-5 w-5 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span className="text-sm font-medium">Back to Seat Selection</span>
            </button>
          </div>

          {/* Header */}
          <div className="text-center mb-8 animate-in fade-in-0 slide-in-from-top-4 duration-700">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Complete Your Booking</h1>
            <p className="text-gray-600 dark:text-cyan-200">Review your selection and confirm your purchase</p>
          </div>

          {/* Seat Lock Timer */}
          {timeRemaining > 0 && (
            <div className="max-w-4xl mx-auto mb-8 animate-in fade-in-0 slide-in-from-top-4 duration-700 delay-100">
              <div className={`rounded-3xl p-8 border ${
                timeRemaining <= 60
                  ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-400/30'
                  : 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-400/30'
              }`}>
                {/* Mobile Layout: Title at top, Timer in middle */}
                <div className="md:hidden flex flex-col items-center text-center space-y-4">
                  {/* Title at Top */}
                  <div>
                    <h3 className={`text-xl font-semibold ${
                      timeRemaining <= 60
                        ? 'text-red-800 dark:text-red-200'
                        : 'text-orange-800 dark:text-orange-200'
                    }`}>
                      Seat Reservation Timer
                    </h3>
                  </div>

                  {/* Timer in Middle */}
                  <div className="text-center">
                    <div className={`text-4xl font-bold ${
                      timeRemaining <= 60
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-orange-600 dark:text-orange-400'
                    }`}>
                      {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
                    </div>
                    <div className={`text-sm font-medium ${
                      timeRemaining <= 60
                        ? 'text-red-500 dark:text-red-400'
                        : 'text-orange-500 dark:text-orange-400'
                    }`}>
                      minutes remaining
                    </div>
                    <p className={`text-base mt-2 ${
                      timeRemaining <= 60
                        ? 'text-red-600 dark:text-red-300'
                        : 'text-orange-600 dark:text-orange-300'
                    }`}>
                      Complete your purchase before the timer expires
                    </p>
                  </div>
                </div>

                {/* Desktop Layout: Original horizontal layout */}
                <div className="hidden md:flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      timeRemaining <= 60
                        ? 'bg-red-500'
                        : 'bg-orange-500'
                    }`}>
                      <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className={`text-xl font-semibold ${
                        timeRemaining <= 60
                          ? 'text-red-800 dark:text-red-200'
                          : 'text-orange-800 dark:text-orange-200'
                      }`}>
                        Seat Reservation Timer
                      </h3>
                      <p className={`text-base ${
                        timeRemaining <= 60
                          ? 'text-red-600 dark:text-red-300'
                          : 'text-orange-600 dark:text-orange-300'
                      }`}>
                        Complete your purchase before the timer expires
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`text-4xl font-bold ${
                      timeRemaining <= 60
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-orange-600 dark:text-orange-400'
                    }`}>
                      {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
                    </div>
                    <div className={`text-sm font-medium ${
                      timeRemaining <= 60
                        ? 'text-red-500 dark:text-red-400'
                        : 'text-orange-500 dark:text-orange-400'
                    }`}>
                      minutes remaining
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Main Content */}
          <div className="max-w-4xl mx-auto space-y-8">
            {/* Showtime Details */}
            <div className="animate-in fade-in-0 slide-in-from-left-4 duration-700 delay-200">
              <div className="bg-white dark:bg-white/10 backdrop-blur-xl rounded-3xl border border-gray-200 dark:border-white/20 overflow-hidden">
                <div className="p-8">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6 flex items-center gap-3">
                    <div className="w-8 h-8 bg-cyan-500 rounded-full flex items-center justify-center">
                      <TicketIcon className="h-4 w-4 text-white" />
                    </div>
                    Showtime Details
                  </h2>
                  <ShowtimeDetails showtime={showtime} />
                </div>
              </div>
            </div>

                  {/* Booking Summary */}

                  {/* Booking Summary */}
            <div className="animate-in fade-in-0 slide-in-from-bottom-4 duration-700 delay-400">
              <div className="bg-white dark:bg-white/10 backdrop-blur-xl rounded-3xl border border-gray-200 dark:border-white/20 overflow-hidden">
                <div className="p-8">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6 flex items-center gap-3">
                    <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center">
                      <svg className="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    Booking Summary
                  </h2>

                  {/* Selected Seats */}
                  <div className="bg-gray-50 dark:bg-white/5 rounded-2xl p-6 mb-6 border border-gray-200 dark:border-white/10">
                    <h3 className="text-gray-900 dark:text-white font-medium mb-3 flex items-center gap-2">
                      <svg className="h-4 w-4 text-cyan-500 dark:text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
                      </svg>
                      Selected Seats ({selectedSeats.length})
                    </h3>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {selectedSeats.map((seat, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-cyan-100 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-100 border border-cyan-200 dark:border-cyan-400/30 animate-in zoom-in-50 duration-300"
                          style={{ animationDelay: `${index * 100}ms` }}
                        >
                          {seat}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Price Breakdown */}
                  <div className="bg-gray-50 dark:bg-white/5 rounded-2xl p-6 mb-6 border border-gray-200 dark:border-white/10">
                    <h3 className="text-gray-900 dark:text-white font-medium mb-4 flex items-center gap-2">
                      <svg className="h-4 w-4 text-emerald-500 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      </svg>
                      Price Details
                    </h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between text-gray-700 dark:text-cyan-100">
                        <span>Seats × {selectedSeats.length}</span>
                        <span>₹{totalPrice.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-gray-700 dark:text-cyan-100">
                        <span>Convenience Fee</span>
                        <span>₹0.00</span>
                      </div>
                      <div className="border-t border-gray-200 dark:border-white/10 pt-2 mt-3">
                        <div className="flex justify-between text-gray-900 dark:text-white font-semibold text-lg">
                          <span>Total Amount</span>
                          <span>₹{totalPrice.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Test Card Information */}
                  <div className="bg-amber-50 dark:bg-amber-500/10 rounded-2xl p-6 mb-6 border border-amber-200 dark:border-amber-400/30">
                    <h3 className="text-lg font-semibold text-amber-800 dark:text-amber-200 mb-4 flex items-center gap-2">
                      <svg className="h-5 w-5 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Test Card Details
                    </h3>
                    <div className="space-y-3">
                      <div className="bg-white dark:bg-white/5 rounded-xl p-4 border border-amber-200 dark:border-amber-400/20">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-amber-800 dark:text-amber-200">Card Number</span>
                          <button
                            onClick={() => handleCopy('4242424242424242', 'card')}
                            className={`text-sm px-2 py-1 rounded-md transition-colors flex items-center gap-1 ${
                              copiedField === 'card'
                                ? 'bg-green-100 dark:bg-green-500/20 hover:bg-green-200 dark:hover:bg-green-500/30 text-green-700 dark:text-white'
                                : 'bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/30 text-amber-700 dark:text-white'
                            }`}
                          >
                            {copiedField === 'card' ? (
                              <>
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                Copied!
                              </>
                            ) : (
                              'Copy'
                            )}
                          </button>
                        </div>
                        <p className="text-gray-900 dark:text-white font-mono text-lg">4242 4242 4242 4242</p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-white dark:bg-white/5 rounded-xl p-4 border border-amber-200 dark:border-amber-400/20">
                          <div className="mb-2">
                            <span className="text-sm font-medium text-amber-800 dark:text-amber-200">Expiry</span>
                          </div>
                          <p className="text-gray-900 dark:text-white font-mono text-lg">12/34</p>
                        </div>
                        <div className="bg-white dark:bg-white/5 rounded-xl p-4 border border-amber-200 dark:border-amber-400/20">
                          <div className="mb-2">
                            <span className="text-sm font-medium text-amber-800 dark:text-amber-200">CVC</span>
                          </div>
                          <p className="text-gray-900 dark:text-white font-mono text-lg">123</p>
                        </div>
                      </div>
                      <div className="bg-amber-100 dark:bg-amber-500/20 rounded-xl p-4 border border-amber-300 dark:border-amber-400/30">
                        <p className="text-sm text-amber-700 dark:text-amber-300">
                          💡 <strong>Tip:</strong> Use these test card details in Stripe checkout. Any valid expiry date in the future and any 3-digit CVC will work.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Purchase Button or Processing Status */}
                  {isStripeSuccess ? (
                    <div className="w-full group relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 px-8 py-4 font-bold text-white text-lg">
                      <div className="relative flex items-center justify-center gap-3">
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        <span>Confirming your booking...</span>
                      </div>
                      <div className="mt-2 text-center text-sm text-blue-100">
                        Please wait while we process your payment and confirm your seats
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={onPurchase}
                      disabled={isPurchasing || selectedSeats.length === 0}
                      className="w-full group relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-8 py-4 font-bold text-white text-lg transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      <div className="relative flex items-center justify-center gap-3">
                        {isPurchasing ? (
                          <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            <span>Processing Payment...</span>
                          </>
                        ) : (
                          <>
                            <TicketIcon className="h-6 w-6 transition-transform group-hover:scale-110" />
                            <span>Complete Purchase</span>
                            <svg className="h-5 w-5 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                          </>
                        )}
                      </div>
                    </button>
                  )}

                  {/* Security Note */}
                  <div className="mt-6 text-center">
                    <p className="text-xs text-gray-600 dark:text-cyan-300 flex items-center justify-center gap-2">
                      <svg className="h-4 w-4 text-emerald-500 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      Secure payment powered by Stripe
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Purchase;
