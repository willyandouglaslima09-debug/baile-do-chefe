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
  const [passcodeError, setPasscodeError] = useState("");
  const [phoneError, setPhoneError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setPasscodeError("");
    setPhoneError("");

    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 11) {
      setPhoneError("Informe um WhatsApp válido com DDD.");
      setLoading(false);
      return;
    }

    const { data, error: rpcError } = await supabase.rpc("self_register_guest", {
      p_passcode: passcode,
      p_full_name: fullName,
      p_phone: phone,
    });

    if (rpcError || data?.error) {
      const msg = data?.error || "Erro ao gerar convite. Tente novamente.";
      if (/palavra-chave/i.test(msg)) {
        setPasscodeError("Palavra-chave incorreta. Confira e tente novamente.");
      } else if (/whatsapp|telefone/i.test(msg)) {
        setPhoneError("Informe um WhatsApp válido com DDD.");
      } else {
        setError(msg);
      }
      setLoading(false);
      return;
    }

    router.push(`/c/${data.invite_token}`);
  }

  return (
    <FlyerFrame badgeText="CONFIRME SUA PRESENÇA">
      <form
        onSubmit={handleSubmit}
        className="bg-[#140B29]/85 backdrop-blur-md border border-purple-500/40 rounded-2xl p-6 space-y-4 shadow-neon"
      >
        <div className="text-center">
          <h2 className="font-display italic font-extrabold text-2xl uppercase tracking-wide text-white">
            Gere seu convite VIP
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Preencha seus dados para receber o QR Code.
          </p>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 text-xs p-3 rounded-lg text-center">
            {error}
          </div>
        )}

        <div>
          <label className="block text-[11px] font-sans font-bold uppercase tracking-wider text-purple-300 mb-1">
            Palavra-chave da festa *
          </label>
          <input
            type="text"
            required
            value={passcode}
            onChange={(e) => {
              setPasscode(e.target.value.toUpperCase());
              setPasscodeError("");
            }}
            placeholder="Digite a palavra-chave"
            className={`w-full bg-[#090512] border rounded-lg px-4 py-3.5 text-white font-bold tracking-widest uppercase focus:outline-none focus:border-purple-400 ${
              passcodeError ? "bdc-input-error" : "border-purple-500/50"
            }`}
          />
          {passcodeError && <p className="bdc-error-text">{passcodeError}</p>}
        </div>

        <div>
          <label className="block text-[11px] font-sans font-bold uppercase tracking-wider text-slate-300 mb-1">
            Nome completo *
          </label>
          <input
            type="text"
            required
            minLength={4}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Digite seu nome completo"
            className="w-full bg-[#090512] border border-purple-500/40 rounded-lg px-4 py-3.5 text-white focus:outline-none focus:border-purple-400"
          />
        </div>

        <div>
          <label className="block text-[11px] font-sans font-bold uppercase tracking-wider text-slate-300 mb-1">
            WhatsApp com DDD *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setPhoneError("");
            }}
            placeholder="(00) 00000-0000"
            className={`w-full bg-[#090512] border rounded-lg px-4 py-3.5 text-white focus:outline-none focus:border-purple-400 ${
              phoneError ? "bdc-input-error" : "border-purple-500/40"
            }`}
          />
          {phoneError && <p className="bdc-error-text">{phoneError}</p>}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white font-sans font-bold text-sm uppercase tracking-widest py-4 rounded-xl shadow-neon transition disabled:opacity-50"
        >
          {loading ? "Gerando QR Code..." : "Gerar Convite VIP"}
        </button>

        <p className="text-center text-[11px] text-slate-400">
          Apresente seu QR Code na entrada da festa.
        </p>
      </form>
    </FlyerFrame>
  );
}
