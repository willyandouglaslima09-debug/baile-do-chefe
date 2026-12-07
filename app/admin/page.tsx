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
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [pendingBlock, setPendingBlock] = useState<Guest | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Guest | null>(null);

  // A lista vem da função admin_list_guests (SECURITY DEFINER).
  // A leitura direta da tabela "guests" é bloqueada pelo RLS, por isso
  // o painel ficava zerado mesmo com convidados salvos.
  async function loadAll() {
    setLoading(true);
    setError("");
    const [{ data: gData, error: gError }, { data: sData, error: sError }] =
      await Promise.all([
        supabase.rpc("admin_list_guests"),
        supabase.rpc("admin_get_settings"),
      ]);
    if (gError) {
      setError(
        "Não foi possível atualizar a lista. Os dados da última atualização continuam visíveis. Tente novamente."
      );
    } else if (gData) {
      setGuests(gData as Guest[]);
    }
    if (sError) {
      setError(
        (prev) =>
          prev ||
          "Não consegui carregar as configurações: " +
            (sError.message || "erro no banco de dados.")
      );
    } else if (sData && sData[0]) {
      setPasscode(sData[0].party_passcode);
      setSelfRegEnabled(sData[0].self_register_enabled);
    }
    setLastUpdated(new Date());
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    setError("");
    const { error: rpcError } = await supabase.rpc("admin_add_guest", {
      p_full_name: newName.trim(),
      p_phone: newPhone.trim(),
    });
    if (rpcError) {
      setError("Não consegui cadastrar: " + (rpcError.message || "erro."));
      setSaving(false);
      return;
    }
    setNewName("");
    setNewPhone("");
    await loadAll();
    setSaving(false);
  }

  async function handleSaveSettings() {
    setSaving(true);
    setError("");
    const { error: rpcError } = await supabase.rpc("admin_update_settings", {
      p_passcode: passcode.toUpperCase().trim(),
      p_enabled: selfRegEnabled,
    });
    if (rpcError) {
      setError("Não consegui salvar: " + (rpcError.message || "erro."));
    } else {
      alert("Configurações do evento atualizadas!");
    }
    setSaving(false);
  }

  async function toggleBlock(guest: Guest) {
    const { error: rpcError } = await supabase.rpc("admin_toggle_block", {
      p_guest_id: guest.id,
    });
    if (rpcError) {
      setError("Não consegui alterar o bloqueio: " + rpcError.message);
      return;
    }
    loadAll();
  }

  async function confirmBlock() {
    if (!pendingBlock) return;
    const guest = pendingBlock;
    setPendingBlock(null);
    await toggleBlock(guest);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const guest = pendingDelete;
    setPendingDelete(null);
    const { error: rpcError } = await supabase.rpc("admin_delete_guest", {
      p_guest_id: guest.id,
    });
    if (rpcError) {
      setError("Não consegui excluir: " + rpcError.message);
      return;
    }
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
  const blocked = guests.filter((g) => g.is_blocked).length;
  const missing = total - present;
  const filtered = guests.filter((g) =>
    g.full_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#090512] text-white p-4 max-w-3xl mx-auto space-y-6">
      <header className="border-b border-purple-500/30 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="bdc-badge rounded-full text-[10px]">Anfitrião</span>
            <h1 className="font-display italic font-extrabold text-3xl uppercase leading-none mt-2">
              Baile do Chefe
            </h1>
            <p className="text-[11px] font-bold tracking-wider text-purple-300 mt-1.5">
              09 DEZ 2026 / 21H
            </p>
            <h2 className="font-sans font-extrabold text-lg text-white mt-1">
              Painel do anfitrião
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {lastUpdated
                ? `Última atualização: ${lastUpdated.toLocaleTimeString(
                    "pt-BR",
                    { hour: "2-digit", minute: "2-digit" }
                  )}`
                : "Carregando lista..."}
            </p>
          </div>
          <button
            onClick={loadAll}
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-500 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest shadow-neon disabled:opacity-50 shrink-0 mt-1"
          >
            {loading ? "Atualizando..." : "Atualizar"}
          </button>
        </div>
      </header>

      {error && (
        <div className="bg-red-500/20 border border-red-500 text-red-200 text-xs p-3 rounded-lg text-center">
          {error}
        </div>
      )}

      <div className="grid grid-cols-4 gap-2">
        <div className="bdc-stat !px-1">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">
            Total
          </p>
          <p className="bdc-stat-num !text-2xl text-white mt-1">{total}</p>
        </div>
        <div className="bdc-stat !px-1 !border-green-500/50">
          <p className="text-[10px] uppercase tracking-wider text-green-400">
            Presentes
          </p>
          <p className="bdc-stat-num !text-2xl text-green-400 mt-1">{present}</p>
        </div>
        <div className="bdc-stat !px-1 !border-purple-500/50">
          <p className="text-[10px] uppercase tracking-wider text-purple-300">
            Pendentes
          </p>
          <p className="bdc-stat-num !text-2xl text-purple-300 mt-1">{missing}</p>
        </div>
        <div className="bdc-stat !px-1 !border-red-500/50">
          <p className="text-[10px] uppercase tracking-wider text-red-400">
            Bloqueados
          </p>
          <p className="bdc-stat-num !text-2xl text-red-400 mt-1">{blocked}</p>
        </div>
      </div>

      <div className="bg-[#140B29]/90 border border-purple-500/40 rounded-xl p-4 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-purple-300">
          Configurações
        </p>
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Autocadastro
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
        <p className="-mt-1 text-[11px] text-slate-400">
          Permite gerar o próprio convite VIP.
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            className="flex-1 bg-[#090512] border border-purple-500/40 rounded-lg px-3 py-2 text-sm uppercase font-bold tracking-widest"
            placeholder="Palavra-chave da festa"
          />
          <button
            onClick={handleSaveSettings}
            disabled={saving}
            className="bg-purple-600 hover:bg-purple-500 px-4 py-2 rounded-lg text-xs font-bold uppercase disabled:opacity-50"
          >
            Salvar configurações
          </button>
        </div>
      </div>

      <form
        onSubmit={handleAddGuest}
        className="bg-[#140B29]/90 border border-purple-500/40 rounded-xl p-4 space-y-3"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-purple-300">
          Adicionar convidado
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Digite o nome completo"
            className="bg-[#090512] border border-purple-500/40 rounded-lg px-3 py-2.5 text-sm"
          />
          <input
            type="tel"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="Telefone com DDD (00) 00000-0000"
            className="bg-[#090512] border border-purple-500/40 rounded-lg px-3 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full bg-gradient-to-r from-purple-600 to-violet-600 py-3 rounded-lg text-xs font-bold uppercase tracking-widest shadow-neon disabled:opacity-50"
        >
          {saving ? "Gerando..." : "Adicionar convidado"}
        </button>
      </form>

      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-purple-300">
          Convidados
        </p>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar convidado por nome..."
          className="w-full bg-[#140B29] border border-purple-500/40 rounded-lg px-4 py-3 text-sm"
        />

        <div className="space-y-2">
          {filtered.length === 0 && !loading && (
            <p className="text-center text-sm text-slate-400 py-4">
              Nenhum convidado na lista.
            </p>
          )}
          {filtered.map((guest) => (
            <div
              key={guest.id}
              className="bg-[#140B29]/80 border border-purple-500/30 rounded-xl p-3.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-bold text-sm text-white flex flex-wrap items-center gap-2">
                  <span className="break-words">{guest.full_name}</span>
                  {guest.checked_in && !guest.is_blocked && (
                    <span className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/50 px-2 py-0.5 rounded shrink-0">
                      Presente
                    </span>
                  )}
                  {guest.is_blocked && (
                    <span className="text-[10px] bg-red-500/20 text-red-400 border border-red-500/50 px-2 py-0.5 rounded shrink-0">
                      Bloqueado
                    </span>
                  )}
                  {!guest.checked_in && !guest.is_blocked && (
                    <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/50 px-2 py-0.5 rounded shrink-0">
                      Pendente
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-400">
                  {guest.phone || "Sem telefone"} • Origem: {guest.origin}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => sendWhatsApp(guest)}
                  className="bg-green-600 hover:bg-green-500 text-white text-[11px] font-bold px-3 py-2 rounded-lg uppercase"
                >
                  WhatsApp
                </button>
                <button
                  onClick={() =>
                    guest.is_blocked
                      ? toggleBlock(guest)
                      : setPendingBlock(guest)
                  }
                  className="bg-slate-800 hover:bg-red-900/60 border border-slate-600 text-[11px] px-2.5 py-2 rounded-lg"
                >
                  {guest.is_blocked ? "Desbloq." : "Bloq."}
                </button>
                <button
                  onClick={() => setPendingDelete(guest)}
                  className="bg-red-900/60 hover:bg-red-800 border border-red-500/60 text-red-200 text-[11px] px-2.5 py-2 rounded-lg"
                >
                  Excluir
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="text-center text-[10px] uppercase tracking-[0.25em] text-slate-500">
        Baile do Chefe / Anfitrião
      </p>

      {pendingBlock && (
        <div className="bdc-modal-backdrop" onClick={() => setPendingBlock(null)}>
          <div
            className="bdc-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-red-400">
              Bloqueio
            </p>
            <h3 className="font-display italic font-extrabold text-3xl uppercase text-white mt-2">
              Bloquear convidado?
            </h3>
            <p className="text-sm text-slate-300 mt-2">
              {pendingBlock.full_name} ficará impedido de entrar com este
              convite.
            </p>
            <div className="grid grid-cols-2 gap-2.5 mt-5">
              <button
                onClick={() => setPendingBlock(null)}
                className="bg-[#090512] border border-purple-500/50 text-purple-200 font-sans font-bold text-xs uppercase tracking-widest py-3 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={confirmBlock}
                className="bg-red-600 hover:bg-red-500 text-white font-sans font-bold text-xs uppercase tracking-widest py-3 rounded-lg"
              >
                Confirmar bloqueio
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingDelete && (
        <div className="bdc-modal-backdrop" onClick={() => setPendingDelete(null)}>
          <div
            className="bdc-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-red-400">
              Exclusão
            </p>
            <h3 className="font-display italic font-extrabold text-3xl uppercase text-white mt-2">
              Excluir convidado?
            </h3>
            <p className="text-sm text-slate-300 mt-2">
              {pendingDelete.full_name} será removido da lista de convidados.
            </p>
            <div className="grid grid-cols-2 gap-2.5 mt-5">
              <button
                onClick={() => setPendingDelete(null)}
                className="bg-[#090512] border border-purple-500/50 text-purple-200 font-sans font-bold text-xs uppercase tracking-widest py-3 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={confirmDelete}
                className="bg-red-600 hover:bg-red-500 text-white font-sans font-bold text-xs uppercase tracking-widest py-3 rounded-lg"
              >
                Confirmar exclusão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
