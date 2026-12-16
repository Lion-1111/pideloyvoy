import {
  useCallback,
  useEffect,
  useState,
  createContext,
  useContext,
} from "react"
import type { ComponentProps, KeyboardEvent } from "react"
import useEmblaCarousel from "embla-carousel-react"
import type { UseEmblaCarouselType } from "embla-carousel-react"
import { ArrowRightIcon } from "lucide-react"

export type DishShowcaseItem = {
  id: number
  title: string
  img: string
  imgAlt: string
  userAvatar: string
  userName: string
  userComment: string
}

export type DishShowcaseCarouselProps = {
  dishes?: DishShowcaseItem[]
  heading?: string
  description?: string
  primaryCtaLabel?: string
  secondaryCtaLabel?: string
  primaryCtaHref?: string
  secondaryCtaHref?: string
  autoplayDelay?: number
  className?: string
}

type CarouselApi = UseEmblaCarouselType[1]
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>
type CarouselProps = {
  opts?: UseCarouselParameters[0]
  setApi?: (api: CarouselApi) => void
}

const CarouselContext = createContext<{
  carouselRef: ReturnType<typeof useEmblaCarousel>[0]
} | null>(null)

const useCarousel = () => {
  const context = useContext(CarouselContext)
  if (!context) {
    throw new Error("useCarousel must be used within a <Carousel />")
  }
  return context
}

const Carousel = ({
  opts,
  setApi,
  className = "",
  children,
  ...props
}: ComponentProps<"div"> & CarouselProps) => {
  const [carouselRef, api] = useEmblaCarousel({ ...opts, axis: "x" })

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault()
        api?.scrollPrev()
      } else if (event.key === "ArrowRight") {
        event.preventDefault()
        api?.scrollNext()
      }
    },
    [api]
  )

  useEffect(() => {
    if (!api || !setApi) return
    setApi(api)
  }, [api, setApi])

  return (
    <CarouselContext.Provider value={{ carouselRef }}>
      <div
        onKeyDownCapture={handleKeyDown}
        className={`relative ${className}`}
        role="region"
        aria-roledescription="carousel"
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  )
}

const CarouselContent = ({
  className = "",
  ...props
}: ComponentProps<"div">) => {
  const { carouselRef } = useCarousel()
  return (
    <div ref={carouselRef} className="overflow-hidden">
      <div className={`-ml-4 flex ${className}`} {...props} />
    </div>
  )
}

const CarouselItem = ({
  className = "",
  ...props
}: ComponentProps<"div">) => {
  return (
    <div
      role="group"
      aria-roledescription="slide"
      className={`min-w-0 shrink-0 grow-0 basis-full pl-4 ${className}`}
      {...props}
    />
  )
}

const DEFAULT_DISHES: DishShowcaseItem[] = [
  {
    id: 1,
    title: "Tacos de Asada al Carbón",
    img: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800&q=85&auto=format",
    imgAlt: "Tacos de carne asada al carbón con cilantro y cebolla",
    userAvatar:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&q=80&auto=format",
    userName: "Sofía M.",
    userComment:
      "“La carne al carbón y la tortilla recién hecha son otro nivel. ¡Mis favoritos!”",
  },
  {
    id: 2,
    title: "Tacos al Pastor",
    img: "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=800&q=85&auto=format",
    imgAlt: "Tacos al pastor con piña asada y salsa verde",
    userAvatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&q=80&auto=format",
    userName: "Carlos R.",
    userComment:
      "“El marinado del pastor con piña asada y salsa de habanero está brutal.”",
  },
  {
    id: 3,
    title: "Burritos Bien Ricos",
    img: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=800&q=85&auto=format",
    imgAlt: "Burrito relleno de carne asada, frijoles y guacamole",
    userAvatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&q=80&auto=format",
    userName: "Valeria G.",
    userComment:
      "“Enormes, bien servidos y con el toque perfecto del comal. Valen cada peso.”",
  },
  {
    id: 4,
    title: "Quesabirrias con Consomé",
    img: "https://images.unsplash.com/photo-1613514785940-daed07799d9b?w=800&q=85&auto=format",
    imgAlt: "Quesabirrias doradas acompañadas de consomé caliente",
    userAvatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&q=80&auto=format",
    userName: "Diego L.",
    userComment:
      "“Crujientes, llenas de queso y el consomé tiene un sabor casero increíble.”",
  },
  {
    id: 5,
    title: "Tortas Cubanas",
    img: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=800&q=85&auto=format",
    imgAlt: "Torta cubana artesanal recién preparada",
    userAvatar:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&q=80&auto=format",
    userName: "Fernanda T.",
    userComment:
      "“Pan crujiente por fuera, suave por dentro y súper bien reportada.”",
  },
]

