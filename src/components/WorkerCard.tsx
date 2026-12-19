import React from "react";
import { motion } from "motion/react";
import { Star, MapPin, CheckCircle, Heart, ShieldCheck, ArrowRight } from "lucide-react";
import { WorkerProfile } from "../types";
import { cn } from "../lib/utils";
import { useI18n } from "../lib/i18n";
import { useApp } from "../context/AppContext";

interface WorkerCardProps {
  key?: string | number;
  worker: WorkerProfile;
  distance?: number;
  onClick?: () => void;
}

function getTradeGradient(category?: string) {
  switch (category?.toLowerCase()) {
    case "plumber":
      return "from-blue-600 to-cyan-600";
    case "electrician":
      return "from-amber-500 to-orange-600";
    case "carpenter":
      return "from-amber-700 to-amber-900";
    case "mason":
      return "from-slate-600 to-stone-700";
    case "painter":
      return "from-purple-600 to-pink-600";
    case "welder":
      return "from-red-600 to-slate-800";
    case "gardener":
      return "from-emerald-600 to-teal-700";
    case "mechanic":
      return "from-indigo-600 to-blue-700";
    default:
      return "from-indigo-600 to-violet-700";
  }
}

function getInitials(name?: string): string {
  if (!name) return "W";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function WorkerCard({ worker, distance, onClick }: WorkerCardProps) {
  const { t } = useI18n();
  const { isFavorite, toggleFavorite } = useApp();
  const favorited = isFavorite(worker.uid);

  return (
    <motion.div
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className="group relative bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-500/40 dark:hover:border-violet-500/50 rounded-2xl p-4 cursor-pointer hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-200"
    >
      <div className="flex gap-4 items-start">
        {/* Worker Initials Avatar with Online Status */}
        <div className="relative shrink-0">
          <div
            className={cn(
              "w-16 h-16 rounded-2xl bg-gradient-to-br flex items-center justify-center text-white font-black text-xl shadow-xs border border-white/20 select-none",
              getTradeGradient(worker.category)
            )}
          >
            {getInitials(worker.displayName)}
          </div>
          {worker.isAvailable !== false ? (
            <span
              title="Free now"
              className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full shadow-xs"
            />
          ) : (
            <span
              title="Busy now"
              className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-amber-400 border-2 border-white dark:border-slate-900 rounded-full shadow-xs"
            />
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-violet-400 transition-colors truncate">
                {worker.displayName}
              </h3>
              {worker.aadhaarVerified && (
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" title="ID verified" />
              )}
            </div>

            {/* Favorite button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(worker.uid);
              }}
              className="p-1 text-slate-300 dark:text-slate-600 hover:text-rose-500 transition-colors"
              title={favorited ? "Remove saved" : "Save worker"}
            >
              <Heart
                className={cn("w-4 h-4 transition-all", favorited && "fill-rose-500 text-rose-500 scale-110")}
              />
            </button>
          </div>

          {/* Profession & Rating */}
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs font-semibold text-indigo-700 dark:text-violet-300 bg-indigo-50 dark:bg-violet-950 px-2 py-0.5 rounded-md">
              {t(worker.category) || worker.category}
            </span>
            <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-md text-xs font-bold">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span>{(worker.rating || 5.0).toFixed(1)}</span>
              {worker.reviewsCount ? (
                <span className="text-slate-400 font-normal">({worker.reviewsCount})</span>
              ) : null}
            </div>
          </div>

          {/* Meta Badges */}
          <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">
                {typeof distance === "number"
                  ? `${distance.toFixed(1)} ${t("km") || "km"}`
                  : worker.location?.city || "Nearby"}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>{worker.totalJobs || 0} {t("jobsCount") || "jobs done"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Info & Quick Action */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-baseline gap-1">
          <span className="text-xs text-slate-400 font-medium">Starts at</span>
          <span className="text-base font-extrabold text-slate-900 dark:text-white">
            ₹{worker.basePrice || worker.hourlyFee || 299}
          </span>
          <span className="text-[11px] text-slate-400">/hr</span>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-violet-400 group-hover:translate-x-0.5 transition-transform">
          View & book <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </motion.div>
  );
}
