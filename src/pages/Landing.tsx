import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { CASES, DISCLAIMER, GIFTS } from "../data/gifts";
import { StarIcon } from "../components/gifts/GiftArt";
import { AdSlot } from "../components/AdSlot";

const MINIGAMES = ["Crash", "Mines", "PvP", "Dice", "Монетка", "Колесо", "Tower", "Hi-Lo"];

const STATS: [string, string][] = [
  [`${GIFTS.length.toLocaleString("ru-RU")}`, "подарков"],
  [`${CASES.length}`, "кейсов"],
  [`${MINIGAMES.length}`, "мини-игр"],
  ["24/7", "онлайн"],
];

const FEATURES = [
  {
    title: "Кейсы и апгрейд",
    text: "Открывай кейсы, крути рулетку и улучшай дропы до редких подарков.",
    icon: "M20 7 9 18l-5-5 11-11 5 5ZM15 6l3 3",
  },
  {
    title: "Аукцион и маркет",
    text: "Торгуй коллекционными подарками и ловишь выгодные сделки.",
    icon: "M3 17l6-6 4 4 8-8M17 7h4v4",
  },
  {
    title: "Мини-игры",
    text: "Crash, Mines, Dice, Wheel и другие режимы — быстро и азартно.",
    icon: "M7 8h10a5 5 0 0 1 0 10H7A5 5 0 0 1 7 8Z",
  },
  {
    title: "Онлайн-профиль",
    text: "Аккаунт, баланс, инвентарь и прогресс сохраняются в облаке.",
    icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  },
];

