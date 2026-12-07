"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { FlyerFrame } from "@/components/FlyerFrame";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError || !data.user) {
      setError("Credenciais inválidas. Verifique e tente novamente.");
      setLoading(false);
      return;
    }

    const role =
      data.user.app_metadata?.role || data.user.user_metadata?.role;

    if (role === "ADMIN") {
      window.location.assign("/admin");
    } else {
      window.location.assign("/portaria");
    }
  }

  return (
    <FlyerFrame badgeText="ACESSO RESTRITO • EQUIPE">
      <form
        onSubmit={handleLogin}
        className="bg-[#140B29]/85 backdrop-blur-md border border-purple-500/40 rounded-2xl p-6 space-y-4 shadow-neon"
      >
        <h2 className="font-display italic font-extrabold text-2xl uppercase text-center tracking-wide text-white">
          Entrar no sistema
        </h2>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 text-xs p-3 rounded-lg text-center">
            {error}
          </div>
        )}

        <div>
          <label className="block text-[11px] font-sans font-bold uppercase tracking-wider text-slate-300 mb-1">
            E-mail de acesso
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@bailedochefe.com"
            className="w-full bg-[#090512] border border-purple-500/40 rounded-lg px-4 py-3.5 text-white focus:outline-none focus:border-purple-400"
          />
        </div>

        <div>
          <label className="block text-[11px] font-sans font-bold uppercase tracking-wider text-slate-300 mb-1">
            Senha
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full bg-[#090512] border border-purple-500/40 rounded-lg px-4 py-3.5 text-white focus:outline-none focus:border-purple-400"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white font-sans font-bold text-sm uppercase tracking-widest py-4 rounded-xl shadow-neon transition disabled:opacity-50"
        >
          {loading ? "Autenticando..." : "Acessar"}
        </button>
      </form>
    </FlyerFrame>
  );
}
