import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { Hammer, User, Briefcase, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { UserRole, ProType } from '../types';

export default function AuthPage() {
  const [role, setRole] = useState<UserRole>('client');
  const [proType, setProType] = useState<ProType>('plumber');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        const userData = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || 'User',
          role: role,
          proType: role === 'pro' ? proType : 'none',
          createdAt: new Date().toISOString(),
          rating: 5,
          reviewCount: 0,
          isOnline: true
        };
        await setDoc(userRef, userData);

        // Send welcome email
        try {
          await fetch('/api/welcome-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: user.email, name: userData.displayName })
          });
        } catch (e) {
          console.error('Failed to send welcome email:', e);
        }
      }
      navigate('/dashboard');
    } catch (error) {
      console.error('Auth error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-stone-200/50 p-8 border border-stone-100"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl mb-4">
            <Hammer className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-bold text-stone-900">Welcome to FixIt</h2>
          <p className="text-stone-500 mt-2">Choose your account type to continue</p>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8">
          <button
            onClick={() => setRole('client')}
            className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
              role === 'client' ? 'border-emerald-600 bg-emerald-50 text-emerald-600' : 'border-stone-100 text-stone-400 hover:border-stone-200'
            }`}
          >
            <User className="w-6 h-6" />
            <span className="font-bold">Client</span>
          </button>
          <button
            onClick={() => setRole('pro')}
            className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
              role === 'pro' ? 'border-emerald-600 bg-emerald-50 text-emerald-600' : 'border-stone-100 text-stone-400 hover:border-stone-200'
            }`}
          >
            <Briefcase className="w-6 h-6" />
            <span className="font-bold">Professional</span>
          </button>
        </div>

        {role === 'pro' && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mb-8"
          >
            <label className="block text-sm font-bold text-stone-700 mb-2 uppercase tracking-wider">Specialization</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setProType('plumber')}
                className={`py-3 rounded-xl border transition-all font-medium ${
                  proType === 'plumber' ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                }`}
              >
                Plumber
              </button>
              <button
                onClick={() => setProType('electrician')}
                className={`py-3 rounded-xl border transition-all font-medium ${
                  proType === 'electrician' ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                }`}
              >
                Electrician
              </button>
            </div>
          </motion.div>
        )}

        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full bg-stone-900 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-stone-800 transition-all disabled:opacity-50"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          ) : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Continue with Google
            </>
          )}
        </button>

        <div className="mt-8 flex items-center gap-2 text-stone-400 text-xs justify-center">
          <ShieldCheck className="w-4 h-4" />
          <span>Secure, encrypted authentication</span>
        </div>
      </motion.div>
    </div>
  );
}
