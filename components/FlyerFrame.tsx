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
      <div className="bdc-card bdc-frame">
        <span className="bdc-badge">{badgeText}</span>

        <p className="text-[#CBD5E1] text-[13px] tracking-[0.2em] font-semibold uppercase mt-4 mb-1">
          Baile do
        </p>

        <h1 className="bdc-title text-[72px]">Chefe</h1>

        <p className="text-[#C084FC] font-bold tracking-[0.2em] uppercase text-[13px] my-1.5">
          Paredão de som
        </p>

        <div className="mt-4">{children}</div>

        <p className="text-[#CBD5E1] mt-5 mb-0.5 text-[11px] tracking-[0.15em] uppercase">
          Automotivo / Funk / Eletrofunk
        </p>
        <p className="m-0 text-[10px] text-[#94a3b8] uppercase">
          Proibida a venda de bebida alcoólica a menores de 18 anos
        </p>
      </div>
    </main>
  );
}