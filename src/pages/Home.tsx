import { Link } from 'react-router-dom';
import { Hammer, Shield, Zap, Clock, Star, MapPin } from 'lucide-react';
import { motion } from 'motion/react';

export default function Home() {
  return (
    <div className="min-h-screen bg-stone-50">
      {/* Hero Section */}
      <section className="relative h-[90vh] flex items-center overflow-hidden bg-stone-900">
        <div className="absolute inset-0 opacity-40">
          <img 
            src="https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&q=80&w=2000" 
            alt="Plumber working" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-white">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-2xl"
          >
            <h1 className="text-5xl sm:text-7xl font-bold leading-tight mb-6">
              Expert Help, <br />
              <span className="text-emerald-400 italic font-serif">A la minute.</span>
            </h1>
            <p className="text-xl text-stone-300 mb-8 max-w-lg">
              The premier platform for connecting with top-rated plumbers and electricians across France. Fast, secure, and reliable.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link 
                to="/auth" 
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-4 rounded-full font-bold text-lg transition-all text-center"
              >
                Find a Pro
              </Link>
              <Link 
                to="/auth" 
                className="bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/30 px-8 py-4 rounded-full font-bold text-lg transition-all text-center"
              >
                Join as a Professional
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="space-y-4">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-stone-900">Instant Booking</h3>
            <p className="text-stone-600">Need help now? Our real-time matching system finds the nearest available professional in seconds.</p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-stone-900">Verified Pros</h3>
            <p className="text-stone-600">Every plumber and electrician on our platform is fully vetted, licensed, and insured for your peace of mind.</p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center">
              <Star className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-stone-900">Transparent Pricing</h3>
            <p className="text-stone-600">Know the cost upfront. Secure payments through the app ensure a smooth transaction every time.</p>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-white py-24 border-y border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-12">
            <div className="text-center">
              <div className="text-5xl font-bold text-emerald-600 mb-2">50k+</div>
              <div className="text-stone-500 uppercase tracking-widest text-sm font-bold">Missions Completed</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-bold text-emerald-600 mb-2">4.9/5</div>
              <div className="text-stone-500 uppercase tracking-widest text-sm font-bold">Average Rating</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-bold text-emerald-600 mb-2">15min</div>
              <div className="text-stone-500 uppercase tracking-widest text-sm font-bold">Avg. Response Time</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-stone-900 text-white overflow-hidden relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <h2 className="text-4xl sm:text-5xl font-bold mb-8">Ready to get started?</h2>
          <p className="text-xl text-stone-400 mb-12 max-w-2xl mx-auto">
            Join thousands of satisfied homeowners and skilled professionals across France today.
          </p>
          <Link 
            to="/auth" 
            className="inline-block bg-white text-stone-900 px-12 py-5 rounded-full font-bold text-xl hover:bg-stone-100 transition-all"
          >
            Create Your Account
          </Link>
        </div>
        <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-96 h-96 bg-emerald-600/20 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-96 h-96 bg-blue-600/20 blur-[120px] rounded-full"></div>
      </section>
    </div>
  );
}
