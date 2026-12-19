import { motion, AnimatePresence } from "motion/react";
import { 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Package, 
  Plus, 
  Loader2, 
  IndianRupee, 
  CreditCard, 
  MapPin, 
  Calendar, 
  Star, 
  Send, 
  Banknote 
} from "lucide-react";
import { JobRequest, JobStatus, UserRole } from "../types";
import { cn } from "../lib/utils";
import React, { useState } from "react";
import { doc, updateDoc, addDoc, collection, increment } from "firebase/firestore";
import { db, auth, handleFirestoreError, OperationType } from "../firebase";
import MaterialSelector from "./MaterialSelector";
import UPIPaymentModal from "./UPIPaymentModal";
import { useI18n, TranslatedText } from "../lib/i18n";

interface JobCardProps {
  key?: string | number;
  job: JobRequest;
  workerName: string;
  userRole: UserRole;
}

export default function JobCard({ job, workerName, userRole }: JobCardProps) {
  const { t, language } = useI18n();
  const [loading, setLoading] = useState(false);
  const [showMaterialSelector, setShowMaterialSelector] = useState(false);
  const [showUPIModal, setShowUPIModal] = useState(false);

  const STATUS_CONFIG = {
    [JobStatus.PENDING]: {
      icon: Clock,
      color: "text-amber-600 dark:text-amber-300",
      bg: "bg-amber-50 dark:bg-amber-950/50 border-amber-200/60 dark:border-amber-800/60",
      label: t('Pending') || "Waiting",
    },
    [JobStatus.ACCEPTED]: {
      icon: CheckCircle2,
      color: "text-sky-600 dark:text-sky-300",
      bg: "bg-sky-50 dark:bg-sky-950/50 border-sky-200/60 dark:border-sky-800/60",
      label: t('Accepted') || "Accepted",
    },
    [JobStatus.IN_PROGRESS]: {
      icon: AlertCircle,
      color: "text-indigo-600 dark:text-indigo-300",
      bg: "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200/60 dark:border-indigo-800/60",
      label: t('In Progress') || "Work started",
    },
    [JobStatus.COMPLETED]: {
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-300",
      bg: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200/60 dark:border-emerald-800/60",
      label: t('Completed') || "Job done",
    },
    [JobStatus.CANCELLED]: {
      icon: XCircle,
      color: "text-rose-600 dark:text-rose-300",
      bg: "bg-rose-50 dark:bg-rose-950/50 border-rose-200/60 dark:border-rose-800/60",
      label: t('Cancelled') || "Cancelled",
    },
  };

  const config = STATUS_CONFIG[job.status] || STATUS_CONFIG[JobStatus.PENDING];
  const Icon = config.icon;

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const updateStatus = async (newStatus: JobStatus) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await updateDoc(doc(db, "jobs", job.id), {
        status: newStatus,
        updatedAt: Date.now(),
      });
    } catch (err: any) {
      setErrorMsg(err?.code === "permission-denied" ? "Not allowed to update this job." : "Could not update job status.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddMaterials = async (materials: { itemId: string; name: string; quantity: number; pricePerUnit: number }[]) => {
    setLoading(true);
    setErrorMsg(null);
    const materialCost = materials.reduce((sum, m) => sum + (m.pricePerUnit * m.quantity), 0);
    const newQuotedPrice = (job.quotedPrice || 0) + materialCost;

    try {
      await updateDoc(doc(db, "jobs", job.id), {
        materials: [...(job.materials || []), ...materials],
        quotedPrice: newQuotedPrice,
        updatedAt: Date.now(),
      });
    } catch (err: any) {
      setErrorMsg(err?.code === "permission-denied" ? "Not allowed to add items to this job." : "Could not save items.");
    } finally {
      setLoading(false);
    }
  };

  const isWorker = userRole === UserRole.WORKER;
  const isConsumer = userRole === UserRole.CONSUMER;

  const materialsTotal = job.materials?.reduce((sum, m) => sum + (m.pricePerUnit * m.quantity), 0) || 0;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs hover:shadow-md transition-all"
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 tracking-tight">
              {workerName}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-md">
                {t(job.category) || job.category}
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                {new Date(job.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
          <div className={cn("flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shrink-0", config.bg, config.color)}>
            <Icon className="w-3.5 h-3.5" />
            {config.label}
          </div>
        </div>

        {/* Location / Scheduled Date info if present */}
        {(job.location?.address || (job as any).scheduledDate) && (
          <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400 pt-1">
            {job.location?.address && (
              <div className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate max-w-[200px]">{job.location.address}</span>
              </div>
            )}
            {(job as any).scheduledDate && (
              <div className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  {(job as any).scheduledDate} {(job as any).scheduledTime ? `at ${(job as any).scheduledTime}` : ""}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Description */}
        <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/80 p-3.5 rounded-xl">
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic">
            "<TranslatedText text={job.description} lang={language} />"
          </p>
        </div>

        {/* Materials requested (if any) */}
        {job.materials && job.materials.length > 0 && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-1.5 text-slate-400">
              <Package className="w-3.5 h-3.5" />
              <span className="text-[10px] font-bold uppercase tracking-wider">
                {t('materialsRequested') || "Items added"}
              </span>
            </div>
            <div className="space-y-1 bg-slate-50 dark:bg-slate-800/70 p-3 rounded-xl border border-slate-100 dark:border-slate-700/80">
              {job.materials.map((m, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs py-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{m.name}</span>
                    <span className="text-slate-400">x{m.quantity}</span>
                  </div>
                  <span className="font-bold text-slate-700 dark:text-slate-300">₹{m.pricePerUnit * m.quantity}</span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300">
                <span>Items total</span>
                <span>₹{materialsTotal}</span>
              </div>
            </div>
          </div>
        )}

        {/* Total & Action Buttons */}
        {errorMsg && (
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2">
            {errorMsg}
          </p>
        )}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {t('totalQuote') || "Total bill"}
            </p>
            <div className="flex items-center text-lg font-extrabold text-slate-900 dark:text-slate-100">
              ₹{job.quotedPrice || 350}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Consumer Pay via UPI when completed */}
            {isConsumer && job.status === JobStatus.COMPLETED && (
              <button
                onClick={() => setShowUPIModal(true)}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Pay UPI
              </button>
            )}

            {/* Worker Actions */}
            {isWorker && job.status === JobStatus.PENDING && (
              <button 
                disabled={loading}
                onClick={() => updateStatus(JobStatus.ACCEPTED)}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : (t('accept') || "Accept")}
              </button>
            )}

            {isWorker && job.status === JobStatus.ACCEPTED && (
              <>
                <button 
                  onClick={() => setShowMaterialSelector(true)}
                  title="Add items"
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button 
                  disabled={loading}
                  onClick={() => updateStatus(JobStatus.IN_PROGRESS)}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : (t('startWork') || "Start work")}
                </button>
              </>
            )}

            {isWorker && job.status === JobStatus.IN_PROGRESS && (
              <button 
                disabled={loading}
                onClick={() => updateStatus(JobStatus.COMPLETED)}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : (t('markCompleted') || "Job done")}
              </button>
            )}

            {/* Consumer Cancel */}
            {isConsumer && job.status === JobStatus.PENDING && (
              <button 
                disabled={loading}
                onClick={() => updateStatus(JobStatus.CANCELLED)}
                className="px-4 py-2.5 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-xl font-bold text-xs transition-all cursor-pointer"
              >
                {t('cancel') || "Cancel"}
              </button>
            )}
          </div>
        </div>

        <AnimatePresence>
          {showMaterialSelector && (
            <MaterialSelector 
              onClose={() => setShowMaterialSelector(false)}
              onAdd={handleAddMaterials}
            />
          )}
        </AnimatePresence>
      </motion.div>

      {/* UPI Settlement Modal */}
      <UPIPaymentModal
        isOpen={showUPIModal}
        onClose={() => setShowUPIModal(false)}
        payeeName={workerName}
        amount={job.quotedPrice || 350}
        jobId={job.id}
        onPaymentSuccess={() => {
          // Can optionally update job document or receipt status
        }}
      />
    </>
  );
}
