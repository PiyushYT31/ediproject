import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Star,
  Clock,
  ShieldCheck,
  ShoppingCart,
  Wrench,
  CheckCircle2,
} from "lucide-react";
import { ServiceItem, WorkerProfile } from "../types";
import {
  CATEGORY_META,
  CATEGORY_SUB_CATEGORIES,
  fetchCategoryServices,
  getCategoryServicesLocal,
  toAssetSlug,
} from "../data/serviceCatalog";
import { useApp } from "../context/AppContext";
import VariantPickerModal from "./VariantPickerModal";
import CartPanel from "./CartPanel";
import WorkerCard from "./WorkerCard";
import ServiceImage from "./ServiceImage";

interface CategoryPageProps {
  categoryId: string;
  workers: WorkerProfile[];
  searchQuery?: string;
  onBack: () => void;
  onSelectWorker: (worker: WorkerProfile) => void;
}

export default function CategoryPage({
  categoryId,
  workers,
  searchQuery = "",
  onBack,
  onSelectWorker,
}: CategoryPageProps) {
  const { serviceCart, totalCartCount, combinedTotal, setIsCartOpen } = useApp();

  const meta = CATEGORY_META[categoryId] || {
    id: categoryId,
    title: categoryId,
    tagline: "Quick home & local service",
    rating: 4.8,
    bookingsCount: "500+ bookings",
  };
  const subCategories = CATEGORY_SUB_CATEGORIES[categoryId] || [];

  const [services, setServices] = useState<ServiceItem[]>(() =>
    getCategoryServicesLocal(categoryId)
  );
  const [activeSubCat, setActiveSubCat] = useState<string>(
    subCategories[0]?.id || ""
  );
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(
    null
  );

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  // Load services for the active category (local instant + Firestore sync)
  useEffect(() => {
    let cancelled = false;
    setServices(getCategoryServicesLocal(categoryId));
    setActiveSubCat(CATEGORY_SUB_CATEGORIES[categoryId]?.[0]?.id || "");
    setSelectedService(null);

    fetchCategoryServices(categoryId).then((loaded) => {
      if (!cancelled) {
        setServices(loaded);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [categoryId]);

  const jumpToSubCategory = (subCatId: string) => {
    setActiveSubCat(subCatId);
    const el = sectionRefs.current[subCatId];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const getServiceCartCount = (serviceId: string) => {
    return serviceCart
      .filter((i) => i.serviceId === serviceId)
      .reduce((sum, i) => sum + i.quantity, 0);
  };

  const defaultWorkerId = workers[0]?.uid || "pune_w_001";

  return (
    <div className="bg-[#FFFFFF] dark:bg-slate-900 rounded-3xl lg:rounded-none lg:bg-transparent dark:lg:bg-transparent p-3 sm:p-4 lg:p-0 space-y-5">
      {/* MOBILE HEADER (<1024px) */}
      <div className="lg:hidden bg-[#FFFFFF] dark:bg-slate-900 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-[#F5F5F5] dark:bg-slate-800 hover:bg-[#E5E7EB] dark:hover:bg-slate-700 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All services
          </button>

          <div className="inline-flex items-center gap-1 bg-[#F5F5F5] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 px-2.5 py-1 rounded-xl">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
              {meta.rating}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              ({meta.bookingsCount})
            </span>
          </div>
        </div>

        <div>
          <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
            {meta.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{meta.tagline}</p>
        </div>
      </div>

      {/* MOBILE HORIZONTAL SUB-CATEGORY PILLS (<1024px) */}
      {subCategories.length > 0 && (
        <div className="lg:hidden sticky top-[57px] z-20 -mx-1 px-1 py-2 bg-[#FFFFFF]/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-[#E5E7EB] dark:border-slate-800">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {subCategories.map((sub) => {
              const isActive = activeSubCat === sub.id;
              return (
                <button
                  key={sub.id}
                  onClick={() => jumpToSubCategory(sub.id)}
                  className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#6E42E5] text-white border-[#6E42E5]"
                      : "bg-[#F5F5F5] dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-[#E5E7EB] dark:border-slate-700 hover:border-[#6E42E5]"
                  }`}
                >
                  <span>{sub.icon}</span>
                  <span>{sub.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3-COLUMN URBAN COMPANY DESKTOP LAYOUT (20% / 50% / 30%) */}
      <div className="flex flex-col lg:flex-row lg:items-start gap-6">
        {/* LEFT STICKY COLUMN (20%) - Desktop only */}
        <aside className="hidden lg:block lg:w-[20%] lg:sticky lg:top-20 space-y-4">
          <div className="bg-[#FFFFFF] dark:bg-slate-900 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-4">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-[#F5F5F5] dark:bg-slate-800 hover:bg-[#E5E7EB] dark:hover:bg-slate-700 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All services
            </button>

            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                {meta.title}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{meta.tagline}</p>

              <div className="flex items-center gap-1.5 mt-3">
                <span className="inline-flex items-center gap-1 bg-[#F5F5F5] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 px-2 py-1 rounded-lg text-xs font-extrabold text-slate-900 dark:text-white">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  {meta.rating}
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {meta.bookingsCount}
                </span>
              </div>
            </div>

            {subCategories.length > 0 && (
              <div className="pt-3 border-t border-[#E5E7EB] dark:border-slate-800 space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
                  Pick type
                </p>
                {subCategories.map((sub) => {
                  const isActive = activeSubCat === sub.id;
                  return (
                    <button
                      key={sub.id}
                      onClick={() => jumpToSubCategory(sub.id)}
                      className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-left text-xs font-bold border transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#6E42E5]/10 dark:bg-violet-950/60 text-[#6E42E5] dark:text-violet-300 border-[#6E42E5] dark:border-violet-500"
                          : "bg-[#FFFFFF] dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-transparent hover:bg-[#F5F5F5] dark:hover:bg-slate-800"
                      }`}
                    >
                      <span className="text-base leading-none">{sub.icon}</span>
                      <span className="truncate">{sub.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER COLUMN (50% on desktop, 100% on mobile) */}
        <div className="w-full lg:w-[50%] space-y-6">
          {subCategories.map((sub) => {
            const q = searchQuery.trim().toLowerCase();
            const groupServices = services.filter((s) => {
              if (s.subCategory !== sub.id) return false;
              if (!q) return true;
              return (
                s.title.toLowerCase().includes(q) ||
                s.subCategory.toLowerCase().includes(q) ||
                s.variants.some((v) => v.name.toLowerCase().includes(q))
              );
            });
            if (groupServices.length === 0) return null;

            return (
              <section
                key={sub.id}
                ref={(el) => {
                  sectionRefs.current[sub.id] = el;
                }}
                className="scroll-mt-28 bg-[#FFFFFF] dark:bg-slate-900 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-slate-800 pb-3">
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{sub.icon}</span>
                    <span>{sub.label}</span>
                  </h2>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {groupServices.length}{" "}
                    {groupServices.length === 1 ? "service" : "services"}
                  </span>
                </div>

                <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                  {groupServices.map((service) => {
                    const inCartQty = getServiceCartCount(service.id);
                    const isInstall = service.serviceType === "install";
                    const bullets =
                      service.bullets && service.bullets.length > 0
                        ? service.bullets.slice(0, 2)
                        : [
                            isInstall
                              ? "Clean tool fit & check"
                              : "Quick fault fix",
                            "Pay after work",
                          ];

                    return (
                      <div
                        key={service.id}
                        className="py-5 first:pt-1 last:pb-1 flex items-start justify-between gap-4"
                      >
                        {/* Left Info */}
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                isInstall
                                  ? "bg-[#6E42E5]/10 dark:bg-violet-950 text-[#6E42E5] dark:text-violet-300"
                                  : "bg-[#F5F5F5] dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                              }`}
                            >
                              {isInstall ? "Install / New work" : "Repair"}
                            </span>
                            {inCartQty > 0 && (
                              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                                {inCartQty} in cart
                              </span>
                            )}
                          </div>

                          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                            {service.title}
                          </h3>

                          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-medium">
                            <span className="flex items-center gap-1 text-slate-900 dark:text-slate-100 font-bold">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                              {service.rating} ({service.reviewCount})
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              {service.duration}
                            </span>
                          </div>

                          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                            Starts at ₹{service.startsAt}
                          </p>

                          <ul className="space-y-1 pt-1">
                            {bullets.map((b, idx) => (
                              <li
                                key={idx}
                                className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5"
                              >
                                <span className="w-1 h-1 rounded-full bg-slate-400 shrink-0" />
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Right 1:1 Square Image + Floating White Add Button */}
                        <div className="relative w-28 sm:w-32 shrink-0 pb-3">
                          <ServiceImage
                            category={service.category}
                            subCategory={service.subCategory}
                            slug={toAssetSlug(service.title)}
                            imageUrl={service.imageUrl}
                            alt={service.title}
                            size="md"
                            className="w-28 h-28 sm:w-32 sm:h-32"
                          />

                          <button
                            onClick={() => setSelectedService(service)}
                            className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1.5 rounded-xl bg-[#FFFFFF] dark:bg-slate-900 border border-[#6E42E5] dark:border-violet-500 text-[#6E42E5] dark:text-violet-300 hover:bg-[#6E42E5] hover:text-white font-extrabold text-[11px] shadow-md transition-all cursor-pointer"
                          >
                            Add ({service.variants.length} options)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* Nearby Verified Workers Section */}
          {workers.length > 0 && (
            <section className="bg-[#FFFFFF] dark:bg-slate-900 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-[#6E42E5] dark:text-violet-400" />
                    Nearby {meta.title}s
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Or book a worker directly
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {workers.length} nearby
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {workers.map((worker) => (
                  <WorkerCard
                    key={worker.uid}
                    worker={worker}
                    onClick={() => onSelectWorker(worker)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT STICKY COLUMN (30%) - Desktop only */}
        <aside className="hidden lg:block lg:w-[30%] lg:sticky lg:top-20 space-y-4">
          {/* Live Cart Box */}
          <div className="bg-[#FFFFFF] dark:bg-slate-900 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 p-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E5E7EB] dark:border-slate-800">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-[#6E42E5] dark:text-violet-400" />
                Your Cart
              </h2>
              {totalCartCount > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#6E42E5]/10 dark:bg-violet-950 text-[#6E42E5] dark:text-violet-300">
                  {totalCartCount} {totalCartCount === 1 ? "item" : "items"}
                </span>
              )}
            </div>

            <CartPanel compact defaultWorkerId={defaultWorkerId} />
          </div>

          {/* WorkSphere Promise Box */}
          <div className="bg-[#F5F5F5] dark:bg-slate-900/90 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#6E42E5]/10 dark:bg-violet-950 text-[#6E42E5] dark:text-violet-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  WorkSphere Promise
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Safe & trusted local work
                </p>
              </div>
            </div>

            <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#6E42E5] dark:text-violet-400 shrink-0" />
                <span>Verified local workers</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#6E42E5] dark:text-violet-400 shrink-0" />
                <span>Clear rates before work starts</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#6E42E5] dark:text-violet-400 shrink-0" />
                <span>30-day work cover included</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {/* MOBILE STICKY BOTTOM CART BAR (<1024px) */}
      {totalCartCount > 0 && (
        <div className="lg:hidden sticky bottom-20 z-30">
          <div className="bg-[#FFFFFF] dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl px-4 py-3 shadow-xl border border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                {totalCartCount} {totalCartCount === 1 ? "item" : "items"} in cart
              </p>
              <p className="text-base font-extrabold text-slate-900 dark:text-white">
                Total ₹{combinedTotal}
              </p>
            </div>
            <button
              onClick={() => setIsCartOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-[#6E42E5] hover:bg-[#5B32CF] text-white font-extrabold text-xs flex items-center gap-2 transition-all cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              View cart
            </button>
          </div>
        </div>
      )}

      {/* Variant Picker & Local Shop Modal */}
      <VariantPickerModal
        service={selectedService}
        onClose={() => setSelectedService(null)}
      />
    </div>
  );
}
