"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Guest {
  id: string;
  full_name: string;
  phone: string | null;
  invite_token: string;
  origin: string;
  checked_in: boolean;
  checked_in_at: string | null;
  is_blocked: boolean;
}

export default function AdminDashboard() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [search, setSearch] = useState("");
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [passcode, setPasscode] = useState("CHEFE2026");
  const [selfRegEnabled, setSelfRegEnabled] = useState(true);

  async function loadAll() {
    const [{ data: gData }, { data: sData }] = await Promise.all([
      supabase
        .from("guests")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("event_settings").select("*").eq("id", 1).single(),
    ]);
    if (gData) setGuests(gData);
    if (sData) {
      setPasscode(sData.party_passcode);
      setSelfRegEnabled(sData.self_register_enabled);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    await supabase.from("guests").insert({
      full_name: newName.trim(),
      phone: newPhone.trim() || null,
      origin: "ADMIN",
    });
    setNewName("");
    setNewPhone("");
    loadAll();
  }

  async function handleSaveSettings() {
    await supabase
      .from("event_settings")
      .update({
        party_passcode: passcode.toUpperCase().trim(),
        self_register_enabled: selfRegEnabled,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);
    alert("Configurações do evento atualizadas!");
  }

  async function toggleBlock(guest: Guest) {
    await supabase
      .from("guests")
      .update({ is_blocked: !guest.is_blocked })
      .eq("id", guest.id);
    loadAll();
  }

  function sendWhatsApp(guest: Guest) {
    const inviteUrl = `${window.location.origin}/c/${guest.invite_token}`;
    const text = encodeURIComponent(
      `Salve ${guest.full_name}! Seu convite individual para o *BAILE DO CHEFE* (09/12 às 21h - Rancho Sonho Realizado) está liberado. Acesse seu QR Code aqui: ${inviteUrl}`
    );
    const cleanPhone = (guest.phone || "").replace(/\D/g, "");
    const waUrl = cleanPhone
      ? `https://wa.me/55${cleanPhone}?text=${text}`
      : `https://wa.me/?text=${text}`;
    window.open(waUrl, "_blank");
  }

  const total = guests.length;
  const present = guests.filter((g) => g.checked_in).length;
  const missing = total - present;
  const filtered = guests.filter((g) =>
    g.full_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#090512] text-white p-4 max-w-3xl mx-auto space-y-6">
      <header className="flex items-center justify-between border-b border-purple-500/30 pb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-purple-400">
            PAINEL DO ANFITRIÃO
          </span>
          <h1 className="font-display text-2xl uppercase">BAILE DO CHEFE</h1>
        </div>
        <button
          onClick={loadAll}
          className="bg-purple-600/30 border border-purple-500/50 px-3 py-1.5 rounded-lg text-xs font-bold uppercase"
        >
          Atualizar
        </button>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[#140B29] border border-purple-500/40 rounded-xl p-3.5 text-center">
          <p className="text-[11px] uppercase text-slate-400">Total Lista</p>
          <p className="font-display text-2xl text-white mt-1">{total}</p>
        </div>
        <div className="bg-[#140B29] border border-green-500/40 rounded-xl p-3.5 text-center">
          <p className="text-[11px] uppercase text-green-400">Presentes</p>
          <p className="font-display text-2xl text-green-400 mt-1">{present}</p>
        </div>
        <div className="bg-[#140B29] border border-purple-500/40 rounded-xl p-3.5 text-center">
          <p className="text-[11px] uppercase text-purple-300">Faltantes</p>
          <p className="font-display text-2xl text-purple-300 mt-1">{missing}</p>
        </div>
      </div>

      <div className="bg-[#140B29]/90 border border-purple-500/40 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
            Auto-Cadastro (/confirmar)
          </span>
          <button
            onClick={() => setSelfRegEnabled(!selfRegEnabled)}
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              selfRegEnabled
                ? "bg-green-500/20 text-green-400 border border-green-500"
                : "bg-red-500/20 text-red-400 border border-red-500"
            }`}
          >
            {selfRegEnabled ? "ATIVADO" : "DESATIVADO"}
          </button>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            className="flex-1 bg-[#090512] border border-purple-500/40 rounded-lg px-3 py-2 text-sm uppercase font-bold"
            placeholder="Palavra-Chave"
          />
          <button
            onClick={handleSaveSettings}
            className="bg-purple-600 px-4 py-2 rounded-lg text-xs font-bold uppercase"
          >
            Salvar
          </button>
        </div>
      </div>

      <form
        onSubmit={handleAddGuest}
        className="bg-[#140B29]/90 border border-purple-500/40 rounded-xl p-4 space-y-3"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-purple-300">
          + Novo Convite Individual
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome completo do convidado"
            className="bg-[#090512] border border-purple-500/40 rounded-lg px-3 py-2.5 text-sm"
          />
          <input
            type="tel"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="WhatsApp (opcional)"
            className="bg-[#090512] border border-purple-500/40 rounded-lg px-3 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          className="w-full bg-gradient-to-r from-purple-600 to-violet-600 py-2.5 rounded-lg text-xs font-bold uppercase tracking-widest"
        >
          Gerar Convite
        </button>
      </form>

      <div className="space-y-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar convidado por nome..."
          className="w-full bg-[#140B29] border border-purple-500/40 rounded-lg px-4 py-3 text-sm"
        />

        <div className="space-y-2">
          {filtered.map((guest) => (
            <div
              key={guest.id}
              className="bg-[#140B29]/80 border border-purple-500/30 rounded-xl p-3.5 flex items-center justify-between gap-2"
            >
              <div>
                <p className="font-bold text-sm text-white flex items-center gap-2">
                  {guest.full_name}
                  {guest.checked_in && (
                    <span className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/50 px-2 py-0.5 rounded">
                      ENTROU
                    </span>
                  )}
                  {guest.is_blocked && (
                    <span className="text-[10px] bg-red-500/20 text-red-400 border border-red-500/50 px-2 py-0.5 rounded">
                      BLOQUEADO
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-400">
                  {guest.phone || "Sem telefone"} • Origem: {guest.origin}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => sendWhatsApp(guest)}
                  className="bg-green-600 hover:bg-green-500 text-white text-[11px] font-bold px-3 py-2 rounded-lg uppercase"
                >
                  WhatsApp
                </button>
                <button
                  onClick={() => toggleBlock(guest)}
                  className="bg-slate-800 hover:bg-red-900/60 border border-slate-600 text-[11px] px-2.5 py-2 rounded-lg"
                >
                  {guest.is_blocked ? "Desbloq." : "Bloq."}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}