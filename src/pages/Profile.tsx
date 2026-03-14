import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { User, Mail, MapPin, Star, Shield, Briefcase, Hammer, Power, Navigation, Map as MapIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function LocationPicker({ onLocationSelect, position }: { onLocationSelect: (lat: number, lng: number) => void, position: [number, number] | null }) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });

  return position ? <Marker position={position} /> : null;
}

export default function Profile() {
  const { profile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [address, setAddress] = useState(profile?.location?.address || '');
  const [coords, setCoords] = useState<[number, number] | null>(
    profile?.location?.lat && profile?.location?.lng 
      ? [profile.location.lat, profile.location.lng] 
      : null
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setAddress(profile.location?.address || '');
      if (profile.location?.lat && profile.location?.lng) {
        setCoords([profile.location.lat, profile.location.lng]);
      }
    }
  }, [profile]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setLoading(true);

    try {
      const userRef = doc(db, 'users', profile.uid);
      const updateData: any = { 
        displayName,
        'location.address': address,
      };

      if (coords) {
        updateData['location.lat'] = coords[0];
        updateData['location.lng'] = coords[1];
      }

      await updateDoc(userRef, updateData);
      setIsEditing(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${profile.uid}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleOnline = async () => {
    if (!profile) return;
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        isOnline: !profile.isOnline
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <header className="mb-12 text-center">
        <div className="relative inline-block">
          <div className="w-32 h-32 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 text-4xl font-bold border-4 border-white shadow-xl">
            {profile?.displayName?.[0] || 'U'}
          </div>
          <div className="absolute bottom-0 right-0 bg-white p-2 rounded-full shadow-lg border border-stone-100">
            {profile?.role === 'pro' ? <Briefcase className="w-5 h-5 text-emerald-600" /> : <User className="w-5 h-5 text-blue-600" />}
          </div>
        </div>
        <h1 className="text-3xl font-bold text-stone-900 mt-6">{profile?.displayName}</h1>
        <div className="flex flex-col items-center gap-4 mt-4">
          <div className="flex items-center justify-center gap-4 text-stone-500">
            <span className="uppercase tracking-widest text-xs font-bold px-3 py-1 bg-stone-100 rounded-full">
              {profile?.role} {profile?.proType !== 'none' && `• ${profile?.proType}`}
            </span>
            {profile?.role === 'pro' && (
              <div className="flex items-center gap-1 text-stone-900 font-bold">
                <Star className="w-4 h-4 text-amber-400 fill-current" />
                {profile.rating?.toFixed(1) || '0.0'}
                <span className="text-stone-400 font-normal text-sm">({profile.reviewCount || 0})</span>
              </div>
            )}
          </div>
          
          {profile?.role === 'pro' && (
            <button 
              onClick={toggleOnline}
              className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold text-sm transition-all ${
                profile.isOnline 
                  ? 'bg-emerald-100 text-emerald-600 border border-emerald-200' 
                  : 'bg-stone-100 text-stone-400 border border-stone-200'
              }`}
            >
              <Power className="w-4 h-4" />
              {profile.isOnline ? 'Online & Available' : 'Offline'}
            </button>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white border border-stone-200 rounded-3xl p-8 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-stone-900">Account Details</h2>
              <button 
                onClick={() => setIsEditing(!isEditing)}
                className="text-emerald-600 font-bold text-sm hover:underline"
              >
                {isEditing ? 'Cancel' : 'Edit Profile'}
              </button>
            </div>

            {isEditing ? (
              <form onSubmit={handleUpdate} className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-stone-400 uppercase tracking-wider">Display Name</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full p-3 rounded-xl border border-stone-200 focus:border-emerald-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-stone-400 uppercase tracking-wider">Current Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. 15 Rue de Rivoli, Paris"
                      className="w-full pl-10 pr-3 py-3 rounded-xl border border-stone-200 focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-stone-400 uppercase tracking-wider">Pin your location on the map</label>
                  <div className="h-64 rounded-xl overflow-hidden border border-stone-200 relative">
                    <MapContainer 
                      center={coords || [48.8566, 2.3522]} 
                      zoom={13} 
                      style={{ height: '100%', width: '100%' }}
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <LocationPicker 
                        position={coords} 
                        onLocationSelect={(lat, lng) => setCoords([lat, lng])} 
                      />
                    </MapContainer>
                    <div className="absolute bottom-2 right-2 z-[1000] bg-white/90 backdrop-blur px-2 py-1 rounded text-[10px] font-bold text-stone-500 border border-stone-200 shadow-sm">
                      Click to set pin
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="bg-stone-900 text-white px-6 py-2 rounded-xl font-bold text-sm hover:bg-stone-800 transition-all disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-stone-50 rounded-xl flex items-center justify-center text-stone-400">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-stone-400 font-bold uppercase tracking-wider">Email Address</div>
                    <div className="text-stone-900 font-medium">{profile?.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-stone-50 rounded-xl flex items-center justify-center text-stone-400">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-stone-400 font-bold uppercase tracking-wider">Location</div>
                    <div className="text-stone-900 font-medium">{profile?.location?.address || 'Not set'}</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-stone-50 rounded-xl flex items-center justify-center text-stone-400">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-stone-400 font-bold uppercase tracking-wider">Account Status</div>
                    <div className="text-emerald-600 font-bold flex items-center gap-1">
                      Verified Professional
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {profile?.role === 'pro' && (
            <div className="bg-white border border-stone-200 rounded-3xl p-8 shadow-sm">
              <h2 className="text-xl font-bold text-stone-900 mb-6">Reviews & Ratings</h2>
              <div className="flex items-center gap-4 mb-8">
                <div className="text-4xl font-bold text-stone-900">{profile.rating}</div>
                <div>
                  <div className="flex text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-5 h-5 ${i < Math.floor(profile.rating || 0) ? 'fill-current' : ''}`} />
                    ))}
                  </div>
                  <div className="text-sm text-stone-500 font-medium">{profile.reviewCount} reviews</div>
                </div>
              </div>
              <div className="text-center py-8 text-stone-400 italic">
                No reviews to display yet.
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-stone-900 text-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-lg font-bold mb-4">Quick Stats</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-stone-400 text-sm">Member since</span>
                <span className="font-medium">2026</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-stone-400 text-sm">Missions</span>
                <span className="font-medium">0</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-stone-400 text-sm">Response rate</span>
                <span className="font-medium">100%</span>
              </div>
            </div>
          </div>
          
          <div className="bg-emerald-600 text-white rounded-3xl p-8 shadow-xl relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-lg font-bold mb-2">Need Help?</h3>
              <p className="text-emerald-100 text-sm mb-4">Our support team is available 24/7 for any questions.</p>
              <button className="bg-white text-emerald-600 px-4 py-2 rounded-xl font-bold text-sm hover:bg-stone-50 transition-all">
                Contact Support
              </button>
            </div>
            <Hammer className="absolute -bottom-4 -right-4 w-24 h-24 text-white/10 rotate-12" />
          </div>
        </div>
      </div>
    </div>
  );
}
