import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

/**
 * This page handles the redirect from the backend after Google OAuth.
 * The backend redirects here with ?token=<accessToken>
 */
export default function OAuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setTokenAndFetchUser } = useAuth();

  useEffect(() => {
    const token = searchParams.get('token');
    const error = searchParams.get('error');

    if (error || !token) {
      toast.error('Error al iniciar sesión con Google');
      navigate('/login', { replace: true });
      return;
    }

    setTokenAndFetchUser(token)
      .then(() => {
        toast.success('¡Bienvenido!');
        navigate('/', { replace: true });
      })
      .catch(() => {
        toast.error('Error al autenticar');
        navigate('/login', { replace: true });
      });
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-secondary">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-600 font-medium">Autenticando con Google...</p>
      </div>
    </div>
  );
}
