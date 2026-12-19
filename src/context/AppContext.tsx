import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { collection, query, where, onSnapshot, or } from "firebase/firestore";
import { db } from "../firebase";
import {
  JobRequest,
  JobStatus,
  Product,
  ServiceCartItem,
  ServiceItem,
  ServiceVariant,
  ShopCartItem,
} from "../types";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  type: "job" | "order" | "system";
  linkTab?: string;
}

interface AppContextType {
  favorites: string[]; // worker uids or product ids
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  notifications: AppNotification[];
  unreadCount: number;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  clearNotifications: () => void;
  serviceCart: ServiceCartItem[];
  shopCart: ShopCartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addServiceToCart: (
    service: ServiceItem,
    variant: ServiceVariant,
    partOption?: "own" | "shop"
  ) => void;
  updateServiceQty: (cartItemId: string, delta: number) => void;
  updateServicePartOption: (serviceId: string, partOption: "own" | "shop") => void;
  addShopPartToCart: (product: Product) => void;
  updateShopPartQty: (productId: string, delta: number) => void;
  clearCart: () => void;
  serviceTotal: number;
  shopTotal: number;
  combinedTotal: number;
  totalCartCount: number;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  // Favorites state persisted to localStorage
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("worksphere_favorites");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem("worksphere_theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", isDarkMode);
    }
    try {
      localStorage.setItem("worksphere_theme", isDarkMode ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  const [serviceCart, setServiceCart] = useState<ServiceCartItem[]>(() => {
    try {
      const saved = localStorage.getItem("worksphere_service_cart");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [shopCart, setShopCart] = useState<ShopCartItem[]>(() => {
    try {
      const saved = localStorage.getItem("worksphere_shop_cart");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  const persistServiceCart = (next: ServiceCartItem[]) => {
    try {
      localStorage.setItem("worksphere_service_cart", JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const persistShopCart = (next: ShopCartItem[]) => {
    try {
      localStorage.setItem("worksphere_shop_cart", JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const addServiceToCart = (
    service: ServiceItem,
    variant: ServiceVariant,
    partOption?: "own" | "shop"
  ) => {
    const itemId = `${service.id}_${variant.id}`;
    setServiceCart((prev) => {
      const existing = prev.find((i) => i.id === itemId);
      const next = existing
        ? prev.map((i) =>
            i.id === itemId
              ? { ...i, quantity: i.quantity + 1, partOption: partOption || i.partOption }
              : i
          )
        : [
            ...prev,
            {
              id: itemId,
              serviceId: service.id,
              category: service.category,
              subCategory: service.subCategory,
              serviceType: service.serviceType,
              title: service.title,
              variantId: variant.id,
              variantName: variant.name,
              price: variant.price,
              duration: variant.duration || service.duration,
              quantity: 1,
              partOption,
            },
          ];
      persistServiceCart(next);
      return next;
    });
  };

  const updateServiceQty = (cartItemId: string, delta: number) => {
    setServiceCart((prev) => {
      const next = prev
        .map((i) => (i.id === cartItemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0);
      persistServiceCart(next);
      return next;
    });
  };

  const updateServicePartOption = (serviceId: string, partOption: "own" | "shop") => {
    setServiceCart((prev) => {
      const hasMatch = prev.some((i) => i.serviceId === serviceId);
      if (!hasMatch) return prev;
      const next = prev.map((i) =>
        i.serviceId === serviceId ? { ...i, partOption } : i
      );
      persistServiceCart(next);
      return next;
    });
  };

  const addShopPartToCart = (product: Product) => {
    setShopCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      const next = existing
        ? prev.map((i) =>
            i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
          )
        : [
            ...prev,
            {
              id: product.id,
              productId: product.id,
              artisanId: product.artisanId,
              title: product.title,
              shopName: product.shopName,
              price: product.price,
              imageUrl: product.imageUrl,
              partTag: product.partTag,
              quantity: 1,
            },
          ];
      persistShopCart(next);
      return next;
    });
  };

  const updateShopPartQty = (productId: string, delta: number) => {
    setShopCart((prev) => {
      const next = prev
        .map((i) => (i.productId === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0);
      persistShopCart(next);
      return next;
    });
  };

  const clearCart = () => {
    setServiceCart([]);
    setShopCart([]);
    persistServiceCart([]);
    persistShopCart([]);
  };

  const serviceTotal = serviceCart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shopTotal = shopCart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const combinedTotal = serviceTotal + shopTotal;
  const totalCartCount =
    serviceCart.reduce((sum, i) => sum + i.quantity, 0) +
    shopCart.reduce((sum, i) => sum + i.quantity, 0);

  // Sync favorites
  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      localStorage.setItem("worksphere_favorites", JSON.stringify(next));
      return next;
    });
  };

  const isFavorite = (id: string) => favorites.includes(id);

  // Real-time job listeners to generate live in-app notifications
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    const q = query(
      collection(db, "jobs"),
      or(where("consumerId", "==", user.uid), where("workerId", "==", user.uid))
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newNotifications: AppNotification[] = [];

      snapshot.docs.forEach((doc) => {
        const job = doc.data() as JobRequest;
        let title = "Job update";
        let message = "";

        if (job.status === JobStatus.ACCEPTED) {
          title = "Job accepted! ✅";
          message = `${job.category} worker accepted.`;
        } else if (job.status === JobStatus.IN_PROGRESS) {
          title = "Work started 🔨";
          message = `${job.category} work ongoing.`;
        } else if (job.status === JobStatus.COMPLETED) {
          title = "Job done 🎉";
          message = `${job.category} job done.`;
        } else if (job.status === JobStatus.PENDING) {
          title = "New job request 📋";
          message = `Booked ${job.category}.`;
        }

        if (message) {
          newNotifications.push({
            id: `${doc.id}_${job.status}_${job.updatedAt || job.createdAt}`,
            title,
            message,
            timestamp: job.updatedAt || job.createdAt || Date.now(),
            read: false,
            type: "job",
            linkTab: "jobs",
          });
        }
      });

      // Sort newest first
      newNotifications.sort((a, b) => b.timestamp - a.timestamp);
      setNotifications(newNotifications.slice(0, 15));
    });

    return () => unsubscribe();
  }, [user]);

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        favorites,
        toggleFavorite,
        isFavorite,
        notifications,
        unreadCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        clearNotifications,
        serviceCart,
        shopCart,
        isCartOpen,
        setIsCartOpen,
        addServiceToCart,
        updateServiceQty,
        updateServicePartOption,
        addShopPartToCart,
        updateShopPartQty,
        clearCart,
        serviceTotal,
        shopTotal,
        combinedTotal,
        totalCartCount,
        isDarkMode,
        toggleDarkMode,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}

