import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, 
  Trash2, 
  Package, 
  Image as ImageIcon, 
  ArrowRight,
  TrendingUp,
  ShoppingBag,
  IndianRupee,
  Clock,
  Upload,
  Loader2,
  CheckCircle2,
  Truck,
  Palette,
  X
} from "lucide-react";
import { useI18n } from "../lib/i18n";
import { db, auth, storage, handleFirestoreError, OperationType } from "../firebase";
import { collection, query, where, doc, setDoc, deleteDoc, updateDoc, orderBy } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useCollection } from "react-firebase-hooks/firestore";
import { Product, Order, OrderStatus } from "../types";

export default function ArtisanPortal() {
  const { t } = useI18n();
  const [isAdding, setIsAdding] = useState(false);
  const [activeTab, setActiveTab] = useState<"products" | "orders">("products");

  const [productsValue, productsLoading] = useCollection(
    auth.currentUser ? query(
      collection(db, "products"),
      where("artisanId", "==", auth.currentUser.uid),
      orderBy("createdAt", "desc")
    ) : null
  );

  const [ordersValue, ordersLoading] = useCollection(
    auth.currentUser ? query(
      collection(db, "orders"),
      where("artisanId", "==", auth.currentUser.uid),
      orderBy("createdAt", "desc")
    ) : null
  );

  const products = productsValue?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)) || [];
  const orders = ordersValue?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)) || [];

  const totalSales = orders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);

  return (
    <div className="space-y-6">
      {/* Analytics Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total sales</span>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">₹{totalSales}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Orders</span>
          <p className="text-xl font-black text-indigo-600 dark:text-violet-400 mt-1">{orders.length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Craft items</span>
          <p className="text-xl font-black text-slate-900 dark:text-white mt-1">{products.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-200/60 dark:bg-slate-800 p-1 rounded-2xl">
        <button 
          onClick={() => setActiveTab('products')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'products' ? 'bg-white dark:bg-slate-900 shadow-xs text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          My crafts ({products.length})
        </button>
        <button 
          onClick={() => setActiveTab('orders')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'orders' ? 'bg-white dark:bg-slate-900 shadow-xs text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Orders ({orders.length})
        </button>
      </div>

      {/* Products Tab */}
      {activeTab === 'products' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Your crafts</h3>
            <button 
              onClick={() => setIsAdding(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add craft
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
            {products.length === 0 && !productsLoading && (
              <div className="col-span-2 py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
                <Package className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No crafts yet</p>
                <p className="text-xs text-slate-400">Tap '+ Add craft' to list.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Orders Tab */
        <div className="space-y-3">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white px-1">Orders</h3>
          <div className="space-y-3">
            {orders.map((order) => (
              <OrderListItem key={order.id} order={order} />
            ))}
            {orders.length === 0 && !ordersLoading && (
              <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
                <ShoppingBag className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No orders yet</p>
                <p className="text-xs text-slate-400">New orders show here.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {isAdding && <AddProductModal onClose={() => setIsAdding(false)} />}
    </div>
  );
}

function ProductCard({ product }: { key?: string | number; product: Product }) {
  const handleDelete = async () => {
    if (window.confirm('Delete this craft?')) {
      await deleteDoc(doc(db, "products", product.id));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs hover:shadow-md transition-all group flex flex-col justify-between">
      <div className="aspect-square bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.title} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
        ) : (
          <ImageIcon className="w-8 h-8 text-slate-300 dark:text-slate-600 absolute inset-0 m-auto" />
        )}
        <button 
          onClick={handleDelete}
          className="absolute top-2.5 right-2.5 p-1.5 bg-white/90 dark:bg-slate-900/90 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-xl transition-all shadow-xs cursor-pointer"
          title="Delete product"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/70 text-white text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs">
          {product.category}
        </span>
      </div>
      <div className="p-3.5 space-y-1">
        <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">{product.title}</h4>
        <div className="flex items-center justify-between">
          <p className="text-slate-900 dark:text-white font-extrabold text-sm">₹{product.price}</p>
          <span className="text-[11px] text-slate-400 font-medium">Stock: {product.stock}</span>
        </div>
      </div>
    </div>
  );
}

function OrderListItem({ order }: { key?: string | number; order: Order }) {
  const [updating, setUpdating] = useState(false);

  const statusColors: Record<OrderStatus, string> = {
    [OrderStatus.PENDING]: 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    [OrderStatus.CONFIRMED]: 'bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    [OrderStatus.SHIPPED]: 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    [OrderStatus.DELIVERED]: 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    [OrderStatus.CANCELLED]: 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  };

  const handleUpdateStatus = async (nextStatus: OrderStatus) => {
    setUpdating(true);
    try {
      await updateDoc(doc(db, "orders", order.id), {
        status: nextStatus,
      });
    } catch (e) {
      console.error(e);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-50 dark:bg-violet-950 text-indigo-600 dark:text-violet-400 rounded-xl flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">Order #{order.id.slice(-6).toUpperCase()}</span>
              <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${statusColors[order.status] || "bg-slate-100"}`}>
                {order.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              Qty: {order.quantity || 1} • Total: <strong className="text-slate-900 dark:text-white">₹{order.totalPrice}</strong>
            </p>
          </div>
        </div>

        <span className="text-[11px] text-slate-400">
          {new Date(order.createdAt).toLocaleDateString()}
        </span>
      </div>

      {order.shippingAddress && (
        <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700">
          <span className="font-bold text-slate-500 dark:text-slate-400">Shipping:</span> {order.shippingAddress}
        </p>
      )}

      {/* Status Transition Actions for Artisan */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
        {order.status === OrderStatus.PENDING && (
          <button
            disabled={updating}
            onClick={() => handleUpdateStatus(OrderStatus.CONFIRMED)}
            className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
          >
            Accept order
          </button>
        )}
        {order.status === OrderStatus.CONFIRMED && (
          <button
            disabled={updating}
            onClick={() => handleUpdateStatus(OrderStatus.SHIPPED)}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1 cursor-pointer"
          >
            <Truck className="w-3.5 h-3.5" /> Sent out
          </button>
        )}
        {order.status === OrderStatus.SHIPPED && (
          <button
            disabled={updating}
            onClick={() => handleUpdateStatus(OrderStatus.DELIVERED)}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Delivered
          </button>
        )}
      </div>
    </div>
  );
}

function AddProductModal({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    stock: '1',
    category: 'pottery',
    imageUrl: ''
  });

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;

    setImagePreview(URL.createObjectURL(file));
    setUploadingImage(true);
    try {
      const storageRef = ref(storage, `product-images/${auth.currentUser.uid}/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setFormData(prev => ({ ...prev, imageUrl: url }));
    } catch (err) {
      alert('Image upload failed. Please try again.');
      setImagePreview(null);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !formData.title.trim()) return;

    const docRef = doc(collection(db, "products"));
    const productData: Product = {
      id: docRef.id,
      artisanId: auth.currentUser.uid,
      title: formData.title,
      description: formData.description,
      price: Number(formData.price) || 0,
      stock: Number(formData.stock) || 1,
      category: formData.category,
      imageUrl: formData.imageUrl || `https://images.unsplash.com/photo-1590483736622-39da8af7541b?w=400&h=400&fit=crop`,
      createdAt: Date.now()
    };

    try {
      await setDoc(docRef, productData);
      onClose();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "products");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={onClose} />
      <motion.div 
        initial={{ scale: 0.95, opacity: 0, y: 15 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="relative z-10 bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl overflow-hidden shadow-2xl p-6 border border-slate-100 dark:border-slate-800"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">Add craft</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Craft name</label>
            <input
              required
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:outline-none"
              placeholder="e.g. Clay pot, Shawl"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Price (₹)</label>
              <input
                required
                type="number"
                min="0"
                value={formData.price}
                onChange={e => setFormData({ ...formData, price: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:outline-none"
                placeholder="499"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Stock left</label>
              <input
                required
                type="number"
                min="1"
                value={formData.stock}
                onChange={e => setFormData({ ...formData, stock: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:outline-none"
                placeholder="5"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Category</label>
            <select
              value={formData.category}
              onChange={e => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {['pottery', 'textiles', 'jewelry', 'woodwork', 'leather', 'sculpture', 'paintings'].map((cat) => (
                <option key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Photo Upload */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Photo</label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-32 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-400 rounded-2xl flex flex-col items-center justify-center gap-1.5 cursor-pointer relative overflow-hidden bg-slate-50 dark:bg-slate-800 transition-colors"
            >
              {imagePreview ? (
                <img src={imagePreview} alt="preview" className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <>
                  <Upload className="w-6 h-6 text-slate-400" />
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">Add craft photo</p>
                  <p className="text-[10px] text-slate-400">JPG, PNG, WEBP</p>
                </>
              )}
              {uploadingImage && (
                <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageFile}
              className="hidden"
            />
          </div>

          <button
            type="submit"
            disabled={uploadingImage}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-sm shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
          >
            {uploadingImage ? <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</> : "Publish craft"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
