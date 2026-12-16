"use client";

import { useState } from "react";
import {
  CitizenStopReport,
  TransitCategory,
} from "@/data/riveraTransitData";
import {
  isSupabaseConfigured,
  saveCitizenStopReport,
} from "@/lib/supabase";
import {
  CheckCircle2,
  CloudOff,
  Crosshair,
  Loader2,
  MapPinPlus,
  Umbrella,
  X,
} from "lucide-react";

interface ReportStopModalProps {
  isOpen: boolean;
  lang: "es" | "pt";
  onClose: () => void;
  onStopReported: (
    report: CitizenStopReport,
    mode: "supabase" | "offline_queue"
  ) => void;
}

export function ReportStopModal({
  isOpen,
  lang,
  onClose,
  onStopReported,
}: ReportStopModalProps) {
  const [name, setName] = useState("");
  const [locality, setLocality] = useState("");
  const [category, setCategory] = useState<TransitCategory>("urbano");
  const [hasShelter, setHasShelter] = useState(false);
  const [notes, setNotes] = useState("");
  const [lat, setLat] = useState<string>("-30.9053");
  const [lng, setLng] = useState<string>("-55.5508");
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedMode, setSavedMode] = useState<
    "supabase" | "offline_queue" | null
  >(null);

  if (!isOpen) return null;

  const handleUseMyGPS = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeoMessage(
        lang === "es"
          ? "Tu dispositivo no soporta geolocalización. Puedes ingresar las coordenadas manualmente."
          : "Seu dispositivo não suporta geolocalização. Você pode inserir as coordenadas manualmente."
      );
      return;
    }

    setLocating(true);
    setGeoMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude.toFixed(5));
        setLng(position.coords.longitude.toFixed(5));
        setLocating(false);
        setGeoMessage(
          lang === "es"
            ? `Ubicación GPS capturada (±${Math.round(position.coords.accuracy)} m)`
            : `Localização GPS capturada (±${Math.round(position.coords.accuracy)} m)`
        );
      },
      () => {
        setLocating(false);
        setGeoMessage(
          lang === "es"
            ? "No se pudo obtener el GPS. Usamos coordenadas de Rivera Centro como base."
            : "Não foi possível obter o GPS. Usamos coordenadas de Rivera Centro como base."
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !locality.trim()) return;

    const parsedLat = Number.parseFloat(lat);
    const parsedLng = Number.parseFloat(lng);
    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) return;

    setSubmitting(true);
    const result = await saveCitizenStopReport({
      name,
      locality,
      category,
      lat: parsedLat,
      lng: parsedLng,
      hasShelter,
      notes,
    });

    setSubmitting(false);
    setSavedMode(result.mode);
    onStopReported(result.report, result.mode);

    setTimeout(() => {
      setName("");
      setLocality("");
      setNotes("");
      setHasShelter(false);
      setSavedMode(null);
      setGeoMessage(null);
      onClose();
    }, 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-stop-title"
    >
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-blue-700 to-emerald-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MapPinPlus className="w-5 h-5" />
            <div>
              <h2 id="report-stop-title" className="text-base font-bold">
                {lang === "es"
                  ? "Reportar / Mapear Parada"
                  : "Reportar / Mapear Parada"}
              </h2>
              <p className="text-xs text-blue-100">
                {lang === "es"
                  ? "Modo Relevamiento Ciudadano • RiveraBus"
                  : "Modo Mapeamento Cidadão • RiveraBus"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {savedMode ? (
          <div className="p-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900">
              {lang === "es" ? "¡Parada registrada!" : "Parada registrada!"}
            </h3>
            <p className="text-sm text-slate-600">
              {savedMode === "supabase"
                ? lang === "es"
                  ? "Guardada en la nube y visible inmediatamente en el mapa."
                  : "Salva na nuvem e visível imediatamente no mapa."
                : lang === "es"
                ? "Guardada en cola offline local. Ya puedes verla en el mapa y se sincronizará al conectar."
                : "Salva na fila offline local. Já está visível no mapa e será sincronizada ao conectar."}
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="p-5 space-y-4 overflow-y-auto custom-scroll"
          >
            {/* GPS Capture */}
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 space-y-2.5">
              <button
                type="button"
                onClick={handleUseMyGPS}
                disabled={locating}
                className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                {locating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Crosshair className="w-4 h-4" />
                )}
                {lang === "es"
                  ? "Usar mi GPS actual"
                  : "Usar meu GPS atual"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                    Latitud
                  </label>
                  <input
                    type="text"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    required
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                    Longitud
                  </label>
                  <input
                    type="text"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    required
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {geoMessage && (
                <p className="text-xs text-blue-800 font-medium">
                  {geoMessage}
                </p>
              )}
            </div>

            {/* Stop Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === "es"
                  ? "Nombre o referencia de la parada *"
                  : "Nome ou referência da parada *"}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder={
                  lang === "es"
                    ? "Ej: Empalme Ruta 27 Km 45 / Escuela N° 12"
                    : "Ex: Trevo Ruta 27 Km 45 / Escola N° 12"
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Locality */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === "es"
                  ? "Barrio o Localidad *"
                  : "Bairro ou Localidade *"}
              </label>
              <input
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                required
                placeholder={
                  lang === "es"
                    ? "Ej: Mandubí, Tranqueras, Vichadero, Lapuente..."
                    : "Ex: Mandubí, Tranqueras, Vichadero, Lapuente..."
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === "es" ? "Categoría de servicio" : "Categoria de serviço"}
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as TransitCategory)
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="urbano">Urbano (Ciudad de Rivera)</option>
                <option value="suburbano">Suburbano / Frontera</option>
                <option value="rural_interior">
                  Interior Profundo (Rural)
                </option>
                <option value="interdepartamental">Interdepartamental</option>
              </select>
            </div>

            {/* Shelter Toggle */}
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Umbrella className="w-4 h-4 text-teal-600" />
                {lang === "es"
                  ? "¿Tiene refugio / techo?"
                  : "Possui abrigo / teto?"}
              </span>
              <input
                type="checkbox"
                checked={hasShelter}
                onChange={(e) => setHasShelter(e.target.checked)}
                className="w-5 h-5 accent-emerald-600 rounded"
              />
            </label>

            {/* Optional Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === "es"
                  ? "Notas adicionales (opcional)"
                  : "Notas adicionais (opcional)"}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  lang === "es"
                    ? "Ej: Pasa Jota Turismo a las 07:15 y 14:30..."
                    : "Ex: Passa Jota Turismo às 07:15 e 14:30..."
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            {!isSupabaseConfigured && (
              <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                <CloudOff className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {lang === "es"
                    ? "Modo local/offline activo: la parada se guardará en tu dispositivo y aparecerá de inmediato en el mapa."
                    : "Modo local/offline ativo: a parada será salva no dispositivo e aparecerá imediatamente no mapa."}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold text-sm shadow-md transition-colors flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {lang === "es" ? "Guardar parada" : "Salvar parada"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
