import React, { useState } from "react";
import { motion } from "motion/react";
import { X, CheckCircle2, Loader2, ChevronRight, Store, Check } from "lucide-react";
import { auth, db, handleFirestoreError, OperationType } from "../firebase";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { upsertUserRoleAndProfile } from "../lib/firestore";
import { UserRole } from "../types";
import { cn } from "../lib/utils";
import LocationPicker from "./LocationPicker";
import ProfileImageUploader from "./ProfileImageUploader";
import { useI18n } from "../lib/i18n";
import { SHOPKEEPER_CATEGORIES } from "../constants";

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export default function ShopkeeperProfileSetup({ onClose, onSuccess }: Props) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const totalSteps = 3;
  const [profilePhotoURL, setProfilePhotoURL] = useState("");

  const [formData, setFormData] = useState({
    shopName: "",
    ownerName: "",
    shopCategory: "",
    shopDescription: "",
    shopAddress: "",
    state: "",
    city: "",
    latitude: 19.0760,
    longitude: 72.8777,
    landmark: "",
    pincode: "",
    openingTime: "09:00",
    closingTime: "21:00",
    weeklyOff: "Sunday",
    contactNumber: "",
    whatsappNumber: "",
    homeDelivery: false,
    pickupAvailable: true,
    cashOnDelivery: true,
    onlinePayment: true,
    shopLogoUrl: "",
    gstNumber: "",
  });

  const validateStep = (currentStep: number) => {
    if (currentStep === 1) {
      return formData.shopName && formData.ownerName && formData.shopCategory;
    }
    if (currentStep === 2) {
      return formData.state && formData.city && formData.shopAddress && formData.contactNumber;
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    setStep(prev => prev - 1);
  };

  const handleSubmit = async () => {
    if (!auth.currentUser) return;
    setLoading(true);

    try {
      const userDoc = await getDoc(doc(db, "users", auth.currentUser.uid));
      const userData = userDoc.data();

      const shopkeeperProfile: any = {
        uid: auth.currentUser.uid,
        displayName: userData?.displayName || auth.currentUser.displayName || "Shopkeeper",
        role: UserRole.VENDOR,
        photoURL: profilePhotoURL || userData?.photoURL || auth.currentUser.photoURL || "",
        shopName: formData.shopName,
        ownerName: formData.ownerName,
        shopCategory: formData.shopCategory,
        shopDescription: formData.shopDescription,
        location: {
          latitude: formData.latitude || 19.0760,
          longitude: formData.longitude || 72.8777,
          state: formData.state,
          city: formData.city,
          address: formData.shopAddress || `${formData.city}, ${formData.state}`,
        },
        landmark: formData.landmark,
        pincode: formData.pincode,
        openingTime: formData.openingTime,
        closingTime: formData.closingTime,
        weeklyOff: formData.weeklyOff,
        contactNumber: formData.contactNumber,
        whatsappNumber: formData.whatsappNumber,
        homeDelivery: formData.homeDelivery,
        pickupAvailable: formData.pickupAvailable,
        cashOnDelivery: formData.cashOnDelivery,
        onlinePayment: formData.onlinePayment,
        shopLogoUrl: formData.shopLogoUrl,
        gstNumber: formData.gstNumber,
        isPublished: true,
        aadhaarVerified: false,
        inventory: [],
        createdAt: Date.now(),
      };

      // Create vendor document
      await setDoc(doc(db, "vendors", auth.currentUser.uid), shopkeeperProfile);
      
      // Update user role
      await upsertUserRoleAndProfile(
        auth.currentUser.uid,
        {
          role: UserRole.VENDOR,
          subRole: "vendor",
          profileSetupComplete: true,
        },
        shopkeeperProfile.displayName,
        auth.currentUser.email
      );
      
      setStep(4);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `vendors/${auth.currentUser.uid}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/80 dark:bg-black/80 backdrop-blur-sm overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="w-full max-w-2xl bg-[#F5F5F0] dark:bg-slate-950 text-[#141414] dark:text-slate-100 rounded-[2.5rem] overflow-hidden shadow-2xl border border-transparent dark:border-slate-800 flex flex-col max-h-[90vh]"
      >
        <div className="bg-white dark:bg-slate-900 px-8 py-6 flex items-center justify-between border-b border-[#141414]/10 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#141414] dark:text-slate-100">Add your shop</h2>
            <p className="text-[#141414]/50 dark:text-slate-400 font-medium text-sm mt-1">Fill your shop details</p>
          </div>
          <button onClick={onClose} className="p-2 bg-[#141414]/5 dark:bg-slate-800 hover:bg-[#141414]/10 dark:hover:bg-slate-700 text-[#141414] dark:text-slate-200 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {step <= totalSteps && (
          <div className="bg-white dark:bg-slate-900 px-8 py-4 shrink-0">
            <div className="flex items-center gap-2">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex-1 h-2 rounded-full bg-[#141414]/10 dark:bg-slate-800 overflow-hidden">
                  <motion.div 
                    className="h-full bg-[#141414] dark:bg-indigo-500"
                    initial={{ width: "0%" }}
                    animate={{ width: step >= s ? "100%" : "0%" }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="p-8 overflow-y-auto flex-1">
          {step === 1 && (
            <div className="space-y-6">
              {/* Profile Photo */}
              <ProfileImageUploader
                currentPhotoURL={profilePhotoURL || auth.currentUser?.photoURL || undefined}
                onUpload={setProfilePhotoURL}
                size="md"
                label="Shop photo"
              />

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Shop name</label>
                <input
                  type="text"
                  placeholder="e.g. Ganesh Hardware"
                  value={formData.shopName}
                  onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
                  className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-bold text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Owner name</label>
                <input
                  type="text"
                  placeholder="Your name"
                  value={formData.ownerName}
                  onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                  className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-bold text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Shop type</label>
                <select
                  value={formData.shopCategory}
                  onChange={(e) => setFormData({ ...formData, shopCategory: e.target.value })}
                  className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 transition-all font-bold text-sm"
                >
                  <option value="">Pick shop type</option>
                  {SHOPKEEPER_CATEGORIES.map(cat => <option key={cat} value={cat}>{t(cat)}</option>)}
                </select>
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Items you sell</label>
                <textarea
                  placeholder="e.g. Pipes, cement, switches..."
                  value={formData.shopDescription}
                  onChange={(e) => setFormData({ ...formData, shopDescription: e.target.value })}
                  className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-medium text-sm min-h-[100px] resize-none"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-4">
                <LocationPicker 
                  onLocationChange={(locData, city) => {
                    if (typeof locData === 'object') {
                      setFormData(prev => ({
                        ...prev,
                        state: locData.state,
                        city: locData.city,
                        latitude: locData.latitude ?? prev.latitude,
                        longitude: locData.longitude ?? prev.longitude,
                        shopAddress: prev.shopAddress || locData.address || `${locData.city}, ${locData.state}`,
                      }));
                    } else {
                      setFormData(prev => ({
                        ...prev,
                        state: locData,
                        city: city || prev.city,
                      }));
                    }
                  }}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Shop address</label>
                <textarea
                  placeholder="Shop no, street, area..."
                  value={formData.shopAddress}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData(prev => ({ ...prev, shopAddress: val }));
                  }}
                  className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-medium text-sm min-h-[100px] resize-y"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Landmark (Optional)</label>
                <input
                  type="text"
                  placeholder="Near bus stop, temple..."
                  value={formData.landmark}
                  onChange={(e) => setFormData(prev => ({ ...prev, landmark: e.target.value }))}
                  className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-medium text-sm"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Pincode</label>
                  <input
                    type="text"
                    placeholder="6-digit pincode"
                    value={formData.pincode}
                    onChange={(e) => setFormData(prev => ({ ...prev, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                    className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-bold text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Mobile number</label>
                  <input
                    type="tel"
                    placeholder="10-digit number"
                    value={formData.contactNumber}
                    onChange={(e) => setFormData(prev => ({ ...prev, contactNumber: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                    className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-bold text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Open time</label>
                  <input
                    type="time"
                    value={formData.openingTime}
                    onChange={(e) => setFormData({ ...formData, openingTime: e.target.value })}
                    className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 transition-all font-bold text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Close time</label>
                  <input
                    type="time"
                    value={formData.closingTime}
                    onChange={(e) => setFormData({ ...formData, closingTime: e.target.value })}
                    className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 transition-all font-bold text-sm"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Options</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-[#141414]/10 dark:border-slate-700 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={formData.homeDelivery}
                      onChange={(e) => setFormData({ ...formData, homeDelivery: e.target.checked })}
                      className="w-5 h-5 accent-[#141414] dark:accent-indigo-500"
                    />
                    <span className="text-sm font-bold text-[#141414] dark:text-slate-200">Home delivery</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-[#141414]/10 dark:border-slate-700 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={formData.onlinePayment}
                      onChange={(e) => setFormData({ ...formData, onlinePayment: e.target.checked })}
                      className="w-5 h-5 accent-[#141414] dark:accent-indigo-500"
                    />
                    <span className="text-sm font-bold text-[#141414] dark:text-slate-200">UPI payment</span>
                  </label>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">GST number (Optional)</label>
                <input
                  type="text"
                  value={formData.gstNumber}
                  onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                  className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 transition-all font-bold text-sm uppercase"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#141414]/40 dark:text-slate-400">Shop logo link (Optional)</label>
                <input
                  type="url"
                  placeholder="Logo link"
                  value={formData.shopLogoUrl}
                  onChange={(e) => setFormData({ ...formData, shopLogoUrl: e.target.value })}
                  className="w-full px-4 py-4 bg-white dark:bg-slate-900 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-indigo-500 text-[#141414] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-medium text-sm"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-4 h-full">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center text-white shadow-xl shadow-green-500/30"
              >
                <CheckCircle2 className="w-12 h-12" />
              </motion.div>
              <div className="space-y-2">
                <h3 className="text-3xl font-bold text-[#141414] dark:text-slate-100">Shop saved!</h3>
                <p className="text-[#141414]/60 dark:text-slate-400 font-medium">Add your shop items now.</p>
              </div>
            </div>
          )}
        </div>

        {step <= totalSteps && (
          <div className="bg-white dark:bg-slate-900 px-8 py-5 flex items-center gap-4 border-t border-[#141414]/10 dark:border-slate-800 shrink-0">
            {step > 1 && (
              <button
                onClick={handleBack}
                className="px-6 py-4 rounded-xl font-bold text-[#141414]/60 dark:text-slate-300 hover:bg-[#141414]/5 dark:hover:bg-slate-800 transition-colors"
              >
                Back
              </button>
            )}
            <button
              onClick={step === totalSteps ? handleSubmit : handleNext}
              disabled={!validateStep(step) || loading}
              className="flex-1 py-4 bg-[#141414] dark:bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-[#141414]/20 dark:shadow-indigo-950/40 flex items-center justify-center gap-2 disabled:opacity-50 disabled:hover:scale-100 ml-auto"
            >
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : step === totalSteps ? (
                <>Save shop <Check className="w-5 h-5" /></>
              ) : (
                <>Next <ChevronRight className="w-5 h-5" /></>
              )}
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
