import React from "react";

interface FlyerFrameProps {
  badgeText?: string;
  children: React.ReactNode;
}

export function FlyerFrame({
  badgeText = "Convite VIP",
  children,
}: FlyerFrameProps) {
  return (
    <main className="max-w-[420px] mx-auto px-4 pt-5 pb-12 min-h-screen flex flex-col justify-center">
      {/* Hero idêntico à arte da festa */}
      <section className="bdc-hero">
        <div className="bdc-hero-bg" aria-hidden="true" />
        <div className="bdc-hero-overlay" aria-hidden="true" />
        <div className="bdc-hero-content px-5 pt-7 pb-6">
          <span className="bdc-badge rounded-full">Edição Aniversário</span>

          <h1 className="bdc-title text-[64px] mt-4">Baile do Chefe</h1>

          <p className="font-sans font-extrabold text-white text-lg tracking-wide mt-3">
            09 DEZ 2026&nbsp;&nbsp;/&nbsp;&nbsp;21H
          </p>

          <p className="flex items-center gap-1.5 text-sm font-semibold text-white mt-1.5">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            Rancho Sonho Realizado
          </p>

          <p className="text-[11px] font-bold tracking-[0.28em] uppercase text-purple-200 mt-2.5">
            Paredão&nbsp;&nbsp;/&nbsp;&nbsp;Funk&nbsp;&nbsp;/&nbsp;&nbsp;Eletrofunk
          </p>
        </div>
      </section>

      {badgeText && (
        <span className="bdc-section-label mt-6 mb-3">{badgeText}</span>
      )}

      <div>{children}</div>

      <p className="m-0 mt-6 text-center text-[10px] text-[#94a3b8] uppercase tracking-wide">
        Proibida a venda de bebida alcoólica a menores de 18 anos
      </p>
    </main>
  );
}
