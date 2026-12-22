"use client";

import { useEffect, useState } from "react";
import { Bus, Check, Copy, MapPin, MessageCircle, Printer, QrCode, X } from "lucide-react";
import { CATEGORY_META, TransitCategory } from "@/data/riveraTransitData";

export interface StopQrTarget {
  id: string;
  name: string;
  locality: string;
  category: string;
}

interface StopQrModalProps {
  stop: StopQrTarget | null;
  onClose: () => void;
}

const FALLBACK_ORIGIN = "https://riverabus.vercel.app";

function formatCategoryLabel(category: string): string {
  const key = category as TransitCategory;
  if (key in CATEGORY_META) {
    return CATEGORY_META[key].labelEs;
  }
  return category;
}

export default function StopQrModal({ stop, onClose }: StopQrModalProps) {
  const [origin, setOrigin] = useState<string>(FALLBACK_ORIGIN);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location?.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    setCopied(false);
  }, [stop?.id]);

  useEffect(() => {
    if (!stop) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [stop, onClose]);

  if (!stop) return null;

  const stopUrl = `${origin}/?parada=${encodeURIComponent(stop.id)}`;
  const shortDisplayUrl = stopUrl.replace(/^https?:\/\//, "");
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=12&data=${encodeURIComponent(
    stopUrl
  )}`;
  const categoryLabel = formatCategoryLabel(stop.category);

  const whatsappText = `🚌 *RiveraBus — Parada ${stop.name}* (${stop.locality})\nMirá en tiempo real dónde viene el ómnibus y cuántos minutos falta:\n${stopUrl}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(stopUrl);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = stopUrl;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <>
      {/* Isolate printable poster when printing A4/A5 from any page */}
      <style>{`
        @media print {
          @page {
            size: auto;
            margin: 12mm;
          }
          body * {
            visibility: hidden !important;
          }
          #riverabus-qr-poster,
          #riverabus-qr-poster * {
            visibility: visible !important;
          }
          #riverabus-qr-poster {
            position: fixed !important;
            inset: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 auto !important;
            box-shadow: none !important;
            border: 3px solid #0f172a !important;
            border-radius: 16px !important;
            background: #ffffff !important;
            color: #0f172a !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stop-qr-modal-title"
        onClick={onClose}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto print:static print:inset-auto print:block print:bg-white print:p-0 print:overflow-visible"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-lg rounded-3xl bg-slate-100 p-3 sm:p-4 shadow-2xl border border-slate-200 my-auto print:max-w-none print:rounded-none print:bg-white print:p-0 print:border-0 print:shadow-none"
        >
          {/* Modal Top Bar (hidden on print) */}
          <div className="flex items-center justify-between gap-2 px-1 pb-3 print:hidden">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
              <QrCode className="w-4 h-4 text-emerald-600" />
              <span>Cartel QR imprimible de parada</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar modal de cartel QR"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white hover:bg-slate-200 text-slate-600 border border-slate-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Printable A4/A5 Poster */}
          <div
            id="riverabus-qr-poster"
            className="bg-white rounded-2xl border-2 border-slate-900 overflow-hidden shadow-md print:shadow-none print:rounded-2xl"
          >
            {/* Poster Header */}
            <div className="bg-slate-900 text-white px-5 py-4 text-center print:bg-slate-900 print:text-white">
              <div className="inline-flex items-center justify-center gap-2 text-emerald-400 text-xs font-extrabold uppercase tracking-widest mb-1">
                <Bus className="w-4 h-4" />
                <span>Información en Tiempo Real</span>
              </div>
              <p className="text-base sm:text-lg font-black tracking-tight text-white">
                RiveraBus — Transporte Público de Rivera
              </p>
            </div>

            {/* Poster Body */}
            <div className="px-5 py-6 sm:px-7 sm:py-7 text-center space-y-5">
              {/* Stop Name, Locality & Category */}
              <div className="space-y-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-extrabold uppercase tracking-wider">
                  {categoryLabel}
                </span>
                <h2
                  id="stop-qr-modal-title"
                  className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight tracking-tight"
                >
                  {stop.name}
                </h2>
                <p className="inline-flex items-center justify-center gap-1.5 text-sm sm:text-base font-bold text-slate-600">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{stop.locality}</span>
                </p>
              </div>

              {/* Scannable QR Code */}
              <div className="flex flex-col items-center justify-center">
                <div className="inline-block bg-white p-3 rounded-2xl border-2 border-slate-200 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrImageUrl}
                    alt={`QR Parada ${stop.name}`}
                    width={240}
                    height={240}
                    className="w-[240px] h-[240px] block bg-white"
                  />
                </div>
              </div>

              {/* Main Passenger Instruction */}
              <div className="space-y-2.5 max-w-md mx-auto">
                <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                  Escaneá con la cámara de tu celular para ver dónde viene el
                  ómnibus y cuántos minutos falta
                </p>
                <div className="inline-block max-w-full px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200">
                  <p className="font-mono text-xs sm:text-sm font-bold text-slate-700 break-all">
                    {shortDisplayUrl}
                  </p>
                </div>
              </div>
            </div>

            {/* Poster Footer */}
            <div className="bg-slate-50 border-t border-slate-200 px-5 py-2.5 text-center text-[11px] font-semibold text-slate-500">
              RiveraBus • Red Urbana, Frontera e Interior Profundo de Rivera, Uruguay
            </div>
          </div>

          {/* Action Buttons (hidden when printing) */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 print:hidden">
            <button
              type="button"
              onClick={handlePrint}
              className="sm:col-span-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-extrabold shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>🖨️ Imprimir Cartel QR</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                copied
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-white hover:bg-slate-50 text-slate-800 border-slate-300"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>✓ Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>🔗 Copiar enlace directo</span>
                </>
              )}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>💬 Enviar por WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-transparent hover:bg-slate-200/70 text-slate-600 text-xs sm:text-sm font-bold transition-colors"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
