import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Star,
  Clock,
  Plus,
  Minus,
  Check,
  Store,
  PackageCheck,
  Loader2,
  ShoppingCart,
} from "lucide-react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { Product, ServiceItem, ServiceVariant } from "../types";
import { PUNE_FALLBACK_PRODUCTS } from "../data/puneSampleData";
import { toAssetSlug } from "../data/serviceCatalog";
import { useApp } from "../context/AppContext";
import ServiceImage from "./ServiceImage";

interface VariantPickerModalProps {
  service: ServiceItem | null;
  onClose: () => void;
}

export default function VariantPickerModal({
  service,
  onClose,
}: VariantPickerModalProps) {
  const {
    serviceCart,
    shopCart,
    addServiceToCart,
    updateServiceQty,
    updateServicePartOption,
    addShopPartToCart,
    updateShopPartQty,
    totalCartCount,
    combinedTotal,
    setIsCartOpen,
  } = useApp();

  const [selectedVariant, setSelectedVariant] = useState<ServiceVariant | null>(
    null
  );
  const [partChoice, setPartChoice] = useState<"own" | "shop">("own");
  const [matchingParts, setMatchingParts] = useState<Product[]>([]);
  const [loadingParts, setLoadingParts] = useState(false);

  // Reset active variant and part option whenever service changes
  useEffect(() => {
    setPartChoice("own");
    setMatchingParts([]);
    setSelectedVariant(service?.variants?.[0] || null);
  }, [service?.id]);

  const activePartTag = selectedVariant?.partTag || service?.partTag || "";

  // Query Firestore `products` collection by selected variant's `partTag`
  useEffect(() => {
    if (
      !service ||
      service.serviceType !== "install" ||
      partChoice !== "shop" ||
      !activePartTag
    ) {
      return;
    }

    let cancelled = false;
    const fetchParts = async () => {
      setLoadingParts(true);
      try {
        const q = query(
          collection(db, "products"),
          where("partTag", "==", activePartTag)
        );
        const snap = await getDocs(q);
        const firestoreProducts = snap.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as Product)
        );

        const fallbackProducts = PUNE_FALLBACK_PRODUCTS.filter(
          (p) => p.partTag === activePartTag
        );

        const merged =
          firestoreProducts.length > 0 ? firestoreProducts : fallbackProducts;
        merged.sort((a, b) => a.price - b.price);

        if (!cancelled) {
          setMatchingParts(merged);
        }
      } catch {
        const fallbackProducts = PUNE_FALLBACK_PRODUCTS.filter(
          (p) => p.partTag === activePartTag
        ).sort((a, b) => a.price - b.price);
        if (!cancelled) {
          setMatchingParts(fallbackProducts);
        }
      } finally {
        if (!cancelled) {
          setLoadingParts(false);
        }
      }
    };

    fetchParts();
    return () => {
      cancelled = true;
    };
  }, [service, partChoice, activePartTag]);

  if (!service) return null;

  const getVariantQty = (variantId: string) => {
    const id = `${service.id}_${variantId}`;
    return serviceCart.find((i) => i.id === id)?.quantity || 0;
  };

  const getPartQty = (productId: string) => {
    return shopCart.find((i) => i.productId === productId)?.quantity || 0;
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        />

        {/* Modal / Bottom Sheet */}
        <motion.div
          initial={{ y: 48, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 48, opacity: 0 }}
          transition={{ type: "spring", damping: 28, stiffness: 320 }}
          className="relative z-10 w-full sm:max-w-lg bg-[#FFFFFF] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E5E7EB] max-h-[88vh] flex flex-col overflow-hidden"
        >
          {/* Mobile Handle */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-1">
            <div className="w-10 h-1 rounded-full bg-[#E5E7EB]" />
          </div>

          {/* Modal Header */}
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-start justify-between gap-3 bg-[#FFFFFF]">
            <div>
              <span
                className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md mb-1.5 ${
                  service.serviceType === "install"
                    ? "bg-[#6E42E5]/10 text-[#6E42E5]"
                    : "bg-[#F5F5F5] text-slate-700"
                }`}
              >
                {service.serviceType === "install" ? "Install / New work" : "Repair"}
              </span>
              <h3 className="text-lg font-extrabold text-slate-900">
                {service.title}
              </h3>
              <div className="flex items-center gap-3 text-xs text-slate-500 font-medium mt-1">
                <span className="flex items-center gap-1 text-slate-900 font-bold">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  {service.rating} ({service.reviewCount})
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {service.duration}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-[#F5F5F5] hover:bg-[#E5E7EB] text-slate-700 transition-colors cursor-pointer"
              aria-label="Close options"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-[#FFFFFF]">
            {/* Variant List */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Pick option
                </h4>
                {selectedVariant && service.serviceType === "install" && (
                  <span className="text-[11px] font-semibold text-[#6E42E5]">
                    For: {selectedVariant.name}
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                {service.variants.map((variant) => {
                  const qty = getVariantQty(variant.id);
                  const cartItemId = `${service.id}_${variant.id}`;
                  const isActiveVariant = selectedVariant?.id === variant.id;

                  return (
                    <div
                      key={variant.id}
                      onClick={() => setSelectedVariant(variant)}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        qty > 0 || isActiveVariant
                          ? "border-[#6E42E5] bg-[#6E42E5]/[0.03]"
                          : "border-[#E5E7EB] bg-[#FFFFFF] hover:bg-[#F5F5F5]/60"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <ServiceImage
                          category={service.category}
                          subCategory={service.subCategory}
                          slug={toAssetSlug(variant.name)}
                          imageUrl={service.imageUrl}
                          alt={variant.name}
                          size="sm"
                          className="w-12 h-12 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900">
                            {variant.name}
                          </p>
                          {variant.note && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {variant.note}
                            </p>
                          )}
                          <div className="flex items-center gap-2.5 mt-1.5">
                            <span className="text-sm font-extrabold text-slate-900">
                              ₹{variant.price}
                            </span>
                            {variant.duration && (
                              <span className="text-[11px] text-slate-500 font-medium">
                                • {variant.duration}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {qty > 0 ? (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1.5 bg-[#6E42E5] text-white rounded-xl px-1.5 py-1 shadow-xs"
                        >
                          <button
                            onClick={() => updateServiceQty(cartItemId, -1)}
                            className="w-6 h-6 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-extrabold w-5 text-center">
                            {qty}
                          </span>
                          <button
                            onClick={() => addServiceToCart(service, variant, partChoice)}
                            className="w-6 h-6 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedVariant(variant);
                            addServiceToCart(service, variant, partChoice);
                          }}
                          className="px-4 py-2 rounded-xl border border-[#6E42E5] bg-[#FFFFFF] hover:bg-[#6E42E5] text-[#6E42E5] hover:text-white font-extrabold text-xs transition-all cursor-pointer shrink-0 shadow-2xs"
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Install-Only Section: Need parts or material? Buy from local shop */}
            {service.serviceType === "install" && (
              <section className="pt-4 border-t border-[#E5E7EB] space-y-3">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    Need parts or material? Buy from local shop
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pick your own or add from nearby shop
                  </p>
                </div>

                {/* Two Choices */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPartChoice("own");
                      updateServicePartOption(service.id, "own");
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      partChoice === "own"
                        ? "border-[#6E42E5] bg-[#6E42E5]/[0.05]"
                        : "border-[#E5E7EB] bg-[#FFFFFF] hover:bg-[#F5F5F5]"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        partChoice === "own"
                          ? "bg-[#6E42E5] text-white"
                          : "bg-[#F5F5F5] text-slate-600"
                      }`}
                    >
                      {partChoice === "own" ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <PackageCheck className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        I already have it
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Worker charge only
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPartChoice("shop");
                      updateServicePartOption(service.id, "shop");
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      partChoice === "shop"
                        ? "border-[#6E42E5] bg-[#6E42E5]/[0.05]"
                        : "border-[#E5E7EB] bg-[#FFFFFF] hover:bg-[#F5F5F5]"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        partChoice === "shop"
                          ? "bg-[#6E42E5] text-white"
                          : "bg-[#F5F5F5] text-slate-600"
                      }`}
                    >
                      <Store className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        Buy from local shop
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Reasonable price
                      </p>
                    </div>
                  </button>
                </div>

                {/* Matching Products by selected variant's partTag */}
                {partChoice === "shop" && (
                  <div className="space-y-2.5 pt-1">
                    {loadingParts ? (
                      <div className="py-6 flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
                        <Loader2 className="w-4 h-4 animate-spin text-[#6E42E5]" />
                        Checking nearby shop stock...
                      </div>
                    ) : matchingParts.length === 0 ? (
                      <div className="p-4 rounded-2xl bg-[#F5F5F5] border border-[#E5E7EB] text-xs text-slate-600 text-center">
                        No matching parts found nearby.
                      </div>
                    ) : (
                      matchingParts.map((part) => {
                        const qty = getPartQty(part.id);
                        return (
                          <div
                            key={part.id}
                            className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                              qty > 0
                                ? "border-[#6E42E5] bg-[#6E42E5]/[0.04]"
                                : "border-[#E5E7EB] bg-[#F5F5F5]/60"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <img
                                src={part.imageUrl}
                                alt={part.title}
                                className="w-12 h-12 rounded-xl object-cover border border-[#E5E7EB] shrink-0 bg-[#FFFFFF]"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-slate-900 truncate">
                                  {part.title}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {part.shopName || "Local shop"}
                                </p>
                                <p className="text-xs font-extrabold text-[#6E42E5] mt-0.5">
                                  ₹{part.price}
                                </p>
                              </div>
                            </div>

                            {qty > 0 ? (
                              <div className="flex items-center gap-1.5 bg-[#6E42E5] text-white rounded-xl px-1.5 py-1 shadow-xs">
                                <button
                                  onClick={() => updateShopPartQty(part.id, -1)}
                                  className="w-6 h-6 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                                  aria-label="Remove part"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="text-xs font-extrabold w-5 text-center">
                                  {qty}
                                </span>
                                <button
                                  onClick={() => updateShopPartQty(part.id, 1)}
                                  className="w-6 h-6 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                                  aria-label="Add part"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => addShopPartToCart(part)}
                                className="px-3.5 py-1.5 rounded-xl border border-[#6E42E5] bg-[#FFFFFF] hover:bg-[#6E42E5] text-[#6E42E5] hover:text-white font-extrabold text-xs transition-all cursor-pointer shrink-0"
                              >
                                + Add
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Sticky Footer Cart Bar */}
          {totalCartCount > 0 && (
            <div className="px-5 py-3.5 border-t border-[#E5E7EB] bg-[#F5F5F5] flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-500">
                  {totalCartCount} {totalCartCount === 1 ? "item" : "items"} in cart
                </p>
                <p className="text-base font-extrabold text-slate-900">
                  ₹{combinedTotal}
                </p>
              </div>
              <button
                onClick={() => {
                  onClose();
                  setIsCartOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#6E42E5] hover:bg-[#5B32CF] text-white font-extrabold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                View cart
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
