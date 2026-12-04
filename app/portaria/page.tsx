"use client";

import { useEffect, useRef, useState } from "react";
import { Scanner } from "@yudiel/react-qr-scanner";
import {
  CachedGuest,
  flushSyncQueue,
  pullGuestsToCache,
  validateTicketHybrid,
} from "@/lib/offline-engine";
import { playFeedbackTone } from "@/lib/audio";

interface ScanResultOverlay {
  status: "SUCCESS" | "ALREADY_USED" | "INVALID" | "BLOCKED";
  guest_name?: string;
  checked_in_at?: string;
  message: string;
}

export default function PortariaScannerPage() {
  const [guests, setGuests] = useState<CachedGuest[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingSync, setPendingSync] = useState(0);
  const [overlay, setOverlay] = useState<ScanResultOverlay | null>(null);
  const [manualQuery, setManualQuery] = useState("");
  const lastScannedRef = useRef<{ token: string; time: number }>({
    token: "",
    time: 0,
  });

  async function syncData() {
    setIsOnline(navigator.onLine);
    const remaining = await flushSyncQueue();
    setPendingSync(remaining);
    const updatedList = await pullGuestsToCache();
    setGuests(updatedList);
  }

  useEffect(() => {
    syncData();
    const interval = setInterval(syncData, 15000);
    const handleOnline = () => syncData();
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // MantÃ©m a tela do celular da portaria sempre acesa
    let wakeLock: WakeLockSentinel | null = null;
    async function requestWakeLock() {
      try {
        if ("wakeLock" in navigator) {
          wakeLock = await navigator.wakeLock.request("screen");
        }
      } catch {
        // Ignora caso o aparelho nÃ£o suporte
      }
    }
    requestWakeLock();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") requestWakeLock();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibility);
      wakeLock?.release();
    };
  }, []);

  async function handleValidation(rawToken: string, isManual = false) {
    const now = Date.now();
    if (
      !isManual &&
      lastScannedRef.current.token === rawToken &&
      now - lastScannedRef.current.time < 3000
    ) {
      return;
    }
    lastScannedRef.current = { token: rawToken, time: now };

    const tokenMatch = rawToken.match(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
    );
    const cleanToken = tokenMatch ? tokenMatch[0] : rawToken;

    const result = await validateTicketHybrid(cleanToken, isManual);

    if (result.status === "SUCCESS") {
      playFeedbackTone("SUCCESS");
    } else if (result.status === "ALREADY_USED") {
      playFeedbackTone("WARNING");
    } else {
      playFeedbackTone("ERROR");
    }

    setOverlay(result);
    const updatedList = await pullGuestsToCache();
    setGuests(updatedList);

    setTimeout(() => setOverlay(null), 3200);
  }

  const manualResults =
    manualQuery.trim().length >= 2
      ? guests.filter((g) =>
          g.full_name.toLowerCase().includes(manualQuery.toLowerCase())
        )
      : [];

  return (
    <div className="min-h-screen bg-[#090512] text-white flex flex-col max-w-md mx-auto relative">
      <header className="px-4 py-3 bg-[#140B29] border-b border-purple-500/40 flex items-center justify-between">
        <div>
          <h1 className="font-display text-base uppercase tracking-wide">
            PORTARIA â€¢ CHEFE
          </h1>
          <p className="text-[11px] text-slate-400">
            {guests.filter((g) => g.checked_in).length} / {guests.length}{" "}
            presentes
          </p>
        </div>

        <div className="flex items-center gap-2">
          {pendingSync > 0 && (
            <span className="bg-yellow-500/20 text-yellow-300 border border-yellow-500 text-[10px] font-bold px-2 py-0.5 rounded">
              {pendingSync} pendente(s)
            </span>
          )}
          <span
            className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
              isOnline
                ? "bg-green-500/20 text-green-400"
                : "bg-amber-500/20 text-amber-300"
            }`}
          >
            {isOnline ? "â— Online" : "â— Offline Cache"}
          </span>
        </div>
      </header>

      <div className="relative w-full aspect-square bg-black overflow-hidden border-b-2 border-purple-500">
        <Scanner
          onScan={(detectedCodes) => {
            if (detectedCodes.length > 0 && detectedCodes[0].rawValue) {
              handleValidation(detectedCodes[0].rawValue, false);
            }
          }}
          constraints={{ facingMode: "environment" }}
          components={{ finder: true }}
        />
      </div>

      <div className="p-4 flex-1 space-y-3">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-purple-300">
          ContingÃªncia â€¢ Busca Manual por Nome
        </label>
        <input
          type="search"
          value={manualQuery}
          onChange={(e) => setManualQuery(e.target.value)}
          placeholder="Digite o nome do convidado sem bateria..."
          className="w-full bg-[#140B29] border border-purple-500/40 rounded-lg px-4 py-3 text-sm text-white"
        />

        <div className="space-y-2 max-h-48 overflow-y-auto">
          {manualResults.map((g) => (
            <div
              key={g.id}
              className="bg-[#140B29] border border-purple-500/30 rounded-lg p-3 flex items-center justify-between"
            >
              <div>
                <p className="font-bold text-sm">{g.full_name}</p>
                <p className="text-[11px] text-slate-400">
                  {g.checked_in
                    ? "JÃ¡ entrou"
                    : g.is_blocked
                    ? "Bloqueado"
                    : "Aguardando entrada"}
                </p>
              </div>
              <button
                disabled={g.checked_in || g.is_blocked}
                onClick={() => handleValidation(g.invite_token, true)}
                className="bg-purple-600 disabled:bg-slate-700 text-xs font-bold uppercase px-3 py-2 rounded-lg"
              >
                {g.checked_in ? "OK" : "Validar"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {overlay && (
        <div
          onClick={() => setOverlay(null)}
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center transition-all ${
            overlay.status === "SUCCESS"
              ? "bg-[#22C55E] text-black"
              : overlay.status === "ALREADY_USED"
              ? "bg-[#EAB308] text-black"
              : "bg-[#EF4444] text-white"
          }`}
        >
          <span className="text-xs font-black uppercase tracking-[0.25em] px-3 py-1 rounded bg-black/20 mb-4">
            {overlay.status === "SUCCESS"
              ? "ACESSO LIBERADO"
              : overlay.status === "ALREADY_USED"
              ? "ALERTA â€¢ JÃ UTILIZADO"
              : "ACESSO NEGADO"}
          </span>

          {overlay.guest_name && (
            <h2 className="font-display text-3xl uppercase leading-tight mb-2">
              {overlay.guest_name}
            </h2>
          )}

          <p className="font-sans font-bold text-base">{overlay.message}</p>

          {overlay.status === "ALREADY_USED" && overlay.checked_in_at && (
            <p className="mt-3 text-sm font-extrabold bg-black/15 px-4 py-2 rounded-lg">
              Primeira leitura Ã s{" "}
              {new Date(overlay.checked_in_at).toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          )}

          <p className="mt-8 text-xs font-bold uppercase opacity-75">
            Toque para fechar
          </p>
        </div>
      )}
    </div>
  );
}
