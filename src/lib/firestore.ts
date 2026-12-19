import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import {
  HardwareVendor,
  JobRequest,
  JobStatus,
  Order,
  OrderStatus,
  UserProfile,
  UserRole,
  WorkerProfile,
} from "@/src/types";

export interface FirestoreData {
  workers: WorkerProfile[];
  jobs: JobRequest[];
  vendors: HardwareVendor[];
}

export interface FirestoreWriteResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

/**
 * Clamp and sanitize fields to satisfy firestore.rules `isValidUser`.
 */
export function sanitizeUserProfileForRules(
  uid: string,
  input: Partial<UserProfile> & { accountType?: string; subRole?: string }
): Record<string, unknown> {
  const rawName = (input.displayName || "WorkSphere User").trim();
  const safeName =
    rawName.length < 2
      ? rawName.padEnd(2, " ")
      : rawName.slice(0, 50);

  const payload: Record<string, unknown> = {
    uid,
    displayName: safeName,
    role: input.role || UserRole.CONSUMER,
    createdAt: typeof input.createdAt === "number" ? input.createdAt : Date.now(),
  };

  if (typeof input.email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.email.trim())) {
    payload.email = input.email.trim();
  }
  if (typeof input.photoURL === "string" && /^https?:\/\/.+/.test(input.photoURL.trim())) {
    payload.photoURL = input.photoURL.trim();
  }
  if (typeof input.phoneNumber === "string" && input.phoneNumber.trim()) {
    payload.phoneNumber = input.phoneNumber.trim();
  }
  if (input.accountType) {
    payload.accountType = input.accountType;
  }
  if (input.subRole) {
    payload.subRole = input.subRole;
  }
  if (typeof input.profileSetupComplete === "boolean") {
    payload.profileSetupComplete = input.profileSetupComplete;
  }

  return payload;
}

/**
 * Safely upsert a user's role or profile fields without triggering
 * `not-found` or `isValidUser` rule rejections.
 */
export async function upsertUserRoleAndProfile(
  uid: string,
  updates: Partial<UserProfile> & { accountType?: string; subRole?: string },
  fallbackDisplayName?: string,
  fallbackEmail?: string | null
): Promise<FirestoreWriteResult> {
  try {
    const userRef = doc(db, "users", uid);
    const existingSnap = await getDoc(userRef);

    if (existingSnap.exists()) {
      const existing = existingSnap.data() as UserProfile;
      const merged = sanitizeUserProfileForRules(uid, {
        ...existing,
        ...updates,
        uid,
        createdAt: existing.createdAt || Date.now(),
      });
      await setDoc(userRef, merged, { merge: true });
    } else {
      const created = sanitizeUserProfileForRules(uid, {
        displayName: fallbackDisplayName || "WorkSphere User",
        email: fallbackEmail || undefined,
        role: UserRole.CONSUMER,
        createdAt: Date.now(),
        ...updates,
      });
      await setDoc(userRef, created);
    }

    return { ok: true };
  } catch (err: any) {
    return {
      ok: false,
      error:
        err?.code === "permission-denied"
          ? "Permission denied while updating your profile."
          : err?.message || "Could not update profile.",
    };
  }
}

export async function fetchWorkers(category?: string): Promise<WorkerProfile[]> {
  try {
    const q = category
      ? query(collection(db, "workers"), where("category", "==", category))
      : collection(db, "workers");
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ uid: d.id, ...d.data() } as WorkerProfile));
  } catch {
    return [];
  }
}

export async function fetchVendors(): Promise<HardwareVendor[]> {
  try {
    const snap = await getDocs(collection(db, "vendors"));
    return snap.docs.map((d) => ({ uid: d.id, ...d.data() } as HardwareVendor));
  } catch {
    return [];
  }
}

export async function createJob(
  jobInput: Omit<JobRequest, "id" | "createdAt" | "updatedAt">
): Promise<FirestoreWriteResult<string>> {
  try {
    const docRef = doc(collection(db, "jobs"));
    const now = Date.now();
    const payload: Record<string, unknown> = {
      id: docRef.id,
      consumerId: jobInput.consumerId,
      workerId: String(jobInput.workerId || ""),
      status: jobInput.status || JobStatus.PENDING,
      category: String(jobInput.category || "Plumber"),
      description: String(jobInput.description || "Service booking").slice(0, 990),
      location: jobInput.location || {
        latitude: 18.5204,
        longitude: 73.8567,
        address: "Pune, Maharashtra",
        city: "Pune",
        state: "Maharashtra",
      },
      createdAt: now,
      updatedAt: now,
    };

    if (typeof jobInput.quotedPrice === "number" && jobInput.quotedPrice >= 0) {
      payload.quotedPrice = jobInput.quotedPrice;
    }
    if (jobInput.scheduledDate) {
      payload.scheduledDate = jobInput.scheduledDate;
    }
    if (jobInput.scheduledTime) {
      payload.scheduledTime = jobInput.scheduledTime;
    }

    await setDoc(docRef, payload);
    return { ok: true, data: docRef.id };
  } catch (err: any) {
    return {
      ok: false,
      error:
        err?.code === "permission-denied"
          ? "Only Customer accounts can create bookings. Switch to Customer mode in Profile."
          : err?.message || "Could not create booking.",
    };
  }
}

export async function updateJobStatus(
  jobId: string,
  status: JobStatus | string
): Promise<FirestoreWriteResult> {
  try {
    await updateDoc(doc(db, "jobs", jobId), {
      status,
      updatedAt: Date.now(),
    });
    return { ok: true };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || "Could not update job status.",
    };
  }
}

export async function createOrderDocument(
  orderInput: Omit<Order, "id" | "createdAt">
): Promise<FirestoreWriteResult<string>> {
  try {
    const orderRef = doc(collection(db, "orders"));
    const payload: Order = {
      id: orderRef.id,
      consumerId: orderInput.consumerId,
      artisanId: orderInput.artisanId || "pune_v_001",
      productId: orderInput.productId,
      productTitle: orderInput.productTitle || "Local Shop Item",
      productImage: orderInput.productImage || "",
      quantity: Math.max(1, Math.round(orderInput.quantity || 1)),
      totalPrice: Math.max(0, Number(orderInput.totalPrice || 0)),
      status: orderInput.status || OrderStatus.PENDING,
      shippingAddress: orderInput.shippingAddress || "Customer Location",
      createdAt: Date.now(),
    };
    await setDoc(orderRef, payload);
    return { ok: true, data: orderRef.id };
  } catch (err: any) {
    return {
      ok: false,
      error:
        err?.code === "permission-denied"
          ? "Permission denied while creating order."
          : err?.message || "Could not place order.",
    };
  }
}
