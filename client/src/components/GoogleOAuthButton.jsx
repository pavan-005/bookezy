import { useContext } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';

const GoogleOAuthButton = ({ isLoading, setIsLoading, onSuccess, buttonText = "Continue with Google" }) => {
    const { api, login } = useContext(AuthContext);

    const handleGoogleSuccess = async (credentialResponse) => {
        if (setIsLoading) setIsLoading(true);
        
        try {
            const response = await api.post('/auth/google', {
                credential: credentialResponse.credential
            });

            if (response.data.success) {
                // Use AuthContext login to handle token storage properly
                login(response.data, true); // Default to remember me for OAuth users
                
                toast.success('Successfully signed in with Google!');
                if (onSuccess) onSuccess(response.data);
            } else {
                toast.error(response.data.message || 'Google sign-in failed');
            }
        } catch (error) {
            console.error('Google OAuth error:', error);
            toast.error(error.response?.data?.message || 'Google sign-in failed');
        } finally {
            if (setIsLoading) setIsLoading(false);
        }
    };

    const handleGoogleError = (error) => {
        console.error('Google OAuth error:', error);
        // Don't show error toast for COOP policy warnings as they don't affect functionality
        if (error && !error.toString().includes('Cross-Origin-Opener-Policy')) {
            toast.error('Google sign-in was cancelled or failed');
        }
        if (setIsLoading) setIsLoading(false);
    };

    return (
        <div className="w-full mb-6 google-oauth-rounded" style={{ maxHeight: '45px', overflow: 'hidden' }}>
            <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                theme="outline"
                size="large"
                text="continue_with"
                shape="rectangular"
                logo_alignment="left"
                disabled={isLoading}
            />
        </div>
    );
};

export default GoogleOAuthButton;