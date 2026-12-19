import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Database, CheckCircle2, XCircle, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { seedAllData } from "../scripts/seedData";

export default function SeedDataButton() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [showDetails, setShowDetails] = useState(false);

  const handleSeed = async () => {
    if (status === "loading") return;
    const confirmed = window.confirm(
      "Add sample workers, shops and crafts?"
    );
    if (!confirmed) return;

    setStatus("loading");
    setMessage("");

    const result = await seedAllData();
    setStatus(result.success ? "success" : "error");
    setMessage(result.message);
    setShowDetails(true);
  };

  return (
    <div className="space-y-3">
      <motion.button
        onClick={handleSeed}
        disabled={status === "loading"}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={`w-full flex items-center justify-center gap-3 py-4 px-6 rounded-2xl font-bold text-sm transition-all shadow-lg ${
          status === "success"
            ? "bg-green-600 text-white shadow-green-600/20"
            : status === "error"
            ? "bg-red-500 text-white shadow-red-500/20"
            : "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-indigo-600/30"
        } disabled:opacity-70`}
      >
        {status === "loading" ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Adding data…
          </>
        ) : status === "success" ? (
          <>
            <CheckCircle2 className="w-5 h-5" />
            Sample data added!
          </>
        ) : status === "error" ? (
          <>
            <XCircle className="w-5 h-5" />
            Failed — Retry
          </>
        ) : (
          <>
            <Database className="w-5 h-5" />
            Add sample data
          </>
        )}
      </motion.button>

      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className={`rounded-2xl overflow-hidden border ${
              status === "success"
                ? "bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-800/60"
                : "bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800/60"
            }`}
          >
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="w-full flex items-center justify-between px-4 py-3"
            >
              <span className={`text-xs font-bold uppercase tracking-widest ${
                status === "success" ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"
              }`}>
                {status === "success" ? "Data added" : "Error info"}
              </span>
              {showDetails ? (
                <ChevronUp className={`w-4 h-4 ${status === "success" ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400"}`} />
              ) : (
                <ChevronDown className={`w-4 h-4 ${status === "success" ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400"}`} />
              )}
            </button>
            <AnimatePresence>
              {showDetails && (
                <motion.pre
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className={`px-4 pb-4 text-xs leading-relaxed whitespace-pre-wrap font-medium ${
                    status === "success" ? "text-green-800 dark:text-green-200" : "text-red-800 dark:text-red-200"
                  }`}
                >
                  {message}
                </motion.pre>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
