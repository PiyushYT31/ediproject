import React, { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import {
  ShoppingCart,
  Wrench,
  Store,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { createJob, createOrderDocument } from "../lib/firestore";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { useLocation } from "../context/LocationContext";
import { JobStatus, OrderStatus, UserRole } from "../types";
import UPIPaymentModal from "./UPIPaymentModal";

interface CartPanelProps {
  defaultWorkerId?: string;
  compact?: boolean;
  onBooked?: () => void;
}

export default function CartPanel({
  defaultWorkerId = "pune_w_001",
  compact = false,
  onBooked,
}: CartPanelProps) {
  const {
    serviceCart,
    shopCart,
    updateServiceQty,
    updateShopPartQty,
    clearCart,
    serviceTotal,
    shopTotal,
    combinedTotal,
    totalCartCount,
  } = useApp();
  const { user, role } = useAuth();
  const { location } = useLocation();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [checkoutOrderId, setCheckoutOrderId] = useState("cart_order");
  const [checkoutDone, setCheckoutDone] = useState(false);
  const [pendingOrderIds, setPendingOrderIds] = useState<string[]>([]);
  const [submittedCartKey, setSubmittedCartKey] = useState<string | null>(null);

  const currentCartKey = JSON.stringify({
    s: serviceCart.map((i) => `${i.id}:${i.quantity}`),
    p: shopCart.map((i) => `${i.productId}:${i.quantity}`),
  });

  const handleCheckout = async () => {
    if (totalCartCount === 0) return;
    if (!user) {
      setErrorMsg("Please sign in first to book.");
      return;
    }
    if (serviceCart.length > 0 && role !== UserRole.CONSUMER) {
      setErrorMsg("Switch to Customer mode in Profile to book services.");
      return;
    }

    // Reuse already-created pending docs if user closed UPI modal without paying and retried unchanged cart
    if (submittedCartKey === currentCartKey) {
      setPaymentModalOpen(true);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    const now = Date.now();
    let activeRefId = `ws_${now}`;
    const createdOrders: string[] = [];

    try {
      if (serviceCart.length > 0) {
        const summaryText = serviceCart
          .map((item) => `${item.title} (${item.variantName}) x${item.quantity}`)
          .join(", ");

        const jobResult = await createJob({
          consumerId: user.uid,
          workerId: defaultWorkerId === user.uid ? "pune_w_001" : defaultWorkerId,
          status: JobStatus.PENDING,
          category: serviceCart[0].category || "Plumber",
          description: summaryText,
          location: {
            latitude: location.latitude,
            longitude: location.longitude,
            address: location.address || "Pune, Maharashtra",
            city: location.city || "Pune",
            state: location.state || "Maharashtra",
          },
          quotedPrice: serviceTotal,
        });

        if (!jobResult.ok) {
          setErrorMsg(jobResult.error || "Could not create service booking.");
          return;
        }
        if (jobResult.data) {
          activeRefId = jobResult.data;
        }
      }

      for (const part of shopCart) {
        const orderResult = await createOrderDocument({
          consumerId: user.uid,
          artisanId: part.artisanId || "pune_v_001",
          productId: part.productId,
          productTitle: part.title,
          productImage: part.imageUrl,
          quantity: part.quantity,
          totalPrice: part.price * part.quantity,
          status: OrderStatus.PENDING,
          shippingAddress: location.address || "Pune, Maharashtra",
        });

        if (!orderResult.ok) {
          setErrorMsg(orderResult.error || "Could not place local shop order.");
          return;
        }
        if (orderResult.data) {
          createdOrders.push(orderResult.data);
          if (serviceCart.length === 0) {
            activeRefId = orderResult.data;
          }
        }
      }

      setCheckoutOrderId(activeRefId);
      setPendingOrderIds(createdOrders);
      setSubmittedCartKey(currentCartKey);
      setPaymentModalOpen(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaymentSuccess = async () => {
    setPaymentModalOpen(false);
    await Promise.allSettled(
      pendingOrderIds.map((oid) =>
        updateDoc(doc(db, "orders", oid), { status: OrderStatus.CONFIRMED })
      )
    );
    setPendingOrderIds([]);
    setSubmittedCartKey(null);
    clearCart();
    setCheckoutDone(true);
    setTimeout(() => {
      setCheckoutDone(false);
      onBooked?.();
    }, 1800);
  };

  return (
    <>
      <div className="flex flex-col h-full bg-[#FFFFFF] dark:bg-slate-900">
        {/* Section Body */}
        <div className={compact ? "space-y-4" : "flex-1 overflow-y-auto p-5 space-y-5"}>
          {checkoutDone ? (
            <div className="py-10 text-center space-y-2.5">
              <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Booking confirmed!
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Check Jobs tab for live updates.
              </p>
            </div>
          ) : totalCartCount === 0 ? (
            <div className="py-10 text-center space-y-2.5">
              <div className="w-12 h-12 bg-[#F5F5F5] dark:bg-slate-800 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
                <ShoppingCart className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                No items in your cart
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[220px] mx-auto">
                Tap Add on any service or local shop part.
              </p>
            </div>
          ) : (
            <>
              {/* Header Strip when compact */}
              {compact && (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    Cart ({totalCartCount})
                  </span>
                  <button
                    onClick={clearCart}
                    className="text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear
                  </button>
                </div>
              )}

              {/* 1. SERVICE CHARGES */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-[#6E42E5]/10 dark:bg-violet-950 text-[#6E42E5] dark:text-violet-400 flex items-center justify-center">
                      <Wrench className="w-3 h-3" />
                    </span>
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Service Charges
                    </h4>
                  </div>
                  <span className="text-xs font-extrabold text-[#6E42E5] dark:text-violet-400">
                    ₹{serviceTotal}
                  </span>
                </div>

                {serviceCart.length === 0 ? (
                  <div className="p-3 rounded-xl border border-dashed border-[#E5E7EB] dark:border-slate-700 bg-[#F5F5F5]/60 dark:bg-slate-800/50 text-[11px] text-slate-500 dark:text-slate-400 text-center">
                    No service added
                  </div>
                ) : (
                  <div className="space-y-2">
                    {serviceCart.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-2xl border border-[#E5E7EB] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-800/60 flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.variantName}
                            {item.partOption === "own" && item.serviceType === "install"
                              ? " • Own part"
                              : ""}
                          </p>
                          <p className="text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">
                            ₹{item.price * item.quantity}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 bg-[#6E42E5]/10 dark:bg-violet-950 border border-[#6E42E5]/30 dark:border-violet-700 rounded-xl px-1 py-0.5 shrink-0">
                          <button
                            onClick={() => updateServiceQty(item.id, -1)}
                            className="w-6 h-6 rounded-lg bg-[#FFFFFF] dark:bg-slate-900 text-[#6E42E5] dark:text-violet-400 flex items-center justify-center hover:bg-[#6E42E5] hover:text-white transition-colors cursor-pointer"
                            aria-label="Decrease service quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white w-4 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateServiceQty(item.id, 1)}
                            className="w-6 h-6 rounded-lg bg-[#FFFFFF] dark:bg-slate-900 text-[#6E42E5] dark:text-violet-400 flex items-center justify-center hover:bg-[#6E42E5] hover:text-white transition-colors cursor-pointer"
                            aria-label="Increase service quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 2. LOCAL SHOP PARTS */}
              <section className="space-y-2.5 pt-2 border-t border-[#E5E7EB] dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                      <Store className="w-3 h-3" />
                    </span>
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Local Shop Parts
                    </h4>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                    ₹{shopTotal}
                  </span>
                </div>

                {shopCart.length === 0 ? (
                  <div className="p-3 rounded-xl border border-dashed border-[#E5E7EB] dark:border-slate-700 bg-[#F5F5F5]/60 dark:bg-slate-800/50 text-[11px] text-slate-500 dark:text-slate-400 text-center">
                    No shop parts added
                  </div>
                ) : (
                  <div className="space-y-2">
                    {shopCart.map((part) => (
                      <div
                        key={part.productId}
                        className="p-3 rounded-2xl border border-[#E5E7EB] dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-800/60 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <img
                            src={part.imageUrl}
                            alt={part.title}
                            className="w-10 h-10 rounded-xl object-cover border border-[#E5E7EB] dark:border-slate-700 shrink-0 bg-[#F5F5F5] dark:bg-slate-800"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                              {part.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {part.shopName || "Local shop"}
                            </p>
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">
                              ₹{part.price * part.quantity}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 rounded-xl px-1 py-0.5 shrink-0">
                          <button
                            onClick={() => updateShopPartQty(part.productId, -1)}
                            className="w-6 h-6 rounded-lg bg-[#FFFFFF] dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                            aria-label="Decrease part quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white w-4 text-center">
                            {part.quantity}
                          </span>
                          <button
                            onClick={() => updateShopPartQty(part.productId, 1)}
                            className="w-6 h-6 rounded-lg bg-[#FFFFFF] dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                            aria-label="Increase part quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        {/* Totals & Book Footer */}
        {totalCartCount > 0 && !checkoutDone && (
          <div
            className={
              compact
                ? "pt-4 mt-4 border-t border-[#E5E7EB] dark:border-slate-700 space-y-3"
                : "p-5 border-t border-[#E5E7EB] dark:border-slate-800 bg-[#F5F5F5] dark:bg-slate-950/60 space-y-3"
            }
          >
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-400 font-medium">
                <span>Service charges</span>
                <span>₹{serviceTotal}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400 font-medium">
                <span>Local shop parts</span>
                <span>₹{shopTotal}</span>
              </div>
              <div className="pt-2 border-t border-[#E5E7EB] dark:border-slate-700 flex justify-between items-center text-sm font-extrabold text-slate-900 dark:text-white">
                <span>Total to pay</span>
                <span className="text-base text-[#6E42E5] dark:text-violet-400">₹{combinedTotal}</span>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              onClick={handleCheckout}
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-[#6E42E5] hover:bg-[#5B32CF] disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>
                {isSubmitting ? "Placing booking..." : `Book & pay ₹${combinedTotal}`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Pay safe via UPI or cash after work
            </p>
          </div>
        )}
      </div>

      <UPIPaymentModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        payeeName="WorkSphere Services & Shop"
        amount={combinedTotal}
        jobId={checkoutOrderId}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </>
  );
}
