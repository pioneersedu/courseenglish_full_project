"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faChevronDown,
  faCircleQuestion,
  faHouse,
  faPhone,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import {
  faFacebookF,
  faInstagram,
  faLinkedinIn,
  faWhatsapp,
  faXTwitter,
} from "@fortawesome/free-brands-svg-icons";

import {
  MOBILE_SOCIAL_LINKS,
  getDesktopTopNav,
  getLanguages,
  getMobileCurrencies,
  getMobileDrawerLinks,
  getMobileLegalLinks,
  getMobilePromoText,
  getMobileQuickLinks,
} from "@/lib/site-nav";
import { useLocale } from "@/components/providers/locale-provider";
import { useCurrency } from "@/components/providers/currency-provider";
import { mapNavCurrencies, CurrencyIcon } from "@/lib/format-currency";

function useDismiss(ref, onClose) {
  useEffect(() => {
    function onClick(event) {
      if (!ref.current) return;
      if (!ref.current.contains(event.target)) onClose?.();
    }

    function onEsc(event) {
      if (event.key === "Escape") onClose?.();
    }

    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onEsc);

    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, [ref, onClose]);
}

const DRAWER_ANIM_MS = 340;

export default function MobileHeader() {
  const pathname = usePathname();
  const { direction, language, messages, setLanguage, t } = useLocale();
  const { currency, setCurrency, currencies: apiCurrencies } = useCurrency();
  const isRtl = direction === "rtl";
  const [menuState, setMenuState] = useState("closed");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [activeChip, setActiveChip] = useState(null);
  const [thumb, setThumb] = useState({ width: 0, left: 0 });

  const chipsRef = useRef(null);
  const chipRefs = useRef({});
  const trackRef = useRef(null);
  const panelRef = useRef(null);

  const openMenu = useCallback(() => {
    setMenuState("open");
  }, []);

  const closeMenu = useCallback(() => {
    setMenuState((current) => (current === "open" ? "closing" : current));
  }, []);

  useDismiss(panelRef, closeMenu);

  const chips = useMemo(() => getDesktopTopNav(messages).slice(0, 4), [messages]);
  const homeChipHref = chips[0]?.href;

  const isChipActive = (href, external = false) => {
    if (external) return false;
    if (pathname === "/" && href === homeChipHref) return true;
    const path = href.split("#")[0];
    if (path && path !== "/" && pathname?.startsWith(path)) return true;
    return activeChip === href;
  };

  useEffect(() => {
    if (pathname === "/") {
      setActiveChip(homeChipHref ?? null);
      return;
    }

    const matched = chips.find((chip) => {
      if (chip.external) return false;
      const path = chip.href.split("#")[0];
      return path && path !== "/" && pathname?.startsWith(path);
    });

    setActiveChip(matched?.href ?? homeChipHref ?? null);
  }, [pathname, chips, homeChipHref]);
  const languages = useMemo(() => getLanguages(messages), [messages]);
  const currencies = useMemo(
    () => mapNavCurrencies(apiCurrencies, getMobileCurrencies(messages), language),
    [apiCurrencies, messages, language]
  );
  const drawerLinks = useMemo(() => getMobileDrawerLinks(messages), [messages]);
  const quickLinks = useMemo(() => getMobileQuickLinks(messages), [messages]);
  const legalLinks = useMemo(() => getMobileLegalLinks(messages), [messages]);
  const promoText = useMemo(() => getMobilePromoText(messages), [messages]);

  useEffect(() => {
    if (menuState !== "closing") return undefined;
    const timer = window.setTimeout(() => setMenuState("closed"), DRAWER_ANIM_MS);
    return () => window.clearTimeout(timer);
  }, [menuState]);

  useEffect(() => {
    document.body.style.overflow = menuState !== "closed" ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuState]);

  useEffect(() => {
    const container = chipsRef.current;
    if (!container) return;

    const updateThumb = (customLeft) => {
      const track = trackRef.current;
      if (!track) return;

      const trackWidth = track.clientWidth;
      const scrollWidth = container.scrollWidth;
      const clientWidth = container.clientWidth;
      const scrollLeft = customLeft ?? container.scrollLeft;
      const thumbWidth = Math.max(
        32,
        Math.min(80, (clientWidth / scrollWidth) * trackWidth)
      );
      const maxLeft = Math.max(0, trackWidth - thumbWidth);
      const left =
        scrollWidth > clientWidth
          ? (scrollLeft / (scrollWidth - clientWidth)) * maxLeft
          : 0;

      setThumb({ width: thumbWidth, left });
    };

    updateThumb();
    const onScroll = () => updateThumb();
    container.addEventListener("scroll", onScroll, { passive: true });

    const resizeObserver = new ResizeObserver(() => updateThumb());
    resizeObserver.observe(container);

    return () => {
      container.removeEventListener("scroll", onScroll);
      resizeObserver.disconnect();
    };
  }, []);

  const activateChip = (href) => {
    setActiveChip(href);

    const container = chipsRef.current;
    const target = chipRefs.current[href];
    if (!container || !target) return;

    const containerWidth = container.clientWidth;
    const targetCenter = target.offsetLeft + target.offsetWidth / 2;
    const nextLeft =
      href === (chips[0]?.href || "/")
        ? 0
        : Math.max(0, targetCenter - containerWidth / 2);

    container.scrollTo({
      left: nextLeft,
      behavior: "smooth",
    });
  };

  const quickIconMap = {
    home: faHouse,
    phone: faPhone,
    question: faCircleQuestion,
    faq: faCircleQuestion,
  };

  const socialIconMap = {
    linkedin: faLinkedinIn,
    facebook: faFacebookF,
    instagram: faInstagram,
    twitter: faXTwitter,
  };

  const activeLanguage =
    languages.find((item) => item.code === language) || languages[0];
  const activeCurrency =
    currencies.find((item) => item.code === currency) || currencies[0];

  return (
    <>
      <header className="block w-full" dir={direction}>
        <div className="flex items-center justify-center bg-[#1E6FBC] px-4 py-3 text-center text-sm leading-5 text-white">
          <div>
            <img
              src="/assets/icons/dscount-top.svg"
              alt={t("pages.coursesat.mobile.discount_icon", "discount icon")}
              className="h-10 w-10"
              loading="lazy" decoding="async"
            />
          </div>
          <div className="px-4">{promoText}</div>
        </div>

        <div className="bg-[#135FAE] text-white">
          <div
            className={`flex items-center justify-between px-3 py-3 ${
              isRtl ? "flex-row-reverse" : ""
            }`}
          >
            <button
              type="button"
              aria-label={t("pages.coursesat.mobile.open_menu", "Open menu")}
              onClick={openMenu}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/20 ring-4 ring-white/10 hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <FontAwesomeIcon icon={faBars} className="h-5 w-5" />
            </button>

            <Link
              href="/"
              aria-label={t("layouts.navbar.main_nav.home", "Home")}
              className="flex flex-col items-center"
            >
              <img
                src="/assets/logo/logo-white.png"
                alt={t("pages.coursesat.shared.brand", "CourseEnglish")}
                className="h-12 w-auto"
                loading="lazy" decoding="async"
              />
            </Link>

            <Link
              href="https://wa.me/966550027268"
              aria-label={t(
                "pages.coursesat.mobile.contact_whatsapp",
                "Contact via WhatsApp"
              )}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-[#25D366] ring-4 ring-white/10 hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <FontAwesomeIcon
                icon={faWhatsapp}
                className="h-10 w-10 text-2xl text-white"
              />
            </Link>
          </div>

          <div className="px-2 pb-5">
            <div
              className="chips-scroll relative flex gap-4 overflow-x-auto pb-3"
              ref={chipsRef}
            >
              {chips.map((chip) => (
                <Chip
                  key={chip.href}
                  href={chip.href}
                  external={chip.external}
                  active={isChipActive(chip.href, chip.external)}
                  onClick={() => activateChip(chip.href)}
                  innerRef={(element) => {
                    if (element) chipRefs.current[chip.href] = element;
                  }}
                >
                  {chip.label}
                </Chip>
              ))}
            </div>
            <div className="relative mt-2 w-full">
              <div
                ref={trackRef}
                className="pointer-events-none h-2.5 w-full rounded-full bg-[#2a7dc6]"
              >
                <div
                  className="absolute h-2.5 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.6)]"
                  style={{
                    width: `${thumb.width}px`,
                    transform: `translateX(${thumb.left}px)`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {menuState !== "closed" && typeof document !== "undefined"
          ? createPortal(
              <div className="fixed inset-0 z-[300]">
                <button
                  type="button"
                  aria-label={t("pages.coursesat.mobile.close_menu", "Close menu backdrop")}
                  onClick={closeMenu}
                  className={`mobile-drawer-backdrop absolute inset-0 bg-[#0a2f57]/75 ${
                    menuState === "closing"
                      ? "mobile-drawer-backdrop-out"
                      : "mobile-drawer-backdrop-in"
                  }`}
                />

                <div
                  ref={panelRef}
                  className={`mobile-drawer-panel fixed bottom-0 z-[301] flex max-h-[92vh] flex-col overflow-hidden bg-[#135FAE] text-white shadow-2xl ${
                    isRtl
                      ? "left-14 right-0 rounded-tl-[32px] rounded-bl-[32px]"
                      : "left-0 right-14 rounded-tr-[32px] rounded-br-[32px]"
                  } ${
                    menuState === "closing"
                      ? isRtl
                        ? "mobile-drawer-panel-out-rtl"
                        : "mobile-drawer-panel-out-ltr"
                      : isRtl
                        ? "mobile-drawer-panel-in-rtl"
                        : "mobile-drawer-panel-in-ltr"
                  }`}
                >
              <div className="flex shrink-0 justify-end px-3 py-3">
                <button
                  type="button"
                  aria-label={t("pages.coursesat.mobile.close_menu", "Close menu")}
                  onClick={closeMenu}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/20 ring-4 ring-white/10 transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <FontAwesomeIcon icon={faXmark} className="h-5 w-5" />
                </button>
              </div>

              <div className="overflow-y-auto px-3 pb-6">
              <div className="mb-4 grid grid-cols-3 gap-3">
                {quickLinks.map((item) => (
                  <Tile
                    key={item.href}
                    href={item.href}
                    label={item.label}
                    icon={quickIconMap[item.icon] || faCircleQuestion}
                    onNavigate={closeMenu}
                  />
                ))}
              </div>

              <div className="space-y-2">
                {drawerLinks.map((item) => (
                  <MenuButton
                    key={item.href}
                    href={item.href}
                    external={item.external}
                    onNavigate={closeMenu}
                  >
                    {item.label}
                  </MenuButton>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <Dropdown
                  direction={direction}
                  label={activeLanguage?.label || t("layouts.navbar.dropdowns.language.en", "English")}
                  icon={
                    <img loading="lazy" decoding="async"
                      src={activeLanguage?.flag || "/assets/flags/gb.svg"}
                      alt=""
                      className="h-4 w-6 rounded-[2px] object-cover ring-1 ring-white/20"
                    />
                  }
                  open={languageOpen}
                  setOpen={(nextValue) => {
                    setLanguageOpen(nextValue);
                    if (nextValue) setCurrencyOpen(false);
                  }}
                >
                  {languages.map((item) => (
                    <DropdownOption
                      key={item.code}
                      onClick={() => {
                        setLanguage(item.code);
                        setLanguageOpen(false);
                      }}
                      selected={language === item.code}
                      icon={
                        <img loading="lazy" decoding="async"
                          src={item.flag}
                          alt=""
                          className="h-4 w-6 rounded-[2px] object-cover"
                        />
                      }
                      label={item.label}
                    />
                  ))}
                </Dropdown>

                <Dropdown
                  direction={direction}
                  label={activeCurrency?.label || t("layouts.navbar.dropdowns.currency.sar.name", "Saudi Riyal")}
                  icon={
                    <CurrencyIcon
                      currency={currency}
                      activeCurrency={activeCurrency}
                      className="h-4 w-4"
                    />
                  }
                  open={currencyOpen}
                  setOpen={(nextValue) => {
                    setCurrencyOpen(nextValue);
                    if (nextValue) setLanguageOpen(false);
                  }}
                  scrollable
                >
                  {currencies.map((item) => (
                    <DropdownOption
                      key={item.code}
                      onClick={() => {
                        setCurrency(item.code);
                        setCurrencyOpen(false);
                      }}
                      selected={currency === item.code}
                      icon={
                        <CurrencyIcon
                          currency={item.code}
                          activeCurrency={item}
                          className="h-4 w-4"
                        />
                      }
                      label={item.label}
                    />
                  ))}
                </Dropdown>
              </div>

              <div className="mx-auto mt-5 flex items-center justify-center gap-3">
                {MOBILE_SOCIAL_LINKS.map((item) => (
                  <Social
                    key={item.platform}
                    href={item.href}
                    icon={socialIconMap[item.platform] || faLinkedinIn}
                    label={item.platform}
                  />
                ))}
              </div>

              <div className="mt-4 flex items-center justify-center gap-4 text-[12px] opacity-90">
                {legalLinks.map((item, index) => (
                  <span key={item.href} className="flex items-center gap-4">
                    <Link href={item.href} onClick={closeMenu}>{item.label}</Link>
                    {index < legalLinks.length - 1 ? <span>•</span> : null}
                  </span>
                ))}
              </div>
              </div>
            </div>
              </div>,
              document.body
            )
          : null}
      </header>
      <style jsx global>{`
        @keyframes mobileDrawerBackdropIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes mobileDrawerBackdropOut {
          from {
            opacity: 1;
          }
          to {
            opacity: 0;
          }
        }

        @keyframes mobileDrawerPanelInLtr {
          from {
            opacity: 0.92;
            transform: translateX(-100%);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes mobileDrawerPanelOutLtr {
          from {
            opacity: 1;
            transform: translateX(0);
          }
          to {
            opacity: 0.92;
            transform: translateX(-100%);
          }
        }

        @keyframes mobileDrawerPanelInRtl {
          from {
            opacity: 0.92;
            transform: translateX(100%);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes mobileDrawerPanelOutRtl {
          from {
            opacity: 1;
            transform: translateX(0);
          }
          to {
            opacity: 0.92;
            transform: translateX(100%);
          }
        }

        .mobile-drawer-backdrop-in {
          animation: mobileDrawerBackdropIn 280ms ease-out both;
        }

        .mobile-drawer-backdrop-out {
          animation: mobileDrawerBackdropOut 280ms ease-in both;
        }

        .mobile-drawer-panel-in-ltr {
          animation: mobileDrawerPanelInLtr ${DRAWER_ANIM_MS}ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .mobile-drawer-panel-out-ltr {
          animation: mobileDrawerPanelOutLtr ${DRAWER_ANIM_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both;
        }

        .mobile-drawer-panel-in-rtl {
          animation: mobileDrawerPanelInRtl ${DRAWER_ANIM_MS}ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .mobile-drawer-panel-out-rtl {
          animation: mobileDrawerPanelOutRtl ${DRAWER_ANIM_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both;
        }

        @media (prefers-reduced-motion: reduce) {
          .mobile-drawer-backdrop-in,
          .mobile-drawer-backdrop-out,
          .mobile-drawer-panel-in-ltr,
          .mobile-drawer-panel-out-ltr,
          .mobile-drawer-panel-in-rtl,
          .mobile-drawer-panel-out-rtl {
            animation: none;
          }
        }
      `}</style>
      <style jsx>{`
        .chips-scroll {
          scrollbar-width: none;
        }

        .chips-scroll::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </>
  );
}

function Chip({ href, children, active, onClick, innerRef, external = false }) {
  const className = `whitespace-nowrap rounded-full border-2 px-4 py-1.5 text-[13px] font-medium transition focus:outline-none ${
    active
      ? "border-white text-white"
      : "border-transparent text-white/90 hover:text-white"
  }`;

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onClick}
        ref={innerRef}
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} onClick={onClick} ref={innerRef} className={className}>
      {children}
    </Link>
  );
}

function Tile({ href, label, icon, onNavigate }) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="flex flex-col items-center justify-center gap-1 rounded-xl bg-white/10 px-3 py-4 text-center ring-1 ring-white/15 hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <FontAwesomeIcon icon={icon} className="h-5 w-5" />
      <span className="text-[12px]">{label}</span>
    </Link>
  );
}

function MenuButton({ href, children, onNavigate, external = false }) {
  const className =
    "flex items-center rounded-xl bg-white/10 px-4 py-3 text-[15px] hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white";

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onNavigate}
        className={className}
      >
        <span className="w-full text-start">{children}</span>
      </a>
    );
  }

  return (
    <Link href={href} onClick={onNavigate} className={className}>
      <span className="w-full text-start">{children}</span>
    </Link>
  );
}

function Dropdown({ children, direction, icon, label, open, setOpen, scrollable = false }) {
  return (
    <div className="relative z-[60]">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between rounded-lg bg-white/10 px-3 py-3 ring-1 ring-white/15 hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        aria-haspopup="listbox"
        aria-expanded={open}
        dir={direction}
      >
        <span className="inline-flex items-center gap-2 text-sm">
          {icon}
          {label}
        </span>
        <FontAwesomeIcon
          icon={faChevronDown}
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="absolute left-0 right-0 z-[9999] mt-1 overflow-hidden rounded-lg bg-white text-slate-800 shadow-lg ring-1 ring-black/10">
          <div
            className={
              scrollable
                ? "max-h-[10.75rem] overflow-y-auto overscroll-contain [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]"
                : undefined
            }
          >
            {children}
          </div>
        </div>
      )}
    </div>
  );
}

function DropdownOption({ onClick, icon, label, selected = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50"
      role="option"
      aria-selected={selected}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function Social({ href, icon, label }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <FontAwesomeIcon icon={icon} className="h-4 w-4" />
    </Link>
  );
}
