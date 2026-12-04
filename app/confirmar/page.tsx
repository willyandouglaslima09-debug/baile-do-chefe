"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { FlyerFrame } from "@/components/FlyerFrame";

export default function SelfRegisterPage() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data, error: rpcError } = await supabase.rpc("self_register_guest", {
      p_passcode: passcode,
      p_full_name: fullName,
      p_phone: phone,
    });

    if (rpcError || data?.error) {
      setError(data?.error || "Erro ao gerar convite. Tente novamente.");
      setLoading(false);
      return;
    }

    router.push(`/c/${data.invite_token}`);
  }

  return (
    <FlyerFrame badgeText="CONFIRMAÇÃO DE PRESENÇA">
      <form
        onSubmit={handleSubmit}
        className="bg-[#140B29]/85 backdrop-blur-md border border-purple-500/40 rounded-2xl p-6 space-y-4 shadow-neon"
      >
        <div className="text-center">
          <h2 className="font-sans font-extrabold text-base uppercase tracking-wide text-white">
            Gerar Meu Convite Individual
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            09 de Dezembro • 21h • Rancho Sonho Realizado
          </p>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 text-xs p-3 rounded-lg text-center">
            {error}
          </div>
        )}

        <div>
          <label className="block text-[11px] font-sans font-bold uppercase tracking-wider text-purple-300 mb-1">
            Palavra-Chave da Festa *
          </label>
          <input
            type="text"
            required
            value={passcode}
            onChange={(e) => setPasscode(e.target.value.toUpperCase())}
            placeholder="Digite a senha do evento"
            className="w-full bg-[#090512] border border-purple-500/50 rounded-lg px-4 py-3 text-white font-bold tracking-widest uppercase focus:outline-none focus:border-purple-400"
          />
        </div>

        <div>
          <label className="block text-[11px] font-sans font-bold uppercase tracking-wider text-slate-300 mb-1">
            Nome Completo *
          </label>
          <input
            type="text"
            required
            minLength={4}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Seu nome e sobrenome"
            className="w-full bg-[#090512] border border-purple-500/40 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-400"
          />
        </div>

        <div>
          <label className="block text-[11px] font-sans font-bold uppercase tracking-wider text-slate-300 mb-1">
            WhatsApp (DDD + Número) *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(63) 99999-9999"
            className="w-full bg-[#090512] border border-purple-500/40 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-400"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white font-sans font-bold text-xs uppercase tracking-widest py-4 rounded-lg shadow-neon transition disabled:opacity-50"
        >
          {loading ? "Gerando QR Code..." : "Gerar Convite VIP"}
        </button>
      </form>
    </FlyerFrame>
  );
}