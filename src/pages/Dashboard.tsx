import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, orderBy, addDoc } from 'firebase/firestore';
import { useAuth } from '../App';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Order, OrderStatus, Review } from '../types';
import { Clock, MapPin, CheckCircle2, XCircle, CreditCard, MessageSquare, Star, Reply, Navigation } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import Chat from '../components/Chat';
import ReviewModal from '../components/ReviewModal';

export default function Dashboard() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [reviewingOrder, setReviewingOrder] = useState<{id: string, proId: string} | null>(null);
  const [respondingToReview, setRespondingToReview] = useState<string | null>(null);
  const [responseMsg, setResponseMsg] = useState('');

  const handleOnMyWay = async (order: Order) => {
    try {
      // Update order status
      await updateDoc(doc(db, 'orders', order.id), {
        isEnRoute: true,
        updatedAt: new Date().toISOString()
      });

      // Create notification for client
      await addDoc(collection(db, 'notifications'), {
        userId: order.clientId,
        title: 'Professional is on the way!',
        message: `${profile?.displayName} is heading to your location for mission: ${order.missionDescription}`,
        read: false,
        createdAt: new Date().toISOString()
      });

      // Optionally get pro's current location to update their profile
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (position) => {
          await updateDoc(doc(db, 'users', profile!.uid), {
            'location.lat': position.coords.latitude,
            'location.lng': position.coords.longitude,
            'location.updatedAt': new Date().toISOString()
          });
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  useEffect(() => {
    if (!profile) return;

    const ordersRef = collection(db, 'orders');
    const q = query(
      ordersRef,
      where(profile.role === 'client' ? 'clientId' : 'proId', '==', profile.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
      setOrders(ordersData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    });

    return unsubscribe;
  }, [profile]);

  useEffect(() => {
    if (!profile || profile.role !== 'pro') return;

    const reviewsRef = collection(db, 'reviews');
    const q = query(reviewsRef, where('proId', '==', profile.uid), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reviewsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Review));
      setReviews(reviewsData);
    });

    return unsubscribe;
  }, [profile]);

  const handleRespondToReview = async (reviewId: string) => {
    if (!responseMsg.trim()) return;
    try {
      await updateDoc(doc(db, 'reviews', reviewId), {
        proResponse: responseMsg
      });
      setRespondingToReview(null);
      setResponseMsg('');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
    }
  };

  // For pros: also listen for pending orders of their type
  useEffect(() => {
    if (profile?.role !== 'pro') return;

    const ordersRef = collection(db, 'orders');
    const q = query(
      ordersRef,
      where('status', '==', 'pending'),
      // In a real app, we'd filter by proType here too, but for simplicity:
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const pendingOrders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
      // Only add if not already in orders (which contains orders assigned to this pro)
      setOrders(prev => {
        const existingIds = new Set(prev.map(o => o.id));
        const newPending = pendingOrders.filter(o => !existingIds.has(o.id));
        return [...newPending, ...prev].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      });
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    });

    return unsubscribe;
  }, [profile]);

  const updateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const orderRef = doc(db, 'orders', orderId);
      const updateData: any = { status: newStatus, updatedAt: new Date().toISOString() };
      
      if (newStatus === 'accepted' && profile) {
        updateData.proId = profile.uid;
        updateData.proName = profile.displayName;
      }

      await updateDoc(orderRef, updateData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-stone-900">Welcome back, {profile?.displayName}</h1>
        <p className="text-stone-500">Manage your missions and track progress.</p>
      </header>

      <div className="grid grid-cols-1 gap-6">
        <AnimatePresence mode="popLayout">
          {orders.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-white border border-stone-200 rounded-3xl p-12 text-center"
            >
              <div className="w-16 h-16 bg-stone-100 text-stone-400 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-stone-900">No missions yet</h3>
              <p className="text-stone-500 mt-2">
                {profile?.role === 'client' 
                  ? "Order your first service to get started." 
                  : "Wait for new mission requests to appear here."}
              </p>
            </motion.div>
          ) : (
            orders.map((order) => (
              <motion.div
                key={order.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col md:flex-row justify-between gap-6">
                  <div className="space-y-4 flex-grow">
                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        order.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                        order.status === 'accepted' ? 'bg-blue-100 text-blue-700' :
                        order.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                        order.status === 'paid' ? 'bg-purple-100 text-purple-700' :
                        'bg-stone-100 text-stone-700'
                      }`}>
                        {order.status}
                      </span>
                      <span className="text-stone-400 text-sm">
                        {format(new Date(order.createdAt), 'MMM d, h:mm a')}
                      </span>
                    </div>
                    
                    <h3 className="text-xl font-bold text-stone-900">{order.missionDescription}</h3>
                    
                    <div className="flex flex-wrap gap-4 text-sm text-stone-600">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-stone-400" />
                        {order.location.address}
                      </div>
                      <div className="flex items-center gap-1.5 font-bold text-stone-900">
                        <CreditCard className="w-4 h-4 text-stone-400" />
                        {order.price}€
                      </div>
                    </div>

                    <div className="pt-4 border-t border-stone-100 flex items-center gap-3">
                      <div className="w-10 h-10 bg-stone-100 rounded-full flex items-center justify-center text-stone-500 font-bold">
                        {(profile?.role === 'client' ? order.proName : order.clientName)?.[0] || '?'}
                      </div>
                      <div>
                        <div className="text-xs text-stone-400 font-bold uppercase tracking-wider">
                          {profile?.role === 'client' ? 'Professional' : 'Client'}
                        </div>
                        <div className="text-sm font-bold text-stone-900">
                          {profile?.role === 'client' ? (order.proName || 'Pending assignment...') : order.clientName}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-row md:flex-col gap-2 justify-end min-w-[140px]">
                    {order.status !== 'pending' && (
                      <button
                        onClick={() => setActiveChat(order.id)}
                        className="flex-1 bg-stone-100 text-stone-600 px-4 py-2 rounded-xl font-bold text-sm hover:bg-stone-200 transition-colors flex items-center justify-center gap-2"
                      >
                        <MessageSquare className="w-4 h-4" /> Chat
                      </button>
                    )}

                    {profile?.role === 'pro' && order.status === 'pending' && (
                      <>
                        <button
                          onClick={() => updateOrderStatus(order.id, 'accepted')}
                          className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Accept
                        </button>
                        <button
                          onClick={() => updateOrderStatus(order.id, 'rejected')}
                          className="flex-1 bg-white border border-stone-200 text-stone-600 px-4 py-2 rounded-xl font-bold text-sm hover:bg-stone-50 transition-colors flex items-center justify-center gap-2"
                        >
                          <XCircle className="w-4 h-4" /> Refuse
                        </button>
                      </>
                    )}

                    {profile?.role === 'pro' && order.status === 'accepted' && (
                      <>
                        {!order.isEnRoute ? (
                          <button
                            onClick={() => handleOnMyWay(order)}
                            className="w-full bg-amber-500 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-amber-400 transition-colors flex items-center justify-center gap-2"
                          >
                            <Navigation className="w-4 h-4" /> On My Way
                          </button>
                        ) : (
                          <div className="w-full bg-amber-50 text-amber-600 px-4 py-2 rounded-xl font-bold text-sm flex items-center justify-center gap-2">
                            <Navigation className="w-4 h-4 animate-pulse" /> En Route
                          </div>
                        )}
                        <button
                          onClick={() => updateOrderStatus(order.id, 'completed')}
                          className="w-full bg-stone-900 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-stone-800 transition-colors flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Mark Completed
                        </button>
                      </>
                    )}

                    {profile?.role === 'client' && order.status === 'completed' && (
                      <button
                        onClick={() => updateOrderStatus(order.id, 'paid')}
                        className="w-full bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2"
                      >
                        <CreditCard className="w-4 h-4" /> Pay Now
                      </button>
                    )}

                    {profile?.role === 'client' && order.status === 'paid' && (
                      <button
                        onClick={() => setReviewingOrder({ id: order.id, proId: order.proId! })}
                        className="w-full bg-amber-500 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-amber-400 transition-colors flex items-center justify-center gap-2"
                      >
                        <Star className="w-4 h-4" /> Rate Pro
                      </button>
                    )}

                    {order.status === 'paid' && profile?.role === 'pro' && (
                      <div className="flex items-center justify-center gap-2 text-emerald-600 font-bold text-sm bg-emerald-50 px-4 py-2 rounded-xl">
                        <CheckCircle2 className="w-4 h-4" /> Mission Paid
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {profile?.role === 'pro' && reviews.length > 0 && (
        <section className="mt-12">
          <h2 className="text-2xl font-bold text-stone-900 mb-6">Recent Reviews</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reviews.map((review) => (
              <div key={review.id} className="bg-white border border-stone-200 rounded-3xl p-6 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-bold text-stone-900">{review.clientName}</div>
                    <div className="flex text-amber-400 mt-1">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-current' : ''}`} />
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-stone-400">{format(new Date(review.createdAt), 'MMM d, yyyy')}</span>
                </div>
                <p className="text-stone-600 text-sm italic">"{review.comment}"</p>
                
                {review.proResponse ? (
                  <div className="bg-stone-50 p-4 rounded-2xl border-l-4 border-emerald-500">
                    <div className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">Your Response</div>
                    <p className="text-stone-700 text-sm">{review.proResponse}</p>
                  </div>
                ) : (
                  respondingToReview === review.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={responseMsg}
                        onChange={(e) => setResponseMsg(e.target.value)}
                        placeholder="Write a private response..."
                        className="w-full p-3 rounded-xl border border-stone-200 text-sm outline-none focus:border-emerald-500"
                      />
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleRespondToReview(review.id)}
                          className="bg-stone-900 text-white px-4 py-1.5 rounded-lg text-xs font-bold"
                        >
                          Send
                        </button>
                        <button 
                          onClick={() => setRespondingToReview(null)}
                          className="text-stone-400 text-xs font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button 
                      onClick={() => setRespondingToReview(review.id)}
                      className="flex items-center gap-1.5 text-xs font-bold text-stone-400 hover:text-stone-900 transition-colors"
                    >
                      <Reply className="w-3.5 h-3.5" /> Respond Privately
                    </button>
                  )
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <AnimatePresence>
        {activeChat && (
          <Chat orderId={activeChat} onClose={() => setActiveChat(null)} />
        )}
        {reviewingOrder && (
          <ReviewModal 
            orderId={reviewingOrder.id} 
            proId={reviewingOrder.proId} 
            onClose={() => setReviewingOrder(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}
