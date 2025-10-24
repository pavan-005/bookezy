import {
  FilmIcon,
  HomeIcon,
  HomeModernIcon,
  MagnifyingGlassIcon,
  TicketIcon,
  UserCircleIcon,
  UsersIcon,
  VideoCameraIcon,
  XMarkIcon,
  Bars3Icon,
  ChevronDownIcon,
  ArrowRightStartOnRectangleIcon,
  SunIcon,
  MoonIcon,
} from '@heroicons/react/24/outline';
import { useContext, useEffect, useState, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext';
import { useSearch } from '../context/SearchContext';
import SearchDropdown from './SearchDropdown';

const Navbar = () => {
  const { auth, logout, api } = useContext(AuthContext);
  const { searchTerm, setSearchTerm, clearSearch } = useSearch();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // Check localStorage for saved theme preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      return savedTheme === 'dark';
    }
    // Default to dark mode
    return true;
  });

  const searchContainerRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const desktopSearchInputRef = useRef(null);
  const profileMenuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
  };

  const toggleProfileMenu = () => {
    setIsProfileMenuOpen(!isProfileMenuOpen);
  };

  // Enhanced scroll effect with smooth transitions
  useEffect(() => {
    const handleScroll = () => {
      const offset = window.scrollY;
      setScrolled(offset > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Handle window resize with debouncing
  useEffect(() => {
    let timeoutId;
    const handleResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => setWindowWidth(window.innerWidth), 100);
    };
    window.addEventListener('resize', handleResize);
    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Dark mode theme management
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  // Clear search on route change (only if input is not focused)
  useEffect(() => {
    // Close mobile menu on navigation
    setMenuOpen(false);
    
    if (
      document.activeElement !== desktopSearchInputRef.current &&
      document.activeElement !== mobileSearchInputRef.current
    ) {
      clearSearch();
      setShowSearchDropdown(false);
      setIsSearchExpanded(false);
      setIsSearchFocused(false);
    }
  }, [location.pathname, clearSearch]);

  // Simplified search dropdown visibility
  useEffect(() => {
    if (searchTerm.trim() && isSearchFocused) {
      setShowSearchDropdown(true);
    } else if (!searchTerm.trim()) {
      setShowSearchDropdown(false);
    }
  }, [searchTerm, isSearchFocused]);

  // FIXED: Enhanced click outside handler with proper timing
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Handle search container clicks
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target) &&
        isSearchExpanded
      ) {
        setIsSearchExpanded(false);
        setShowSearchDropdown(false);
        setIsSearchFocused(false);
        clearSearch();
      }

      // FIXED: Handle profile menu clicks with better timing
      if (
        isProfileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        // Use requestAnimationFrame to ensure button clicks are processed first
        requestAnimationFrame(() => {
          setIsProfileMenuOpen(false);
        });
      }

      // Handle mobile menu backdrop clicks
      if (
        menuOpen &&
        event.target.closest('.mobile-menu-panel') === null &&
        !event.target.closest('.hamburger-button')
      ) {
        setMenuOpen(false);
      }
    };

    // FIXED: Use 'click' instead of 'mousedown' for better compatibility
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isSearchExpanded, isProfileMenuOpen, clearSearch, menuOpen]);

  const onLogout = async () => {
    try {
      setIsLoggingOut(true);
      setIsProfileMenuOpen(false);
      await api.get('/auth/logout');
      logout();
      toast.success('Logout successful!', {
        position: 'top-center',
        autoClose: 2000,
        pauseOnHover: false,
      });
      navigate('/login');
    } catch (error) {
      console.error(error);
      toast.error('Error', {
        position: 'top-center',
        autoClose: 2000,
        pauseOnHover: false,
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleSearchFocus = (e) => {
    e.stopPropagation();
    setIsSearchFocused(true);
    // Only expand search overlay on desktop, mobile has inline search
    if (window.innerWidth >= 1024) {
      setIsSearchExpanded(true);
    }
    // Show search dropdown when focused, regardless of search term
    setShowSearchDropdown(true);
  };

  const handleSearchBlur = () => {
    setIsSearchFocused(false);
  };

  const handleResultSelect = () => {
    clearSearch();
    setShowSearchDropdown(false);
    setIsSearchExpanded(false);
    setIsSearchFocused(false);
  };

  // FIXED: Handle profile navigation with proper event handling
  const handleProfileNavigation = (e) => {
    e.preventDefault();
    e.stopPropagation();
    // Close dropdown immediately
    setIsProfileMenuOpen(false);
    // Navigate after a small delay to ensure dropdown closes
    setTimeout(() => {
      navigate('/profile');
    }, 50);
  };

  // FIXED: Handle logout with proper event handling
  const handleLogout = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggingOut) {
      // Close dropdown immediately
      setIsProfileMenuOpen(false);
      // Execute logout after a small delay
      setTimeout(() => {
        onLogout();
      }, 50);
    }
  };

  // Modern Desktop Nav Link with enhanced animations
  const DesktopNavLink = ({ to, icon: Icon, label }) => {
    const isActive = window.location.pathname === to;
    return (
      <Link
        to={to}
        className={`group relative flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-gray-900 hover:bg-gray-100 hover:scale-105 active:scale-95 cursor-pointer dark:text-white dark:hover:bg-white/10 ${isActive
            ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20 shadow-lg shadow-cyan-500/20 border border-cyan-400/30 dark:shadow-cyan-500/20 dark:border-cyan-400/30'
            : ''
          }`}
      >
        <Icon className={`h-5 w-5 ${isActive ? 'text-cyan-400' : 'lg:group-hover:text-cyan-600 dark:lg:group-hover:text-cyan-300'}`} />
        <span className={`font-medium ${isActive ? 'text-cyan-600 dark:text-cyan-300' : ''}`}>{label}</span>
        {/* Subtle glow effect */}
        <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 bg-gradient-to-br from-white/5 to-transparent"></div>
        {isActive && (
          <div className="absolute -bottom-1 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-400 to-blue-400"></div>
        )}
      </Link>
    );
  };

  const desktopMenuLinks = () => (
    <div className="flex flex-row gap-2">
      <DesktopNavLink to="/" icon={HomeIcon} label="Home" />
      <DesktopNavLink to="/cinema" icon={HomeModernIcon} label="Cinemas" />
      <DesktopNavLink to="/movie" icon={VideoCameraIcon} label="Movies" />
      {auth.role && <DesktopNavLink to="/ticket" icon={TicketIcon} label="Tickets" />}
      {auth.role === 'admin' && (
        <>
          <DesktopNavLink to="/user" icon={UsersIcon} label="Users" />
        </>
      )}

      {/* Search Button - Styled like navigation links */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsSearchExpanded(true);
          setTimeout(() => desktopSearchInputRef.current?.focus(), 100);
        }}
        className="group relative flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-300 ease-out text-gray-900 hover:bg-gray-100 hover:scale-105 active:scale-95 cursor-pointer dark:text-white dark:hover:bg-white/10"
      >
        <MagnifyingGlassIcon className="h-5 w-5 transition-all duration-300 lg:group-hover:text-cyan-600 dark:lg:group-hover:text-cyan-300" />
        <span className="text-sm font-medium transition-all duration-300">Search</span>
        {/* Subtle glow effect */}
        <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-white/5 to-transparent"></div>
      </button>
    </div>
  );

  // Enhanced auth section with profile dropdown
  const authSection = (mobile = false) => (
    <div
      className={`flex items-center ${mobile ? 'flex-col gap-4 mt-6' : 'gap-3'}`}
      onClick={(e) => e.stopPropagation()}
    >
      {auth.token && (
        <div className="relative" ref={profileMenuRef}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleProfileMenu();
            }}
            className="group flex items-center gap-1 md:gap-2 px-3 py-2 rounded-xl bg-gray-100/50 border border-gray-200/50 text-gray-900 transition-all duration-300 dark:bg-white/5 dark:border-white/10 dark:text-white"
          >
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
              <UserCircleIcon className="h-5 w-5 text-white" />
            </div>
            <span className="font-medium text-sm max-w-20 truncate hidden md:inline">{auth.name?.split(' ')[0]}</span>
            <ChevronDownIcon className={`h-4 w-4 transition-transform duration-300 ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* FIXED: Profile Dropdown Menu with better event handling */}
          {isProfileMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white/95 backdrop-blur-xl border border-gray-200/50 rounded-xl shadow-2xl overflow-hidden z-50 dark:bg-gray-800/95 dark:border-white/10">
              <div className="p-2">
                {/* FIXED: Profile Link with better event handling */}
                <button
                  onClick={handleProfileNavigation}
                  onMouseDown={(e) => e.preventDefault()} // Prevent mousedown from interfering
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-900 transition-all duration-200 text-left dark:text-white"
                >
                  <UserCircleIcon className="h-6 w-6 text-cyan-400" />
                  <span className="font-medium">Profile</span>
                </button>
                <hr className="border-gray-200/50 my-1 dark:border-white/10" />
                {/* FIXED: Logout Button with better event handling */}
                <button
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-400 transition-all duration-200 disabled:opacity-50 text-left"
                  onClick={handleLogout}
                  onMouseDown={(e) => e.preventDefault()} // Prevent mousedown from interfering
                  disabled={isLoggingOut}
                >
                  {isLoggingOut ? (
                    <div className="w-4 h-4 border border-red-400 border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <ArrowRightStartOnRectangleIcon className="h-6 w-6" />
                  )}
                  <span className="font-medium">{isLoggingOut ? 'Logging out...' : 'Log Out'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {auth.token && mobile && (
        <Link
          to="/profile"
          className="group flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white transition-all duration-300"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenuOpen(false);
          }}
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
            <UserCircleIcon className="h-5 w-5 text-white" />
          </div>
          <div className="text-left">
            <div className="font-medium">{auth.name?.split(' ')[0]}</div>
            <div className="text-xs text-gray-400">View Profile</div>
          </div>
        </Link>
      )}

      {!auth.token && (
        <Link
          to="/login"
          className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 px-3 py-2 sm:px-4 sm:py-2.5 lg:px-5 lg:py-2.5 text-white font-semibold shadow-lg transition-all duration-300"
        >
          <span className="relative z-10 flex items-center gap-1.5 sm:gap-2">
            <span className="text-sm sm:text-base">Log In</span>
            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </span>
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-600 to-blue-600 opacity-0 transition-opacity duration-300 rounded-xl"></div>
        </Link>
      )}
    </div>
  );

  // Enhanced search section with modern design and improved UX
  const searchSection = (mobile = false) => (
    <div
      ref={searchContainerRef}
      className="relative w-full"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Search Bar Overlay */}
      <div className="relative">
        {/* Theme-aware background */}
        <div className={`absolute inset-0 rounded-xl ${isDarkMode ? 'bg-gray-900' : 'bg-white'} backdrop-blur-xl border ${isDarkMode ? 'border-white/10' : 'border-gray-400'}`}></div>

        <input
          ref={desktopSearchInputRef}
          type="text"
          placeholder="Search movies, cinemas..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onFocus={handleSearchFocus}
          onBlur={handleSearchBlur}
          onClick={(e) => e.stopPropagation()}
          className={`relative w-full h-12 pl-12 pr-20 rounded-xl bg-transparent border ${isDarkMode ? 'border-white/20 text-white placeholder-gray-400' : 'border-gray-400 text-gray-900 placeholder-gray-500'} outline-none transition-all duration-300 focus:border-cyan-500 focus:shadow-lg focus:shadow-cyan-500/20 text-base font-medium`}
        />

        {/* Animated Search Icon */}
        <MagnifyingGlassIcon
          className={`absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 transition-all duration-300 ${isSearchFocused || searchTerm ? (isDarkMode ? 'text-cyan-400' : 'text-cyan-600') : isDarkMode ? 'text-gray-400' : 'text-gray-700'
            }`}
        />

        {/* Enhanced Action Buttons Container */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {/* Collapse Button with Morphing */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsSearchExpanded(false);
              setIsSearchFocused(false);
              setShowSearchDropdown(false);
              clearSearch();
            }}
            className="p-1.5 rounded-lg transition-all duration-300 group"
          >
            <svg className={`h-4 w-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'} transition-all duration-300 group-hover:${isDarkMode ? 'text-white' : 'text-gray-800'} group-hover:rotate-90 group-hover:scale-110 group-active:scale-95`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Ultra-Modern Enhanced Search Dropdown */}
      {showSearchDropdown && (
        <div className="absolute top-full left-0 right-0 mt-4 z-50 transition-all duration-500 ease-out transform w-full">
          {/* Theme-aware dropdown background */}
          <div className={`absolute inset-0 rounded-xl ${isDarkMode ? 'bg-gray-900' : 'bg-white'} backdrop-blur-xl border ${isDarkMode ? 'border-white/10' : 'border-gray-400'}`}></div>

          <div className="relative">
            <SearchDropdown
              onResultSelect={handleResultSelect}
              searchTerm={searchTerm}
              onClose={() => {
                setShowSearchDropdown(false);
                setIsSearchExpanded(false);
                setIsSearchFocused(false);
              }}
              auth={auth}
              isDark={isDarkMode}
            />
          </div>
        </div>
      )}
    </div>
  );

  // Modern Mobile Navigation with enhanced animations
  const BottomNavLink = ({ to, icon: Icon, label }) => {
    const isActive = window.location.pathname === to;
    return (
      <Link
        to={to}
        className={`group relative flex flex-col items-center gap-1 p-2 rounded-lg transition-all duration-300 ease-out text-gray-900 active:scale-95 cursor-pointer min-w-0 flex-1 dark:text-white ${isActive
            ? 'bg-gradient-to-br from-cyan-500/20 to-blue-500/20 shadow-lg shadow-cyan-500/20 dark:shadow-cyan-500/20'
            : ''
          }`}
      >
        <div className="relative">
          <Icon className={`h-5 w-5 transition-all duration-300 ${isActive ? 'text-cyan-400' : ''}`} />
        </div>
        <span className={`text-xs font-medium transition-all duration-300 text-center leading-tight ${isActive ? 'text-cyan-600 dark:text-cyan-300' : ''}`}>{label}</span>
      </Link>
    );
  };

  const MobileNavLink = ({ to, icon: Icon, label }) => {
    const isActive = window.location.pathname === to;
    return (
      <Link
        to={to}
        className={`mobile-nav-link group relative flex items-center gap-4 p-4 rounded-xl transition-all duration-300 ease-out text-white active:scale-[0.98] cursor-pointer border select-none dark:text-white ${isActive
            ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 shadow-lg shadow-cyan-500/20 border-cyan-400/30 dark:shadow-cyan-500/20 dark:border-cyan-400/30'
            : 'border-transparent'
          }`}
      >
        <div className="relative flex-shrink-0">
          <Icon className={`h-6 w-6 transition-all duration-300 ${isActive ? 'text-cyan-200' : 'text-white'}`} />
        </div>
        <span className={`text-sm font-medium transition-all duration-300 ${isActive ? 'text-cyan-200' : 'text-white'}`}>{label}</span>
        {/* Subtle glow effect */}
        <div className={`absolute inset-0 rounded-xl opacity-0 transition-opacity duration-300 bg-gradient-to-r from-gray-100/50 to-transparent dark:from-white/5 dark:to-transparent ${isActive ? 'opacity-100' : ''}`}></div>
      </Link>
    );
  };

  const mobileMenu = () => {
    return (
      <div className={`fixed inset-0 lg:hidden ${menuOpen ? '' : 'pointer-events-none'}`} style={{ zIndex: 999999 }}>
        {/* Backdrop with blur */}
        <div
          className={`absolute inset-0 bg-black/70 backdrop-blur-md transition-opacity duration-300 ${menuOpen ? 'opacity-100' : 'opacity-0'
            }`}
          onClick={(e) => {
            e.preventDefault();
            setMenuOpen(false);
          }}
          style={{ zIndex: 1 }}
        />
        {/* Mobile Menu Panel */}
        <div
          className={`absolute right-0 top-0 h-full w-80 max-w-[90vw] bg-white/98 backdrop-blur-xl border-l border-gray-200/50 shadow-2xl transition-transform duration-300 ease-out mobile-menu-panel dark:bg-gray-900/98 dark:border-white/20 ${menuOpen ? 'translate-x-0 shadow-blue-500/20 dark:shadow-blue-500/20' : 'translate-x-full'
            }`}
          style={{ zIndex: 2 }}
          onClick={(e) => {
            // Only close menu if clicking on empty space, not on navigation elements
            const target = e.target;
            const isNavElement = target.closest('a, button') ||
                               target.classList.contains('mobile-nav-link') ||
                               target.closest('.mobile-nav-link');
            if (!isNavElement) {
              e.preventDefault();
              setMenuOpen(false);
            }
          }}
        >
          <div className="flex items-center justify-between p-6 border-b border-gray-200/50 dark:border-white/20">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center shadow-lg">
                <FilmIcon className="h-5 w-5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold text-white dark:text-white">Bookezy</span>
                <span className="text-[10.5px] text-cyan-200 dark:text-cyan-300 font-medium">Tap. Book. Enjoy</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Dark Mode Toggle - Mobile */}
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleDarkMode();
                  e.currentTarget.blur(); // Remove focus after click
                }}
                className="group relative flex items-center p-2 rounded-lg transition-all duration-300 ease-out text-gray-900 dark:text-white active:scale-95 cursor-pointer"
                title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDarkMode ? (
                  <SunIcon className="h-5 w-5 transition-all duration-300 text-yellow-400" />
                ) : (
                  <MoonIcon className="h-5 w-5 transition-all duration-300 text-white" />
                )}
              </button>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMenuOpen(false);
                }}
                className="p-2 rounded-lg transition-all duration-200 active:scale-95"
              >
                <XMarkIcon className="h-6 w-6 text-white dark:text-white" />
              </button>
            </div>
          </div>

          {/* Name Display for Mobile */}
          {auth?.name && (
            <div
              className="px-6 py-4 border-b border-gray-200/50 dark:border-white/10 bg-gray-100/50 dark:bg-gray-800/50 flex items-center gap-2 cursor-pointer transition-colors duration-200 select-none"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                navigate('/profile');
                setMenuOpen(false);
              }}
            >
              <UserCircleIcon className="h-6 w-6 text-cyan-400" />
              <span className="text-base font-semibold text-white dark:text-white truncate max-w-[70vw]">{auth.name.split(' ')[0]}</span>
            </div>
          )}

          {/* Navigation Links */}
          <div className="flex-1 p-6 overflow-y-auto">
            <div className="space-y-3">
              <MobileNavLink to="/" icon={HomeIcon} label="Home" />
              <MobileNavLink to="/cinema" icon={HomeModernIcon} label="Cinemas" />
              <MobileNavLink to="/movie" icon={VideoCameraIcon} label="Movies" />
              {auth.role && <MobileNavLink to="/ticket" icon={TicketIcon} label="Tickets" />}
              {auth.token && <MobileNavLink to="/profile" icon={UserCircleIcon} label="Profile" />}
              {auth.role === 'admin' && (
                <>
                  <MobileNavLink to="/user" icon={UsersIcon} label="Users" />
                </>
              )}
            </div>
          </div>

          {/* Login Button */}
          {!auth.token && (
            <div className="p-6 border-t border-gray-200/50 dark:border-white/20">
              <Link
                to="/login"
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold shadow-lg transition-all duration-300 select-none"
              >
                <ArrowRightStartOnRectangleIcon className="h-6 w-6" />
                <span>Log In</span>
              </Link>
            </div>
          )}

          {/* Log Out Button */}
          {auth.token && (
            <div className="p-6 border-t border-gray-200/50 dark:border-white/20">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onLogout();
                  setMenuOpen(false);
                }}
                disabled={isLoggingOut}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 transition-all duration-200 disabled:opacity-50 select-none"
              >
                <ArrowRightStartOnRectangleIcon className="h-6 w-6" />
                <span className="font-medium">Log Out</span>
                {isLoggingOut && (
                  <div className="w-4 h-4 border border-red-500 border-t-transparent rounded-full animate-spin ml-auto"></div>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };


  // Modern Bottom Navigation for Mobile
  const bottomNavigation = () => (
    <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden">
      <div className="bg-white/95 backdrop-blur-xl border-t border-gray-200/50 dark:bg-gray-900/95 dark:border-white/10 px-2 py-2 shadow-lg dark:shadow-black/20">
        <div className="flex items-center justify-around">
          <BottomNavLink to="/" icon={HomeIcon} label="Home" />
          <BottomNavLink to="/cinema" icon={HomeModernIcon} label="Cinemas" />
          <BottomNavLink to="/movie" icon={VideoCameraIcon} label="Movies" />
          {auth.role && <BottomNavLink to="/ticket" icon={TicketIcon} label="Tickets" />}
          {auth.role === 'admin' && <BottomNavLink to="/user" icon={UsersIcon} label="Users" />}
          {/* Hamburger Menu Button */}
          <button
            onClick={(e) => {
              e.preventDefault();
              toggleMenu();
            }}
            className="group relative flex flex-col items-center gap-1 p-2 rounded-lg transition-all duration-300 ease-out text-gray-900 dark:text-white active:scale-95 cursor-pointer min-w-0 flex-1 hamburger-button"
          >
            <div className="relative">
              <Bars3Icon className="h-5 w-5 transition-all duration-300" />
            </div>
            <span className="text-xs font-medium transition-all duration-300 text-center leading-tight">Menu</span>
          </button>
        </div>
      </div>
      {/* Safe area for mobile devices */}
      <div className="h-safe-area-inset-bottom bg-white/95 dark:bg-gray-900/95"></div>
    </div>
  );

  return (
    <>
      {/* Modern Desktop Navbar */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-out bg-white/95 backdrop-blur-xl border-b border-gray-200/50 shadow-lg shadow-gray-200/20 dark:bg-gray-900/95 dark:border-white/10 dark:shadow-black/20`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link
              to="/"
              className="group flex items-center gap-3 transition-all duration-300 flex-shrink-0"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/25 group-hover:shadow-cyan-500/40 transition-shadow duration-300">
                <FilmIcon className="h-6 w-6 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold text-gray-900 lg:group-hover:text-cyan-600 transition-colors duration-300 dark:text-white dark:lg:group-hover:text-cyan-300">
                  Bookezy
                </span>
                <span className="text-[10.5px] text-cyan-600/80 font-medium lg:group-hover:text-cyan-500 transition-colors duration-300 dark:text-cyan-300/80 dark:lg:group-hover:text-cyan-200">
                  Tap. Book. Enjoy
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-1">
              {desktopMenuLinks()}
            </div>

            {/* Mobile Navigation */}
            <div className="flex lg:hidden items-center gap-1">
              {/* Mobile navigation content without search bar */}
            </div>

            {/* Auth Section */}
            <div className="flex items-center gap-4 flex-shrink-0">
              {/* Dark Mode Toggle - Desktop and Mobile */}
              <button
                onClick={toggleDarkMode}
                className="group relative flex items-center px-3 py-2 rounded-xl transition-all duration-300 ease-out text-gray-900 dark:text-white cursor-pointer lg:hover:bg-gray-100 lg:dark:hover:bg-white/10 lg:hover:scale-105 lg:active:scale-95"
                title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDarkMode ? (
                  <SunIcon className="h-5 w-5 text-yellow-500 lg:group-hover:text-yellow-400" />
                ) : (
                  <MoonIcon className="h-5 w-5 lg:group-hover:text-blue-500" />
                )}
                {/* Subtle glow effect - desktop only */}
                <div className="absolute inset-0 rounded-xl opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-white/5 to-transparent"></div>
              </button>

              <div className="hidden lg:block">
                {authSection(false)}
              </div>

              {/* Mobile auth - show profile dropdown */}
              <div className="lg:hidden">
                {authSection(false)}
              </div>
            </div>
          </div>

          {/* Search Backdrop Blur */}
          {false && (
            <div className="fixed inset-0 z-40 backdrop-blur-md bg-black/20" />
          )}

          {/* Expanded Search Bar Overlay */}
          {isSearchExpanded && (
            <div className="absolute top-full left-0 right-0 z-50 px-4 sm:px-6 lg:px-8 py-4">
              <div className="max-w-2xl mx-auto">
                {searchSection(false)}
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Full Width Mobile Search Bar */}
      <div className={`lg:hidden fixed top-16 left-0 right-0 z-40 w-full ${isDarkMode ? 'bg-gray-900' : 'bg-white'} backdrop-blur-xl border-b ${isDarkMode ? 'border-white/10' : 'border-gray-200/50'}`}>
        <div className="px-4 py-3">
          <div className="relative">
            {/* Theme-aware background */}
            <div className={`absolute inset-0 rounded-xl ${isDarkMode ? 'bg-gray-900' : 'bg-white'} backdrop-blur-xl border ${isDarkMode ? 'border-white/10' : 'border-gray-400'}`}></div>

            <input
              ref={mobileSearchInputRef}
              type="text"
              placeholder="Search movies, cinemas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={handleSearchFocus}
              onBlur={handleSearchBlur}
              className={`relative w-full h-12 pl-12 pr-12 rounded-xl bg-transparent border ${isDarkMode ? 'border-white/20 text-white placeholder-gray-400' : 'border-gray-400 text-gray-900 placeholder-gray-500'} outline-none transition-all duration-300 focus:border-cyan-500 focus:shadow-lg focus:shadow-cyan-500/20 text-base font-medium`}
            />

            {/* Animated Search Icon */}
            <MagnifyingGlassIcon
              className={`absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 transition-all duration-300 ${isSearchFocused || searchTerm ? (isDarkMode ? 'text-cyan-400' : 'text-cyan-600') : isDarkMode ? 'text-gray-400' : 'text-gray-700'}`}
            />

            {/* Clear Button */}
            {searchTerm && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  clearSearch();
                  setIsSearchFocused(false);
                  setShowSearchDropdown(false);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg transition-all duration-300 group"
              >
                <svg className={`h-4 w-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'} transition-all duration-300 group-hover:${isDarkMode ? 'text-white' : 'text-gray-800'} group-hover:rotate-90 group-hover:scale-110 group-active:scale-95`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          {/* Mobile Search Dropdown */}
          {showSearchDropdown && (
            <div className="absolute left-4 right-4 mt-4 z-50 transition-all duration-500 ease-out transform">
              {/* Theme-aware dropdown background */}
              <div className={`absolute inset-0 rounded-xl ${isDarkMode ? 'bg-gray-900' : 'bg-white'} backdrop-blur-xl border ${isDarkMode ? 'border-white/10' : 'border-gray-400'}`}></div>

              <div className="relative">
                <SearchDropdown
                  onResultSelect={handleResultSelect}
                  searchTerm={searchTerm}
                  onClose={() => {
                    setShowSearchDropdown(false);
                    setIsSearchFocused(false);
                  }}
                  auth={auth}
                  isDark={isDarkMode}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenu()}

      {/* Bottom Navigation for Mobile */}
      {bottomNavigation()}

      {/* Spacer for fixed navbar and mobile search bar */}
      <div className="h-32 lg:h-16"></div>
    </>
  );
};

export default Navbar;
