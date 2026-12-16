import { useEffect, useState } from "react";
export type Tema = "claro" | "oscuro";
export interface PortadaConfig { logo: string; foto: string; frase: string; videoActivo: boolean; videoUrl: string; colorPrincipal: string; colorAcento: string; tema: Tema; }
export const PORTADA_KEY = "pideloyvoy-portada-v1";
export const PORTADA_EVENT = "pideloyvoy-portada-actualizada";
export const portadaDefault: PortadaConfig = { logo: "", foto: "", frase: "Tacos, burritos y tortas al comal, listos para pedir.", videoActivo: false, videoUrl: "", colorPrincipal: "#111111", colorAcento: "#c45d2a", tema: "claro" };
const hex = (v: unknown, fallback: string) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
export function loadPortada(): PortadaConfig {
  if (typeof window === "undefined") return portadaDefault;
  try {
    const raw = window.localStorage.getItem(PORTADA_KEY);
    if (!raw) return portadaDefault;
    const p = JSON.parse(raw) as Partial<PortadaConfig>;
    return { logo: typeof p.logo === "string" ? p.logo : "", foto: typeof p.foto === "string" ? p.foto : "", frase: typeof p.frase === "string" && p.frase.trim() ? p.frase : portadaDefault.frase, videoActivo: p.videoActivo === true, videoUrl: typeof p.videoUrl === "string" ? p.videoUrl : "", colorPrincipal: hex(p.colorPrincipal, portadaDefault.colorPrincipal), colorAcento: hex(p.colorAcento, portadaDefault.colorAcento), tema: p.tema === "oscuro" ? "oscuro" : "claro" };
  } catch { return portadaDefault; } }
export function applyPortada(cfg: PortadaConfig) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = cfg.tema;
  root.classList.toggle("dark", cfg.tema === "oscuro");
  root.style.setProperty("--brand", cfg.colorPrincipal);
  root.style.setProperty("--brand-accent", cfg.colorAcento); }
export function savePortada(cfg: PortadaConfig): boolean {
  applyPortada(cfg);
  try { window.localStorage.setItem(PORTADA_KEY, JSON.stringify(cfg)); } catch { return false; }
  window.dispatchEvent(new CustomEvent(PORTADA_EVENT, { detail: cfg }));
  return true; }
export function usePortada() {
  const [cfg, setCfg] = useState<PortadaConfig>(portadaDefault);
  useEffect(() => {
    const sync = () => { const next = loadPortada(); setCfg(next); applyPortada(next); };
    sync();
    window.addEventListener(PORTADA_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(PORTADA_EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);
  const update = (patch: Partial<PortadaConfig>) => { const next = { ...loadPortada(), ...patch }; setCfg(next); return savePortada(next); };
  return { cfg, update }; }
/** Reduce la imagen antes de guardarla en localStorage (sin backend nuevo). */
export async function imageToDataUrl(file: File, maxSize: number): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = url; });
    const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return file.type === "image/png" ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.82);
  } finally { URL.revokeObjectURL(url); } }
