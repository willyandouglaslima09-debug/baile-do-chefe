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
  const searchInputRef = useRef<HTMLInputElement>(null);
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

    // Mantém a tela do celular da portaria sempre acesa
    let wakeLock: WakeLockSentinel | null = null;
    async function requestWakeLock() {
      try {
        if ("wakeLock" in navigator) {
          wakeLock = await navigator.wakeLock.request("screen");
        }
      } catch {
        // Ignora caso o aparelho não suporte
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

  const total = guests.length;
  const entered = guests.filter((g) => g.checked_in).length;
  const remaining = total - entered;

  return (
    <div className="min-h-screen bg-[#090512] text-white flex flex-col max-w-md mx-auto relative">
      <header className="px-4 pt-4 pb-3 bg-[#140B29] border-b border-purple-500/40">
        <div className="flex items-center justify-between">
          <div>
            <span className="bdc-badge rounded-full text-[10px]">Portaria</span>
            <h1 className="font-display italic font-extrabold text-2xl uppercase leading-none mt-2">
              Baile do Chefe
            </h1>
            <p className="text-[11px] text-slate-400 mt-1">
              09 DEZ 2026 / 21H • Controle de entrada
            </p>
          </div>

          <div className="flex flex-col items-end gap-1.5">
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
              {isOnline ? "● Online" : "● Offline Cache"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-3">
          <div className="bdc-stat !py-2.5">
            <p className="text-[10px] uppercase tracking-wider text-slate-400">
              Total
            </p>
            <p className="bdc-stat-num !text-2xl text-white mt-0.5">{total}</p>
          </div>
          <div className="bdc-stat !py-2.5 !border-green-500/50">
            <p className="text-[10px] uppercase tracking-wider text-green-400">
              Já entraram
            </p>
            <p className="bdc-stat-num !text-2xl text-green-400 mt-0.5">
              {entered}
            </p>
          </div>
          <div className="bdc-stat !py-2.5 !border-purple-500/50">
            <p className="text-[10px] uppercase tracking-wider text-purple-300">
              Faltam entrar
            </p>
            <p className="bdc-stat-num !text-2xl text-purple-300 mt-0.5">
              {remaining}
            </p>
          </div>
        </div>
      </header>

      <div className="relative w-full aspect-square bg-black overflow-hidden border-b-2 border-purple-500 bdc-scan-frame">
        <Scanner
          onScan={(detectedCodes) => {
            if (detectedCodes.length > 0 && detectedCodes[0].rawValue) {
              handleValidation(detectedCodes[0].rawValue, false);
            }
          }}
          constraints={{ facingMode: "environment" }}
          components={{ finder: true }}
        />
        <span className="bdc-scan-corner bdc-scan-corner-tl" />
        <span className="bdc-scan-corner bdc-scan-corner-tr" />
        <span className="bdc-scan-corner bdc-scan-corner-bl" />
        <span className="bdc-scan-corner bdc-scan-corner-br" />
        <span className="bdc-scan-line" />
        <span className="absolute top-3 left-1/2 -translate-x-1/2 z-[3] bg-green-500/25 text-green-300 border border-green-500/60 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
          ● Câmera ativa
        </span>
        <span className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[3] text-white/90 text-xs font-semibold bg-black/50 px-3 py-1 rounded-full whitespace-nowrap">
          Enquadre o QR Code do convite
        </span>
      </div>

      <div className="p-4 flex-1 space-y-3">
        <button
          onClick={() => searchInputRef.current?.focus()}
          className="w-full bg-[#140B29] hover:bg-purple-950/60 border border-purple-500/50 text-purple-200 font-sans font-bold text-xs uppercase tracking-widest py-3.5 rounded-xl transition"
        >
          Buscar por nome
        </button>

        <label className="block text-[11px] font-bold uppercase tracking-wider text-purple-300 pt-1">
          Contingência • Busca Manual por Nome
        </label>
        <p className="text-[11px] text-slate-400 -mt-1">
          Busque pelo nome e confira o convidado antes de registrar a entrada.
        </p>
        <input
          ref={searchInputRef}
          type="search"
          value={manualQuery}
          onChange={(e) => setManualQuery(e.target.value)}
          placeholder="Digite o nome do convidado..."
          className="w-full bg-[#140B29] border border-purple-500/40 rounded-lg px-4 py-3 text-sm text-white"
        />

        {manualQuery.trim().length >= 2 && (
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            {manualResults.length} convidado
            {manualResults.length === 1 ? "" : "s"} encontrado
            {manualResults.length === 1 ? "" : "s"}
          </p>
        )}

        <div className="space-y-2 max-h-64 overflow-y-auto">
          {manualResults.map((g) => (
            <div
              key={g.id}
              className="bg-[#140B29] border border-purple-500/30 rounded-lg p-3 flex items-center justify-between gap-2"
            >
              <div>
                <p className="font-bold text-sm">{g.full_name}</p>
                <p className="text-[11px] text-slate-400">
                  {g.checked_in
                    ? `Já entrou${
                        g.checked_in_at
                          ? ` • Primeira entrada às ${new Date(
                              g.checked_in_at
                            ).toLocaleTimeString("pt-BR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}`
                          : ""
                      }`
                    : g.is_blocked
                    ? "Bloqueado"
                    : "Pendente"}
                </p>
              </div>
              <button
                disabled={g.checked_in || g.is_blocked}
                onClick={() => handleValidation(g.invite_token, true)}
                className="bg-purple-600 disabled:bg-slate-700 text-xs font-bold uppercase px-3 py-2.5 rounded-lg shrink-0"
              >
                {g.checked_in ? "OK" : "Check-in manual"}
              </button>
            </div>
          ))}
        </div>

        {manualQuery.trim().length >= 2 && (
          <button
            onClick={() => setManualQuery("")}
            className="w-full bg-[#140B29] border border-purple-500/40 text-purple-200 font-sans font-bold text-xs uppercase tracking-widest py-3 rounded-lg"
          >
            Voltar ao scanner
          </button>
        )}

        <p className="text-center text-[10px] uppercase tracking-[0.25em] text-slate-500 pt-2">
          Baile do Chefe • 09 Dez 2026
        </p>
      </div>

      {overlay && (
        <div
          onClick={() => setOverlay(null)}
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center ${
            overlay.status === "SUCCESS"
              ? "bg-[#16A34A] text-white"
              : overlay.status === "ALREADY_USED"
              ? "bg-[#CA8A04] text-white"
              : "bg-[#DC2626] text-white"
          }`}
        >
          <span className="text-[11px] font-black uppercase tracking-[0.25em] px-3 py-1 rounded bg-black/25 mb-5">
            Portaria • Baile do Chefe
          </span>

          <h2 className="bdc-result-title text-[52px]">
            {overlay.status === "SUCCESS"
              ? "Entrada Liberada"
              : overlay.status === "ALREADY_USED"
              ? "Já Entrou"
              : overlay.status === "BLOCKED"
              ? "Bloqueado"
              : "QR Inválido"}
          </h2>

          {overlay.guest_name && (
            <p className="font-sans font-extrabold text-2xl mt-3 break-words">
              {overlay.guest_name}
            </p>
          )}

          <p className="font-sans font-semibold text-base mt-2 max-w-xs">
            {overlay.status === "SUCCESS"
              ? "Entrada registrada com sucesso."
              : overlay.status === "BLOCKED"
              ? "Não libere a entrada com este convite."
              : overlay.status === "INVALID"
              ? "Confira se o QR Code é do Baile do Chefe e tente novamente."
              : overlay.message}
          </p>

          {overlay.status === "ALREADY_USED" && overlay.checked_in_at && (
            <p className="mt-4 text-sm font-extrabold bg-black/20 px-4 py-2 rounded-lg">
              Primeira entrada às{" "}
              {new Date(overlay.checked_in_at).toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              setOverlay(null);
            }}
            className="mt-8 bg-white/95 text-black font-sans font-extrabold text-sm uppercase tracking-widest px-8 py-4 rounded-full shadow-lg active:scale-[0.98] transition"
          >
            Escanear próximo QR
          </button>

          <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.3em] opacity-80">
            Baile do Chefe / Portaria
          </p>
        </div>
      )}
    </div>
  );
}
