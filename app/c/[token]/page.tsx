"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/lib/supabase";
import { FlyerFrame } from "@/components/FlyerFrame";

interface InviteData {
  guest: {
    full_name: string;
    invite_token: string;
    checked_in: boolean;
    is_blocked: boolean;
  };
  event: {
    location_name: string;
    contact_phone: string;
    maps_url: string | null;
  };
}

export default function InviteTicketPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<InviteData | null>(null);
  const [loading, setLoading] = useState(true);
  const qrRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadInvite() {
      const { data: res } = await supabase.rpc("get_invite_by_token", {
        p_token: token,
      });
      setData(res);
      setLoading(false);
    }
    if (token) loadInvite();
  }, [token]);

  async function handleShare() {
    if (navigator.share) {
      await navigator.share({
        title: "Meu Convite VIP — Baile do Chefe",
        text: `Convite individual de ${data?.guest.full_name} para o Baile do Chefe!`,
        url: window.location.href,
      });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      alert("Link do convite copiado! Salve no seu WhatsApp.");
    }
  }

  function handleSaveQr() {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const svgUrl = URL.createObjectURL(
      new Blob([xml], { type: "image/svg+xml;charset=utf-8" })
    );
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, 512, 512);
      ctx.drawImage(img, 0, 0, 512, 512);
      URL.revokeObjectURL(svgUrl);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "convite-vip-baile-do-chefe.png";
        a.click();
        URL.revokeObjectURL(a.href);
      }, "image/png");
    };
    img.src = svgUrl;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090512] flex items-center justify-center text-purple-400 font-sans uppercase tracking-widest text-sm">
        Carregando Convite...
      </div>
    );
  }

  if (!data) {
    return (
      <FlyerFrame badgeText="CONVITE INVÁLIDO">
        <div className="bg-[#140B29]/90 border border-red-500/50 rounded-xl p-6 text-center space-y-2">
          <p className="font-sans font-bold text-red-400 uppercase">
            Convite não encontrado
          </p>
          <p className="text-xs text-slate-300">
            Verifique o link recebido ou solicite um novo convite.
          </p>
        </div>
      </FlyerFrame>
    );
  }

  const mapsLink =
    data.event.maps_url ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      data.event.location_name
    )}`;

  const status = data.guest.is_blocked
    ? "blocked"
    : data.guest.checked_in
    ? "entered"
    : "pending";

  return (
    <FlyerFrame badgeText="CONVITE INDIVIDUAL • 1 PESSOA">
      <div className="bg-[#140B29]/85 backdrop-blur-md border border-purple-500/40 rounded-2xl p-5 shadow-neon space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-sans font-bold uppercase tracking-[0.25em] text-purple-400">
            Ingresso Digital
          </span>
          <span
            className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full border ${
              status === "entered"
                ? "bg-green-500/20 text-green-400 border-green-500"
                : status === "blocked"
                ? "bg-red-500/20 text-red-400 border-red-500"
                : "bg-amber-500/20 text-amber-300 border-amber-500"
            }`}
          >
            {status === "entered"
              ? "Já entrou"
              : status === "blocked"
              ? "Bloqueado"
              : "Ainda não entrou"}
          </span>
        </div>

        <div className="text-center">
          <h2 className="font-display italic font-extrabold text-4xl uppercase text-white leading-none">
            Convite VIP
          </h2>
          <p className="text-[10px] font-sans font-bold uppercase tracking-[0.25em] text-purple-400 mt-3">
            Convidado
          </p>
          <p className="font-sans font-extrabold text-xl text-white uppercase mt-0.5 break-words">
            {data.guest.full_name}
          </p>
          <p className="text-xs text-slate-300 mt-1.5">
            09 DEZ 2026 / 21H • {data.event.location_name}
          </p>
        </div>

        <div className="flex flex-col items-center">
          <p className="text-[10px] font-sans font-bold uppercase tracking-[0.25em] text-purple-400 mb-2">
            QR Code de Acesso
          </p>
          <div
            ref={qrRef}
            className="bg-white p-4 rounded-xl shadow-[0_0_30px_rgba(255,255,255,0.18)]"
          >
            <QRCodeSVG
              value={data.guest.invite_token}
              size={210}
              level="H"
              bgColor="#FFFFFF"
              fgColor="#090512"
            />
          </div>
          <span className="text-[11px] text-slate-300 mt-2.5 text-center">
            {status === "entered"
              ? "A entrada com este convite já foi registrada."
              : status === "blocked"
              ? "Este convite está bloqueado. Fale com o anfitrião."
              : "Mostre este QR Code na portaria."}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="bg-[#090512]/80 border border-purple-500/40 rounded-lg p-3">
            <p className="text-[10px] uppercase tracking-wider text-purple-400 font-bold">
              Data & Hora
            </p>
            <p className="font-semibold text-white mt-0.5">09 Dez • 21:00h</p>
            <p className="text-[11px] text-slate-400">Quarta-feira</p>
          </div>
          <div className="bg-[#090512]/80 border border-purple-500/40 rounded-lg p-3">
            <p className="text-[10px] uppercase tracking-wider text-purple-400 font-bold">
              Local
            </p>
            <p className="font-semibold text-white mt-0.5 leading-tight">
              {data.event.location_name}
            </p>
            <p className="text-[10px] text-purple-300">@ranchosonhorealizado</p>
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleSaveQr}
              className="w-full bg-[#090512] hover:bg-purple-950/60 border border-purple-500/50 text-purple-200 font-sans font-bold text-xs uppercase tracking-widest py-3 rounded-lg transition"
            >
              Salvar QR Code
            </button>
            <button
              onClick={handleShare}
              className="w-full bg-gradient-to-r from-purple-600 to-violet-600 text-white font-sans font-bold text-xs uppercase tracking-widest py-3 rounded-lg shadow-neon active:scale-[0.99] transition"
            >
              Compartilhar
            </button>
          </div>

          <a
            href={mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center bg-[#090512] hover:bg-purple-950/60 border border-purple-500/50 text-purple-200 font-sans font-bold text-xs uppercase tracking-widest py-3 rounded-lg transition"
          >
            Abrir Localização no Mapa
          </a>
        </div>

        <p className="text-center text-[11px] text-slate-400">
          O QR Code é individual e intransferível.
        </p>

        <p className="text-center text-[11px] text-slate-400">
          Info & Reservas:{" "}
          <span className="text-white font-medium">(63) 99951-5979</span>
        </p>
      </div>
    </FlyerFrame>
  );
}
