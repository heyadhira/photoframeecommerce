import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';
import { toast } from 'sonner@2.0.3';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await login(formData.email, formData.password);
      toast.success('Login successful!');
      navigate('/');
    } catch (error: any) {
      console.error('Login error:', error);
      
      // Better error messages
      let errorMessage = 'Login failed';
      if (error.message?.includes('Invalid login credentials')) {
        errorMessage = 'Invalid email or password. Please check your credentials and try again.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center text-2xl text-gray-900">
            <span className="text-3xl mr-2">🖼️</span>
            FrameShop
          </Link>
          <h2 className="mt-6 text-3xl text-gray-900">Sign in to your account</h2>
        </div>

        {/* Default Credentials */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4 mb-4">
          <div className="text-center mb-3">
            <p className="text-blue-900"><strong>🎉 Default Test Accounts Ready!</strong></p>
          </div>
          <div className="grid md:grid-cols-2 gap-3 text-sm">
            <div className="bg-white rounded p-3 border border-blue-100">
              <p className="text-gray-600 mb-2"><strong>👤 Test User</strong></p>
              <p className="text-gray-700">
                <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">test@example.com</code>
              </p>
              <p className="text-gray-700">
                <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">Test123!</code>
              </p>
            </div>
            <div className="bg-white rounded p-3 border border-purple-100">
              <p className="text-purple-600 mb-2"><strong>👑 Admin</strong></p>
              <p className="text-gray-700">
                <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">admin@frameshop.com</code>
              </p>
              <p className="text-gray-700">
                <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">Admin123!</code>
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-gray-700 mb-2">Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-gray-700 mb-2">Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center space-y-2">
            <p className="text-gray-600">
              Don't have an account?{' '}
              <Link to="/signup" className="text-blue-600 hover:underline">
                Sign up
              </Link>
            </p>
            <p className="text-gray-600">
              Need admin access?{' '}
              <Link to="/admin-signup" className="text-purple-600 hover:underline">
                Create admin account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
