"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { FlyerFrame } from "@/components/FlyerFrame";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !data.user) {
      setError("Credenciais inválidas. Verifique e tente novamente.");
      setLoading(false);
      return;
    }

    const role = data.user.app_metadata?.role;
    if (role === "ADMIN") {
      router.push("/admin");
    } else {
      router.push("/portaria");
    }
    router.refresh();
  }

  return (
    <FlyerFrame badgeText="ACESSO RESTRITO • EQUIPE">
      <form
        onSubmit={handleLogin}
        className="bg-[#140B29]/85 backdrop-blur-md border border-purple-500/40 rounded-xl p-6 space-y-4 shadow-neon"
      >
        <h2 className="font-sans font-bold text-center text-sm uppercase tracking-widest text-purple-300">
          Entrar no Sistema
        </h2>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 text-xs p-3 rounded-lg text-center">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs uppercase tracking-wider text-slate-300 mb-1">
            E-mail de Acesso
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="portaria@bailedochefe.com"
            className="w-full bg-[#090512] border border-purple-500/40 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-400"
          />
        </div>

        <div>
          <label className="block text-xs uppercase tracking-wider text-slate-300 mb-1">
            Senha
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full bg-[#090512] border border-purple-500/40 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-400"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white font-sans font-bold uppercase tracking-widest py-3.5 rounded-lg shadow-neon transition disabled:opacity-50"
        >
          {loading ? "Autenticando..." : "Acessar"}
        </button>
      </form>
    </FlyerFrame>
  );
}