export default function Landing() {
  const reduce = useReducedMotion();

  return (
    <div className="relative min-h-dvh overflow-hidden">
      {/* Фон задаётся глобально (GTA VI фото). Здесь только лёгкое затемнение для читаемости hero. */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,5,18,0.18)_0%,rgba(10,5,18,0.06)_35%,rgba(10,5,18,0.35)_100%)]" />

      {/* nav */}
      <header className="relative z-20 mx-auto flex max-w-[1300px] items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg border border-neon/30 bg-neon/10">
            <svg viewBox="0 0 24 24" className="size-4 text-neon" fill="currentColor">
              <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
            </svg>
          </span>
          <span className="text-[15px] font-extrabold tracking-tight">
            teleg<span className="text-neon">UP</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="#features"
            className="hidden rounded-full px-3.5 py-2 text-[13px] font-semibold text-white/50 transition-colors hover:text-white sm:block"
          >
            Функции
          </a>
          <Link
            to="/app"
            className="nav-pill rounded-full px-5 py-2 text-[13px] font-bold text-white"
          >
            Войти
          </Link>
        </div>
      </header>

      {/* hero */}
      <section className="relative z-10 flex min-h-[calc(100dvh-92px)] flex-col items-center justify-center px-4 pb-20">

        <div className="flex w-full max-w-[1100px] flex-col items-center gap-10 lg:flex-row lg:items-center lg:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 18, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-1 flex-col items-center text-center lg:items-start lg:text-left"
          >
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.6 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/60 backdrop-blur"
            >
              <span className="size-1.5 rounded-full bg-neon shadow-[0_0_10px_2px_rgba(255,106,43,0.8)] animate-neon-pulse" />
              Онлайн-игра · Telegram-подарки
            </motion.div>

            <h1 className="brand-mark font-display overflow-visible pb-[0.06em] text-[clamp(3.4rem,13vw,10rem)] font-black leading-[1] tracking-[-0.045em]">
              teleg<span className="brand-up">UP</span>
            </h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="mt-5 max-w-md text-balance-tight text-[15px] font-medium leading-relaxed text-white/70 md:text-[17px]"
            >
              Симулятор подарков в стиле Vice City. Кейсы, апгрейд, аукцион и маркет
              коллекционных подарков Telegram — в одном аккаунте.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65, duration: 0.7 }}
              className="mt-9 flex w-full max-w-[360px] flex-col gap-2.5 sm:max-w-none sm:flex-row sm:justify-start"
            >
              <Link
                to="/app"
                className="group relative inline-flex h-14 items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-gold via-neon to-sunset px-9 text-[15px] font-extrabold tracking-tight text-black shadow-[0_14px_46px_-14px_rgba(255,106,43,0.9)] transition-all hover:shadow-[0_18px_60px_-12px_rgba(255,46,147,0.9)] hover:-translate-y-0.5"
              >
                <span className="relative z-10">Войти</span>
                <svg viewBox="0 0 24 24" className="relative z-10 size-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M5 12h13M13 6l6 6-6 6" />
                </svg>
                {!reduce && (
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                )}
              </Link>
              <a
                href="#features"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-9 text-[15px] font-bold text-white/85 backdrop-blur transition-all hover:border-white/30 hover:bg-white/[0.09] hover:text-white"
              >
                Функции
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M12 5v14M6 13l6 6 6-6" />
                </svg>
              </a>
            </motion.div>

            {/* mini stats */}
            <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 text-center lg:justify-start">
              {STATS.map(([v, l]) => (
                <div key={l}>
                  <p className="font-display text-2xl font-black tabular-nums text-white/90">{v}</p>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/30">{l}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* обложка GTA VI — «плакат» с неоновой рамкой и лёгким покачиванием */}
          <motion.div
            initial={{ opacity: 0, y: 30, rotate: -2 }}
            animate={{ opacity: 1, y: 0, rotate: -1.5 }}
            transition={{ duration: 1, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative hidden w-[300px] shrink-0 sm:block lg:w-[360px]"
          >
            <div
              className="animate-gift-bob relative overflow-hidden rounded-[26px] border border-white/15 shadow-[0_40px_90px_-40px_rgba(255,46,147,0.7)]"
              style={{ transform: "rotate(-1.5deg)" }}
            >
              <img
                src="./art/gta6-cover.png"
                alt="Обложка GTA VI"
                className="w-full"
                loading="eager"
              />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(200deg,rgba(255,255,255,0.18)_0%,transparent_35%)]" />
              <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-sunset/30" />
            </div>
            {/* подпись-«бейдж» */}
            <div className="absolute -bottom-4 -left-4 rotate-3 rounded-full border border-white/15 bg-black/60 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/80 backdrop-blur">
              Vice City
            </div>
          </motion.div>
        </div>

        {/* banner: the hero is where most visitors land, so the top slot sits
            right under it rather than pushing the headline down */}
        <AdSlot id="top" className="relative z-10 mt-12 hidden w-full max-w-[728px] md:block" />

        {/* scroll cue */}
        <motion.div
          animate={{ y: [0, 7, 0], opacity: [0.25, 0.6, 0.25] }}
          transition={{ duration: 2.4, repeat: Infinity }}
          className="absolute bottom-8 flex flex-col items-center gap-2"
        >
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Scroll</span>
          <span className="h-8 w-px bg-gradient-to-b from-white/40 to-transparent" />
        </motion.div>
      </section>

      {/* features */}
      <section id="features" className="relative z-10 mx-auto max-w-[1200px] scroll-mt-16 px-5 pb-28 md:px-8">
        <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-neon/80">Функции</p>
            <h2 className="font-display text-[clamp(2rem,5vw,3.4rem)] font-black leading-none tracking-tight metal-text">
              Всё как в оригинале.
              <br />
              Только честнее.
            </h2>
          </div>
          <p className="max-w-sm text-[13.5px] leading-relaxed text-white/40">
            Полноценная песочница экономики подарков: кейсы, апгрейд и маркет.
            Прогресс синхронизируется с твоим аккаунтом.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ delay: i * 0.06, duration: 0.5 }}
              className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.045] p-5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-sunset/35 hover:bg-white/[0.07] hover:shadow-[0_24px_60px_-36px_rgba(255,46,147,0.9)]"
            >
              <div className="absolute -right-10 -top-10 size-32 rounded-full bg-sunset/[0.14] opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100" />
              <span className="mb-4 grid size-11 place-items-center rounded-2xl border border-white/12 bg-gradient-to-br from-neon/15 to-violet/15 text-neon">
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d={f.icon} />
                </svg>
              </span>
              <h3 className="mb-1.5 text-[15px] font-extrabold tracking-tight text-white/95">{f.title}</h3>
              <p className="text-[12.5px] leading-relaxed text-white/40">{f.text}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-center gap-6 rounded-3xl border border-white/8 bg-gradient-to-b from-white/[0.05] to-transparent p-8 text-center">
          <StarIcon className="size-7 text-neon" />
          <h3 className="max-w-xl font-display text-2xl font-black tracking-tight metal-text md:text-3xl">
            Готов начать с 500 звёзд?
          </h3>
          <Link
            to="/app"
            className="inline-flex h-13 items-center gap-2 rounded-full bg-gradient-to-r from-gold via-neon to-sunset px-9 py-3.5 text-[14px] font-extrabold text-black shadow-[0_14px_46px_-14px_rgba(255,106,43,0.9)] transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_60px_-12px_rgba(255,46,147,0.9)]"
          >
            Открыть дашборд
          </Link>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/6 px-5 py-8 text-center">
        <AdSlot id="footer" className="mb-6 w-full max-w-[320px]" />
        <p className="text-[12.5px] font-semibold text-white/35">{DISCLAIMER}</p>
        <p className="mt-1.5 text-[11px] text-white/20">
          telegUP — учебный проект. Не связан с Telegram, Fragment или VIRUS GAME BOT.
        </p>
      </footer>
    </div>
  );
}