import axios from 'axios'
import { Route, Routes } from 'react-router'
import { ToastContainer } from 'react-toastify'
import AdminRoute from './components/AdminRoute'
import GuestRoute from './components/GuestRoute'
import Cinema from './pages/Cinema'
import CinemaMovies from './pages/CinemaMovies'
import Home from './pages/Home'
import Login from './pages/Login'
import Movie from './pages/Movie'
import MovieBooking from './pages/MovieBooking'
import MovieDetails from './pages/MovieDetails'
import Profile from './pages/Profile'
import Purchase from './pages/Purchase'
import Register from './pages/Register'
import Showtime from './pages/Showtime'
import Tickets from './pages/Tickets'
import TicketDetails from './pages/TicketDetails'
import CinemaSpecificBooking from './pages/CinemaSpecificBooking'
import User from './pages/User'
import ForgotPassword from './pages/ForgotPassword'

axios.defaults.baseURL = import.meta.env.VITE_SERVER_URL || ''
axios.defaults.withCredentials = true

function App() {
	return (
		<>
			<ToastContainer />
			<Routes>
				<Route path="/" element={<Home />} />
				<Route path="/login" element={
					<GuestRoute>
						<Login />
					</GuestRoute>
				} />
				<Route path="/register" element={
					<GuestRoute>
						<Register />
					</GuestRoute>
				} />
				<Route path="/forgot-password" element={
					<GuestRoute>
						<ForgotPassword />
					</GuestRoute>
				} />
				<Route path="/cinema" element={<Cinema />} />
				<Route path="/cinema/:cinemaId/movies" element={<CinemaMovies />} />
				<Route path="/cinema/:cinemaId/movie/:movieId" element={<CinemaSpecificBooking />} />
				<Route path="/movie/:movieId" element={<MovieDetails />} />
				<Route path="/movie/:movieId/book" element={<MovieBooking />} />
				<Route path="/movie" element={<Movie />} />
				<Route path="/showtime/:id" element={<Showtime />} />
				<Route path="/purchase/:id" element={<Purchase />} />
				<Route path="/ticket" element={<Tickets />} />
				<Route path="/ticket/:ticketId" element={<TicketDetails />} />
				<Route path="/profile" element={<Profile />} />
				<Route
					path="/user"
					element={
						<AdminRoute>
							<User />
						</AdminRoute>
					}
				/>
				<Route path="*" element={<Home />} />
			</Routes>
		</>
	)
}

export default App