export function DishShowcaseCarousel({
  dishes = DEFAULT_DISHES,
  heading = "Saborea el auténtico toque del Patrón",
  description = "Desde tacos de asada al carbón hasta quesabirrias con consomé, cada platillo se prepara al momento con tortillas hechas a mano y salsas de molcajete.",
  primaryCtaLabel = "Ordenar ahora",
  secondaryCtaLabel = "Ver menú completo",
  primaryCtaHref = "#menu",
  secondaryCtaHref = "#menu",
  autoplayDelay = 3200,
  className = "",
}: DishShowcaseCarouselProps) {
  const [mainApi, setMainApi] = useState<CarouselApi>()
  const [thumbApi, setThumbApi] = useState<CarouselApi>()
  const [commentsApi, setCommentsApi] = useState<CarouselApi>()
  const [current, setCurrent] = useState(0)

  // Keep the three carousels in sync, whichever one the user interacts with.
  useEffect(() => {
    const apis = [mainApi, thumbApi, commentsApi]
    const cleanups: Array<() => void> = []

    apis.forEach((api) => {
      if (!api) return

      const onSelect = () => {
        const selectedIndex = api.selectedScrollSnap()
        setCurrent(selectedIndex)
        apis.forEach((other) => {
          if (other && other !== api) other.scrollTo(selectedIndex)
        })
      }

      api.on("select", onSelect)
      cleanups.push(() => api.off("select", onSelect))
    })

    return () => cleanups.forEach((cleanup) => cleanup())
  }, [mainApi, thumbApi, commentsApi])

  // Autoplay loop
  useEffect(() => {
    if (!mainApi || autoplayDelay <= 0) return
    const timer = window.setInterval(() => {
      mainApi.scrollNext()
    }, autoplayDelay)
    return () => window.clearInterval(timer)
  }, [mainApi, autoplayDelay])

  const handleThumbClick = useCallback(
    (index: number) => {
      mainApi?.scrollTo(index)
    },
    [mainApi]
  )

  return (
    <section
      className={`overflow-x-hidden bg-manteca py-16 sm:py-20 lg:py-24 border-b border-carb/10 ${className}`}
    >
      <div className="mx-auto flex h-full max-w-7xl flex-col gap-12 px-6 lg:px-10">
        {/* Top Row: Heading + Main Dish Carousel */}
        <div className="grid grid-cols-1 items-center gap-8 gap-y-12 lg:grid-cols-5">
          <div className="flex w-full flex-col justify-center gap-5 max-lg:items-center lg:col-span-3">
            <span className="text-xs font-semibold tracking-[0.25em] uppercase text-terra">
              Especialidades de la Casa
            </span>
            <h2 className="font-display text-4xl leading-[0.95] text-carb text-balance max-lg:text-center sm:text-5xl lg:text-6xl">
              {heading}
            </h2>

            <p className="max-w-xl text-lg text-carb/70 font-light leading-relaxed max-lg:text-center">
              {description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={primaryCtaHref}
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-terra px-7 py-3.5 text-sm font-bold text-manteca shadow-lg shadow-terra/25 transition-all duration-300 hover:bg-terra/90"
              >
                {primaryCtaLabel}
                <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
              </a>
              <a
                href={secondaryCtaHref}
                className="inline-flex items-center rounded-full bg-terra/10 px-7 py-3.5 text-sm font-bold text-terra transition-colors duration-200 hover:bg-terra/20"
              >
                {secondaryCtaLabel}
              </a>
            </div>
          </div>

          <Carousel
            className="w-full lg:col-span-2"
            setApi={setMainApi}
            opts={{ loop: true }}
          >
            <CarouselContent>
              {dishes.map((item) => (
                <CarouselItem
                  key={item.id}
                  className="flex w-full items-center justify-center"
                >
                  <div className="relative size-72 sm:size-88 rounded-full overflow-hidden shadow-2xl border-4 border-terra/20 bg-carb/5">
                    <img
                      src={item.img}
                      alt={item.imgAlt}
                      className="size-full object-cover"
                    />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        </div>

        {/* Bottom Row: Thumbnail Strip + Synced Customer Comments */}
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-5 lg:gap-16">
          <Carousel
            className="relative w-full max-lg:order-2 lg:col-span-3"
            setApi={setThumbApi}
            opts={{ loop: true }}
          >
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-manteca via-manteca/80 to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-manteca via-manteca/80 to-transparent" />
            <CarouselContent className="my-1 flex">
              {dishes.map((item, index) => (
                <CarouselItem
                  key={item.id}
                  className="basis-1/2 cursor-pointer items-center sm:basis-1/3 md:basis-1/4 lg:basis-1/3 xl:basis-1/4"
                  onClick={() => handleThumbClick(index)}
                >
                  <div className="relative flex h-33 items-center justify-center">
                    <div
                      className={`absolute bottom-0 z-0 transition-colors duration-300 ${
                        current === index ? "text-terra" : "text-carb/15"
                      }`}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="161"
                        height="92"
                        viewBox="0 0 161 92"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M0.682517 80.6118L0.501193 39.6946C0.480127 34.9409 3.80852 30.8294 8.46241 29.8603L148.426 0.713985C154.636 -0.579105 160.465 4.16121 160.465 10.504V80.7397C160.465 86.2674 155.98 90.7465 150.453 90.7397L10.6701 90.5674C5.16936 90.5607 0.706893 86.1125 0.682517 80.6118Z"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </div>
                    <img
                      src={item.img}
                      alt={item.imgAlt}
                      className="relative z-10 size-24 rounded-full object-cover shadow-md border-2 border-manteca"
                    />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>

          <Carousel
            className="flex w-full items-center justify-center lg:col-span-2"
            setApi={setCommentsApi}
            opts={{ loop: true }}
          >
            <CarouselContent>
              {dishes.map((item) => (
                <CarouselItem
                  key={item.id}
                  className="flex h-full min-h-14 w-full items-center justify-center gap-4 px-6"
                >
                  <img
                    src={item.userAvatar}
                    alt={item.userName}
                    className="size-11 shrink-0 rounded-full object-cover border-2 border-manteca shadow-md"
                  />
                  <div className="hidden h-8 w-0.5 shrink-0 rounded-full bg-terra sm:block" />
                  <p className="text-sm sm:text-base text-carb/80 italic">
                    {item.userComment}
                  </p>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        </div>
      </div>
    </section>
  )
}

