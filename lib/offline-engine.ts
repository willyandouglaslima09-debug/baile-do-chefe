import { get, set } from "idb-keyval";
import { supabase } from "./supabase";

export interface CachedGuest {
  id: string;
  full_name: string;
  phone: string | null;
  invite_token: string;
  checked_in: boolean;
  checked_in_at: string | null;
  is_blocked: boolean;
}

export interface SyncQueueItem {
  token: string;
  scanned_at: string;
  is_manual: boolean;
}

const GUESTS_KEY = "bdc_guests_cache_v1";
const QUEUE_KEY = "bdc_sync_queue_v1";

export async function pullGuestsToCache(): Promise<CachedGuest[]> {
  if (!navigator.onLine) {
    return (await get<CachedGuest[]>(GUESTS_KEY)) || [];
  }

  // A lista vem da função admin_list_guests (SECURITY DEFINER).
  // A leitura direta da tabela "guests" é bloqueada pelo RLS, por isso
  // a portaria ficava com 0/0 presentes e a busca manual não achava ninguém.
  const { data, error } = await supabase.rpc("admin_list_guests");

  if (!error && data) {
    const list = (data as CachedGuest[]).sort((a, b) =>
      a.full_name.localeCompare(b.full_name, "pt-BR")
    );
    const queue = (await get<SyncQueueItem[]>(QUEUE_KEY)) || [];
    const pendingMap = new Map(queue.map((q) => [q.token, q.scanned_at]));

    const merged = list.map((g) =>
      pendingMap.has(g.invite_token)
        ? { ...g, checked_in: true, checked_in_at: pendingMap.get(g.invite_token)! }
        : g
    );

    await set(GUESTS_KEY, merged);
    return merged;
  }

  return (await get<CachedGuest[]>(GUESTS_KEY)) || [];
}

export async function validateTicketHybrid(token: string, isManual = false) {
  const now = new Date().toISOString();

  if (navigator.onLine) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      const { data, error } = await supabase
        .rpc("process_checkin", {
          p_token: token,
          p_scanned_at: now,
          p_is_manual: isManual,
        })
        .abortSignal(controller.signal);

      clearTimeout(timeoutId);

      if (!error && data) {
        const guests = (await get<CachedGuest[]>(GUESTS_KEY)) || [];
        const updated = guests.map((g) =>
          g.invite_token === token ? { ...g, checked_in: true, checked_in_at: now } : g
        );
        await set(GUESTS_KEY, updated);
        return data;
      }
    } catch {
      // Fallback silencioso para modo offline
    }
  }

  const guests = (await get<CachedGuest[]>(GUESTS_KEY)) || [];
  const guestIndex = guests.findIndex(
    (g) => g.invite_token.toLowerCase() === token.toLowerCase().trim()
  );

  if (guestIndex === -1) {
    return { status: "INVALID", message: "QR Code inválido ou não está na lista." };
  }

  const guest = guests[guestIndex];

  if (guest.is_blocked) {
    return { status: "BLOCKED", guest_name: guest.full_name, message: "Convite bloqueado." };
  }

  if (guest.checked_in) {
    return {
      status: "ALREADY_USED",
      guest_name: guest.full_name,
      checked_in_at: guest.checked_in_at,
      message: "Convite já utilizado!",
    };
  }

  guests[guestIndex] = { ...guest, checked_in: true, checked_in_at: now };
  await set(GUESTS_KEY, guests);

  const queue = (await get<SyncQueueItem[]>(QUEUE_KEY)) || [];
  queue.push({ token: guest.invite_token, scanned_at: now, is_manual: isManual });
  await set(QUEUE_KEY, queue);

  return {
    status: "SUCCESS",
    guest_name: guest.full_name,
    checked_in_at: now,
    offline: true,
    message: "Entrada Liberada (Modo Offline)",
  };
}

export async function flushSyncQueue(): Promise<number> {
  if (!navigator.onLine) return 0;

  const queue = (await get<SyncQueueItem[]>(QUEUE_KEY)) || [];
  if (queue.length === 0) return 0;

  const remaining: SyncQueueItem[] = [];

  for (const item of queue) {
    const { error } = await supabase.rpc("process_checkin", {
      p_token: item.token,
      p_scanned_at: item.scanned_at,
      p_is_manual: item.is_manual,
    });

    if (error) {
      remaining.push(item);
    }
  }

  await set(QUEUE_KEY, remaining);
  return remaining.length;
}