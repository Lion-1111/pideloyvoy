import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Heart, Sandwich, Stamp, UtensilsCrossed } from "lucide-react";

type Member = {
  name: string;
  email: string;
  offers: boolean;
  stamps: number;
  code: string;
  createdAt: string;
};

const STORAGE_KEY = "tacos-el-patron-recompensas";

export function RewardsSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [offers, setOffers] = useState(false);
  const [member, setMember] = useState<Member | null>(null);
  const [qr, setQr] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setMember(JSON.parse(saved) as Member);
    } catch {
      // Sin almacenamiento disponible se muestra el formulario.
    }
  }, []);

  useEffect(() => {
    if (!member) return;
    QRCode.toDataURL(member.code, { width: 220, margin: 1 })
      .then(setQr)
      .catch(() => setQr(""));
  }, [member]);

  function join(event: React.FormEvent) {
    event.preventDefault();
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    const next: Member = {
      name: name.trim(),
      email: email.trim(),
      offers,
      stamps: 0,
      code: `TP-${suffix}`,
      createdAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // La tarjeta se muestra aunque el navegador bloquee el guardado.
    }
    setMember(next);
  }

  function reset() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nada que limpiar.
    }
    setMember(null);
    setQr("");
  }

  return (
    <section id="recompensas" className="scroll-mt-[80px] bg-[#fdf3e3] px-[16px] py-[64px]">
      <div className="mx-auto w-full max-w-[560px] rounded-[28px] border border-orange-100 bg-white p-[28px] shadow-[0_24px_60px_rgba(60,30,5,0.14)] sm:p-[36px]">
        <div className="mx-auto flex h-[64px] w-[64px] items-center justify-center rounded-full bg-pink-100">
          <Heart className="h-[30px] w-[30px] fill-pink-500 text-pink-500" aria-hidden />
        </div>
        <h2 className="mt-[18px] text-center text-[28px] font-extrabold leading-[1.15] text-neutral-900">
          Empieza a ganar recompensas
        </h2>
        <p className="mt-[8px] text-center text-[17px] font-bold text-neutral-800">Tacos El Patrón</p>
        <p className="mt-[4px] text-center text-[15px] text-neutral-500">
          Colecciona sellos para ganar recompensas
        </p>

        <div className="mt-[24px] grid grid-cols-2 gap-[12px]">
          <div className="rounded-[18px] bg-orange-50 px-[14px] py-[18px] text-center">
            <div className="text-[30px] leading-none" aria-hidden><UtensilsCrossed className="mx-auto h-[1em] w-[1em]" /></div>
            <p className="mt-[10px] text-[20px] font-extrabold text-neutral-900">8 sellos</p>
            <p className="text-[14px] font-semibold text-orange-700">Taco gratis</p>
          </div>
          <div className="rounded-[18px] bg-pink-50 px-[14px] py-[18px] text-center">
            <div className="text-[30px] leading-none" aria-hidden><Sandwich className="mx-auto h-[1em] w-[1em]" /></div>
            <p className="mt-[10px] text-[20px] font-extrabold text-neutral-900">10 sellos</p>
            <p className="text-[14px] font-semibold text-pink-700">Burrito gratis</p>
          </div>
        </div>

        {member ? (
          <div className="mt-[26px] rounded-[20px] border border-dashed border-orange-300 bg-orange-50/60 p-[20px] text-center">
            <p className="text-[16px] font-bold text-neutral-900">¡Ya eres parte, {member.name}!</p>
            <p className="mt-[4px] text-[14px] text-neutral-600">Tu tarjeta de sellos</p>
            <p className="mt-[10px] text-[34px] font-extrabold leading-none text-neutral-900">
              {member.stamps}/10 <span className="text-[16px] font-bold text-neutral-500">sellos</span>
            </p>
            <div className="mx-auto mt-[16px] grid max-w-[300px] grid-cols-5 gap-[10px]">
              {Array.from({ length: 10 }).map((_, i) => (
                <span
                  key={i}
                  className={
                    i < member.stamps
                      ? "flex h-[44px] w-[44px] items-center justify-center rounded-full bg-orange-500 text-[18px] text-white"
                      : "flex h-[44px] w-[44px] items-center justify-center rounded-full border-2 border-dashed border-orange-300 bg-white text-[18px] text-orange-300"
                  }
                >
                  <Stamp className="inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" />
                </span>
              ))}
            </div>
            {qr ? (
              <img src={qr} alt={`Código QR de recompensas ${member.code}`} className="mx-auto mt-[18px] h-[150px] w-[150px] rounded-[14px] bg-white p-[8px]" />
            ) : null}
            <p className="mt-[12px] font-mono text-[18px] font-bold tracking-[2px] text-neutral-900">{member.code}</p>
            <p className="mt-[6px] text-[13px] leading-[1.5] text-neutral-500">
              Muestra este código en caja en cada visita para sumar tus sellos.
            </p>
            <button type="button" onClick={reset} className="mt-[14px] text-[13px] font-semibold text-orange-700 underline">
              Usar otro correo
            </button>
          </div>
        ) : (
          <form onSubmit={join} className="mt-[26px]">
            <label className="block text-[14px] font-bold text-neutral-800" htmlFor="recompensas-nombre">
              Tu nombre
            </label>
            <input
              id="recompensas-nombre"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="name"
              placeholder="Tu nombre"
              className="mt-[6px] h-[52px] w-full rounded-[14px] border border-neutral-200 bg-neutral-50 px-[16px] text-[16px] text-neutral-900 outline-none focus:border-orange-400 focus:bg-white"
            />
            <label className="mt-[16px] block text-[14px] font-bold text-neutral-800" htmlFor="recompensas-correo">
              Correo electrónico
            </label>
            <input
              id="recompensas-correo"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="tu@correo.com"
              className="mt-[6px] h-[52px] w-full rounded-[14px] border border-neutral-200 bg-neutral-50 px-[16px] text-[16px] text-neutral-900 outline-none focus:border-orange-400 focus:bg-white"
            />
            <p className="mt-[14px] text-[12.5px] leading-[1.55] text-neutral-500">
              Usaremos tu nombre y correo solo para gestionar tu tarjeta de sellos y tus recompensas de
              Tacos El Patrón. Tu tarjeta se guarda en este dispositivo; no compartimos tus datos con terceros.
            </p>
            <label className="mt-[14px] flex cursor-pointer items-start gap-[10px] text-[14px] font-medium text-neutral-700">
              <input
                type="checkbox"
                checked={offers}
                onChange={(e) => setOffers(e.target.checked)}
                className="mt-[2px] h-[18px] w-[18px] shrink-0 accent-orange-600"
              />
              Envíame por email ofertas de Tacos El Patrón
            </label>
            <button
              type="submit"
              className="mt-[20px] h-[56px] w-full rounded-full bg-[#e05a2b] text-[16px] font-extrabold text-white shadow-[0_12px_28px_rgba(224,90,43,0.35)] transition hover:bg-[#c94d22] active:scale-[0.99]"
            >
              Unirse al programa de fidelidad
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
