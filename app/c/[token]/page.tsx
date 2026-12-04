"use client";

import { useEffect, useState } from "react";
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

  return (
    <FlyerFrame badgeText="CONVITE INDIVIDUAL • 1 PESSOA">
      <div className="bg-[#140B29]/85 backdrop-blur-md border border-purple-500/40 rounded-2xl p-5 shadow-neon space-y-5">
        <div className="text-center border-b border-purple-500/30 pb-4">
          <span className="text-[10px] font-sans font-bold uppercase tracking-[0.25em] text-purple-400">
            ENTRADA{" "}
            <span className="bg-gradient-to-r from-purple-400 to-fuchsia-300 bg-clip-text text-transparent">
              LIBERADA
            </span>{" "}
            PARA
          </span>
          <h2 className="font-sans font-extrabold text-xl text-white uppercase mt-1 break-words">
            {data.guest.full_name}
          </h2>
        </div>

        <div className="flex flex-col items-center">
          <div className="bg-white p-4 rounded-xl shadow-[0_0_30px_rgba(255,255,255,0.18)]">
            <QRCodeSVG
              value={data.guest.invite_token}
              size={210}
              level="H"
              bgColor="#FFFFFF"
              fgColor="#090512"
            />
          </div>
          <span className="text-[11px] text-slate-300 mt-2.5 text-center">
            Apresente este QR Code na portaria •{" "}
            <strong className="text-purple-300">Uso único</strong>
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
          <a
            href={mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center bg-[#090512] hover:bg-purple-950/60 border border-purple-500/50 text-purple-200 font-sans font-bold text-xs uppercase tracking-widest py-3 rounded-lg transition"
          >
            Abrir Localização no Mapa
          </a>

          <button
            onClick={handleShare}
            className="w-full bg-gradient-to-r from-purple-600 to-violet-600 text-white font-sans font-bold text-xs uppercase tracking-widest py-3.5 rounded-lg shadow-neon active:scale-[0.99] transition"
          >
            Salvar / Enviar no WhatsApp
          </button>
        </div>

        <p className="text-center text-[11px] text-slate-400">
          Info & Reservas:{" "}
          <span className="text-white font-medium">(63) 99951-5979</span>
        </p>
      </div>
    </FlyerFrame>
  );
}