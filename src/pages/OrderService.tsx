import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../App';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Hammer, MapPin, Search, Sparkles, Navigation, Star, User, Circle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { UserProfile, ProType } from '../types';

export default function OrderService() {
  const { profile } = useAuth();
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [price, setPrice] = useState(50);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState('');
  const [pros, setPros] = useState<UserProfile[]>([]);
  const [selectedPro, setSelectedPro] = useState<UserProfile | null>(null);
  const [step, setStep] = useState(1);
  const navigate = useNavigate();

  useEffect(() => {
    // Determine pro type based on keywords
    let type: ProType = 'none';
    if (description.toLowerCase().includes('plumb') || description.toLowerCase().includes('leak') || description.toLowerCase().includes('water')) {
      type = 'plumber';
    } else if (description.toLowerCase().includes('electr') || description.toLowerCase().includes('wire') || description.toLowerCase().includes('light')) {
      type = 'electrician';
    }

    if (type === 'none') {
      setPros([]);
      return;
    }

    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('role', '==', 'pro'), where('proType', '==', type));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const prosData = snapshot.docs.map(doc => doc.data() as UserProfile);
      // Sort: Online first, then by rating
      const sortedPros = prosData.sort((a, b) => {
        if (a.isOnline && !b.isOnline) return -1;
        if (!a.isOnline && b.isOnline) return 1;
        return (b.rating || 0) - (a.rating || 0);
      });
      setPros(sortedPros);
    });

    return unsubscribe;
  }, [description]);

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setLoading(true);

    try {
      const orderData = {
        clientId: profile.uid,
        clientName: profile.displayName,
        proId: selectedPro?.uid || null,
        proName: selectedPro?.displayName || null,
        status: 'pending',
        missionDescription: description,
        price: Number(price),
        location: {
          address: address,
          lat: 48.8566,
          lng: 2.3522
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'orders'), orderData);
      navigate('/dashboard');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'orders');
    } finally {
      setLoading(false);
    }
  };

  const getAiHelp = async () => {
    if (!description) return;
    setAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `I have this problem: "${description}". I am in "${address || 'Paris, France'}". Can you give me a professional description of the mission for a plumber or electrician, and estimate a fair price in Euros? Also, mention any nearby hardware stores if relevant.`,
        config: {
          tools: [{ googleMaps: {} }]
        }
      });
      setAiSuggestion(response.text || '');
    } catch (error) {
      console.error('AI error:', error);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-stone-900">Order a Mission</h1>
        <p className="text-stone-500">Describe your problem and find a pro in minutes.</p>
      </header>

      <div className="flex items-center gap-4 mb-8">
        <div className={`flex-1 h-2 rounded-full transition-all ${step >= 1 ? 'bg-emerald-600' : 'bg-stone-200'}`}></div>
        <div className={`flex-1 h-2 rounded-full transition-all ${step >= 2 ? 'bg-emerald-600' : 'bg-stone-200'}`}></div>
      </div>

      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-6"
          >
            <div className="bg-white border border-stone-200 rounded-3xl p-8 shadow-sm space-y-6">
              <div className="space-y-2">
                <label className="block text-sm font-bold text-stone-700 uppercase tracking-wider">What's the problem?</label>
                <textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. My kitchen sink is leaking and I need it fixed ASAP..."
                  className="w-full h-32 p-4 rounded-2xl border border-stone-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all resize-none"
                />
                <button
                  type="button"
                  onClick={getAiHelp}
                  disabled={aiLoading || !description}
                  className="flex items-center gap-2 text-emerald-600 text-sm font-bold hover:text-emerald-500 transition-colors disabled:opacity-50"
                >
                  {aiLoading ? (
                    <div className="w-4 h-4 border-2 border-emerald-600/30 border-t-emerald-600 rounded-full animate-spin"></div>
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  Refine with AI & Get Price Estimate
                </button>
              </div>

              {aiSuggestion && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-sm text-emerald-900"
                >
                  <div className="font-bold mb-1 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" /> AI Suggestion
                  </div>
                  <div className="whitespace-pre-wrap">{aiSuggestion}</div>
                </motion.div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-stone-700 uppercase tracking-wider">Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                    <input
                      required
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. 15 Rue de Rivoli, Paris"
                      className="w-full pl-12 pr-4 py-3 rounded-2xl border border-stone-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-stone-700 uppercase tracking-wider">Proposed Price (€)</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-stone-400">€</span>
                    <input
                      required
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(Number(e.target.value))}
                      className="w-full pl-10 pr-4 py-3 rounded-2xl border border-stone-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => setStep(2)}
              disabled={!description || !address}
              className="w-full bg-stone-900 text-white py-4 rounded-2xl font-bold text-lg hover:bg-stone-800 transition-all disabled:opacity-50"
            >
              Next: Select a Professional
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="bg-white border border-stone-200 rounded-3xl p-8 shadow-sm space-y-6">
              <h2 className="text-xl font-bold text-stone-900">Available Professionals</h2>
              <div className="space-y-4">
                {pros.length === 0 ? (
                  <div className="text-center py-12 text-stone-400 italic">
                    No matching professionals found for this type of mission.
                  </div>
                ) : (
                  pros.map((pro) => (
                    <button
                      key={pro.uid}
                      onClick={() => setSelectedPro(pro)}
                      className={`w-full p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between ${
                        selectedPro?.uid === pro.uid ? 'border-emerald-600 bg-emerald-50' : 'border-stone-100 hover:border-stone-200'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <div className="w-12 h-12 bg-stone-100 rounded-full flex items-center justify-center text-stone-500 font-bold">
                            {pro.displayName[0]}
                          </div>
                          <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${pro.isOnline ? 'bg-emerald-500' : 'bg-stone-300'}`}></div>
                        </div>
                        <div>
                          <div className="font-bold text-stone-900 flex items-center gap-2">
                            {pro.displayName}
                            {pro.isOnline && <span className="text-[10px] bg-emerald-100 text-emerald-600 px-1.5 py-0.5 rounded-full uppercase tracking-wider">Online</span>}
                          </div>
                          <div className="flex items-center gap-1 text-stone-500 text-xs">
                            <Star className="w-3 h-3 text-amber-400 fill-current" />
                            {pro.rating} ({pro.reviewCount} reviews)
                          </div>
                          <div className="text-xs text-stone-400 mt-1 flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {pro.location?.address || 'Unknown location'}
                          </div>
                        </div>
                      </div>
                      {selectedPro?.uid === pro.uid && <div className="w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center text-white"><Navigation className="w-3 h-3" /></div>}
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setStep(1)}
                className="flex-1 bg-white border border-stone-200 text-stone-600 py-4 rounded-2xl font-bold text-lg hover:bg-stone-50 transition-all"
              >
                Back
              </button>
              <button
                onClick={handleOrder}
                disabled={loading || !selectedPro}
                className="flex-[2] bg-emerald-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50"
              >
                {loading ? 'Posting Mission...' : 'Post Mission'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
