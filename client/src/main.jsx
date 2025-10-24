import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { GoogleOAuthProvider } from '@react-oauth/google'
import App from './App'
import { AuthContextProvider } from './context/AuthContext'
import { SearchProvider } from './context/SearchContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
			<AuthContextProvider>
				<SearchProvider>
					<BrowserRouter future={{
						v7_startTransition: true,
						v7_relativeSplatPath: true
					}}>
						<App />
					</BrowserRouter>
				</SearchProvider>
			</AuthContextProvider>
		</GoogleOAuthProvider>
	</React.StrictMode>
)
