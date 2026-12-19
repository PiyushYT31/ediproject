import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ShoppingCart, Trash2 } from "lucide-react";
import { useApp } from "../context/AppContext";
import CartPanel from "./CartPanel";

interface CartSidebarProps {
  defaultWorkerId?: string;
}

export default function CartSidebar({
  defaultWorkerId = "pune_w_001",
}: CartSidebarProps) {
  const { isCartOpen, setIsCartOpen, totalCartCount, clearCart } = useApp();

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
          />

          {/* Sidebar Drawer */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="relative z-10 w-full max-w-md bg-[#FFFFFF] h-full shadow-2xl flex flex-col border-l border-[#E5E7EB]"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between bg-[#F5F5F5]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#6E42E5] text-white flex items-center justify-center shadow-xs">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Your cart
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    {totalCartCount} {totalCartCount === 1 ? "item" : "items"} added
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {totalCartCount > 0 && (
                  <button
                    onClick={clearCart}
                    className="text-xs font-bold text-slate-600 hover:text-rose-600 px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear
                  </button>
                )}
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="p-2 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#E5E7EB]/50 text-slate-700 transition-colors cursor-pointer"
                  aria-label="Close cart"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Shared Cart Body + Footer */}
            <div className="flex-1 min-h-0 flex flex-col">
              <CartPanel
                defaultWorkerId={defaultWorkerId}
                onBooked={() => setIsCartOpen(false)}
              />
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
