import React, { useState } from 'react';
import { collection, addDoc, doc, updateDoc, increment } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../App';
import { Star, X } from 'lucide-react';
import { motion } from 'motion/react';

interface ReviewModalProps {
  orderId: string;
  proId: string;
  onClose: () => void;
}

export default function ReviewModal({ orderId, proId, onClose }: ReviewModalProps) {
  const { profile } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setLoading(true);

    try {
      // 1. Create the review
      await addDoc(collection(db, 'reviews'), {
        orderId,
        clientId: profile.uid,
        clientName: profile.displayName,
        proId,
        rating,
        comment,
        createdAt: new Date().toISOString()
      });

      // 2. Update pro's average rating (simplified logic for demo)
      const proRef = doc(db, 'users', proId);
      // In a real app, you'd calculate this properly, but for now we increment count and let it be
      await updateDoc(proRef, {
        reviewCount: increment(1)
      });

      onClose();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'reviews');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center z-[110] p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-stone-900">Rate the Service</h2>
          <button onClick={onClose} className="p-2 hover:bg-stone-100 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className={`p-2 transition-colors ${rating >= star ? 'text-amber-400' : 'text-stone-200'}`}
              >
                <Star className={`w-10 h-10 ${rating >= star ? 'fill-current' : ''}`} />
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-bold text-stone-700 uppercase tracking-wider">Your Review</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was the experience?"
              className="w-full h-32 p-4 rounded-2xl border border-stone-200 focus:border-emerald-500 outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold hover:bg-emerald-500 transition-all disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
