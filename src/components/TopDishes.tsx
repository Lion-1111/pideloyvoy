import { Star } from "lucide-react"; export type TopDish = {
  title: string;
  subtitle?: string;
  label?: string;
  image: string;
  alt?: string;
  price?: number;
  description?: string;
};

type Props = {
  dishes: TopDish[];
  onOrder?: (dish: TopDish, index: number) => void;
  onPlay?: () => void;
};

export function TopDishes({ dishes, onOrder }: Props) {
  const top = dishes.slice(0, 5);
  if (top.length === 0) return null;
  return (
    <section id="mas-pedidos" className="scroll-mt-20 bg-[#1c1008] py-8 text-white md:py-12">
      <div className="mx-auto max-w-6xl px-4">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-amber-400">
          <Star className="mr-1 inline-block h-[1.1em] w-[1.1em] fill-current align-[-0.15em]" aria-hidden="true" /> Favoritos de la casa
        </p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-2xl font-extrabold leading-none md:text-4xl">Los más pedidos</h2>
          <p className="text-xs text-white/60 md:text-sm">Los 5 favoritos — no es todo el menú</p>
        </div>
        <div className="-mx-4 mt-5 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
          {top.map((dish, i) => {
            const name = dish.label ?? `${dish.title} ${dish.subtitle ?? ""}`.trim();
            return (
              <article
                key={`${name}-${i}`}
                className="w-[168px] shrink-0 snap-start overflow-hidden rounded-2xl bg-white/10 ring-1 ring-white/10 md:w-auto"
              >
                <div className="relative">
                  <img src={dish.image} alt={dish.alt ?? name} className="h-[118px] w-full object-cover md:h-[138px]" loading="lazy" />
                  <span className="absolute left-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-amber-400 text-base font-black text-[#1c1008] shadow">
                    {i + 1}
                  </span>
                  <span className="absolute bottom-2 left-2 rounded-full bg-[#e05a2b] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow">
                    <Star className="mr-1 inline-block h-[1.1em] w-[1.1em] fill-current align-[-0.15em]" aria-hidden="true" /> {i === 0 ? "El más pedido" : "Más pedido"}
                  </span>
                </div>
                <div className="p-3">
                  <h3 className="truncate text-sm font-extrabold leading-tight">{name}</h3>
                  {dish.description ? (
                    <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-white/60">{dish.description}</p>
                  ) : null}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    {dish.price ? (
                      <span className="text-sm font-extrabold text-amber-300">${dish.price}</span>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => onOrder?.(dish, i)}
                      className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#1c1008] transition hover:bg-amber-300"
                    >
                      Pedir +
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
