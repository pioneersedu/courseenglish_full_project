"use client";

import { useMemo, useState, useCallback, Suspense, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch, faChevronUp, faChevronDown } from "@fortawesome/free-solid-svg-icons";
import LanguageInstitutesHeroSearch from "@/components/shared/language-institutes-hero-search";
import HeroDropdown from "@/components/shared/hero-dropdown";
import HeroDatePicker from "@/components/shared/hero-date-picker";
import InstituteCard from "@/components/shared/institute-card";
import SortDropdown from "@/components/shared/sort-dropdown";
import DesktopHeader from "@/components/desktop/desktop-header";
import DesktopFooter from "@/components/desktop/desktop-footer";
import { mapCourseTypeOptions } from "@/lib/hero-search-data";
import {
    applyDestinationsToSearchParams,
    buildDestinationLabel,
    parseLegacyDestinationParams,
} from "@/lib/institute-search-targets";
import { useLocale } from "@/components/providers/locale-provider";
import { useCounselorBookingUrlAge } from "@/hooks/use-counselor-booking-url-age";
import { useAgentBookingUrlAge } from "@/hooks/use-agent-booking-url-age";
import { useLanguageInstitutesList } from "@/hooks/use-language-institutes-list";
import { appendReferralQuery } from "@/lib/referral";
import { appendAgentBookingParams } from "@/lib/agent-booking-context";
import { appendCounselorBookingParams } from "@/lib/counselor-booking-context";

const DEFAULT_BASE_PATH = "/language-institutes";
const DEFAULT_PAGE_KEY = "language_institutes";

function parseQueryDate(dateString) {
    if (!dateString) return null;
    const [y, m, d] = String(dateString).split("-").map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
}

function formatLocalDate(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

// -- Hero Component --
function LanguageInstitutesHero({ searchData, basePath = DEFAULT_BASE_PATH, pageKey = DEFAULT_PAGE_KEY }) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const searchBarRef = useRef(null);
    const data = searchData;
    const { language, t } = useLocale();
    const isArabic = language === "ar";
    const page = t(`pages.${pageKey}`, {});
    const fallbackPage = t("pages.language_institutes", {});
    const hero = page?.hero || fallbackPage?.hero || {};
    const labels = hero?.labels || fallbackPage?.hero?.labels || {};

    const [destinations, setDestinations] = useState([]);
    const [courseType, setCourseType] = useState(null);
    const [weeks, setWeeks] = useState(12);
    const [startDate, setStartDate] = useState(null);

    useEffect(() => {
        if (!data) return;
        setDestinations(parseLegacyDestinationParams(searchParams, data, isArabic));

        const typeParam = searchParams.get('course_type');
        if (typeParam) {
            setCourseType(typeParam);
        }

        const weeksParam = searchParams.get('weeks');
        if (weeksParam) setWeeks(parseInt(weeksParam));

        const dateParam = searchParams.get('start_date');
        if (dateParam) {
            const parsed = parseQueryDate(dateParam);
            if (parsed) setStartDate(parsed);
        }

    }, [data, searchParams, isArabic]);

    const courseTypesOptions = mapCourseTypeOptions(data?.course_types, language);

    const heroTitle = hero?.heading || t("pages.language_institutes.hero.heading");
    const heroSubtitle = hero?.subheading || t("pages.language_institutes.hero.subheading");

    const handleSearch = useCallback((nextDestinations = destinations) => {
        const params = new URLSearchParams();
        applyDestinationsToSearchParams(params, nextDestinations);

        if (courseType) params.set('course_type', courseType);
        if (weeks) params.set('weeks', weeks);
        if (startDate) params.set('start_date', formatLocalDate(startDate));

        appendCounselorBookingParams(params, searchParams);
        appendAgentBookingParams(params, searchParams);
        appendReferralQuery(params);
        router.push(`${basePath}?${params.toString()}`);
    }, [router, destinations, courseType, weeks, startDate, searchParams, basePath]);

    const handleDestinationSelect = useCallback((selection) => {
        const next = selection ? [selection] : [];
        setDestinations(next);
        handleSearch(next);
    }, [handleSearch]);

    const weeksOptions = useMemo(
        () =>
            Array.from({ length: 52 }, (_, i) => {
                const n = i + 1;
                return {
                    label: isArabic ? `${n} أسبوع` : `${n} Week${n === 1 ? "" : "s"}`,
                    value: n,
                };
            }),
        [isArabic]
    );

    return (
        <section className="relative flex flex-col items-center justify-center bg-gradient-to-b from-white/40 via-[#E0EFF8] to-white/60 px-4 pt-20 pb-10">
            <h1 className="mb-4 text-3xl font-bold text-[#0F172A] md:text-5xl whitespace-pre-line text-center">
                {heroTitle}
            </h1>
            <p className="mb-12 text-lg text-[#64748B] md:text-xl text-center">
                {heroSubtitle}
            </p>

            <div ref={searchBarRef} className="relative w-full max-w-6xl rounded-2xl bg-white px-4 py-3 shadow-sm overflow-visible">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between overflow-visible">
                    <div className="relative flex flex-1 flex-col border-b border-gray-100 md:border-b-0 md:border-e md:px-2 text-start overflow-visible">
                        <LanguageInstitutesHeroSearch
                            anchorRef={searchBarRef}
                            placeholder={labels?.destination || t("pages.language_institutes.hero.labels.destination")}
                            subPlaceholder={labels?.destination_placeholder || t("pages.language_institutes.hero.labels.destination_placeholder")}
                            value={destinations[0] ? buildDestinationLabel(destinations[0], isArabic) : ""}
                            searchData={data}
                            onSelect={handleDestinationSelect}
                            variant="borderless"
                        />
                    </div>
                    <div className="flex flex-1 flex-col border-b border-gray-100 md:border-b-0 md:border-e md:px-2 text-start">
                        <HeroDropdown
                            label={labels?.course || t("pages.language_institutes.hero.labels.course")}
                            placeholder={labels?.course_placeholder || t("pages.language_institutes.hero.labels.course_placeholder")}
                            options={courseTypesOptions}
                            selectedValue={courseType}
                            onSelect={(option) =>
                              setCourseType(typeof option === "object" ? option.value : option)
                            }
                            variant="borderless"
                        />
                    </div>
                    <div className="flex flex-1 flex-col border-b border-gray-100 md:border-b-0 md:border-e md:px-2 text-start">
                        <HeroDropdown
                            label={labels?.duration || t("pages.language_institutes.hero.labels.duration")}
                            placeholder={labels?.duration_placeholder || t("pages.language_institutes.hero.labels.duration_placeholder")}
                            options={weeksOptions}
                            selectedValue={weeks}
                            onSelect={(option) =>
                              setWeeks(typeof option === "object" ? option.value : parseInt(option, 10))
                            }
                            scroll
                            maxVisibleItems={8}
                            variant="borderless"
                        />
                    </div>
                    <div className="flex flex-1 flex-col text-start md:px-2">
                        <HeroDatePicker
                            label={labels?.start || t("pages.language_institutes.hero.labels.start")}
                            placeholder={labels?.start_placeholder || t("pages.language_institutes.hero.labels.start_placeholder")}
                            selectedDate={startDate}
                            onSelect={(date) => setStartDate(date)}
                            variant="borderless"
                        />
                    </div>
                    <div className="flex justify-center md:justify-end shrink-0 md:ps-2">
                        <button
                            className="flex md:h-12 md:w-12 items-center justify-center rounded-full bg-[#0057B7] text-white transition hover:bg-[#004494]"
                            aria-label={t("layouts.common.search")}
                            onClick={() => handleSearch()}
                        >
                            <FontAwesomeIcon icon={faSearch} className="h-full w-full" />
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}

// -- Sidebar Component --
function SidebarSection({ title, children, defaultOpen = true }) {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="rounded-2xl bg-[#F8FAFC] p-6 mb-4 last:mb-0 border border-[#EAF0F6]">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex w-full items-center justify-between text-start"
            >
                <span className="text-md font-semibold text-slate-900">{title}</span>
                <FontAwesomeIcon
                    icon={isOpen ? faChevronUp : faChevronDown}
                    className="h-4 w-4 text-slate-600"
                />
            </button>
            {isOpen && (
                <>
                    <div className="my-4 h-px w-full bg-slate-200/60"></div>
                    <div className="space-y-4 text-sm">{children}</div>
                </>
            )}
        </div>
    );
}

function RadioOption({ name, label, checked, onChange }) {
    return (
        <label className="group flex cursor-pointer items-center gap-3">
            <div className="relative flex items-center shrink-0">
                <input
                    type="radio"
                    name={name}
                    checked={checked}
                    onChange={onChange}
                    className="peer h-6 w-6 cursor-pointer appearance-none rounded-full border border-gray-300 bg-white checked:border-[#0057B7] checked:border-2 hover:border-[#0057B7]"
                />
                <div className="pointer-events-none absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0057B7] opacity-0 peer-checked:opacity-100"></div>
            </div>
            <span className="text-sm font-medium text-[#0F172A] transition group-hover:text-[#0057B7]">{label}</span>
        </label>
    );
}

function LanguageInstitutesSidebar({ filters = {}, onFiltersChange }) {
    const { accommodation, pickup } = filters;
    const { language, t } = useLocale();
    const isArabic = language === "ar";
    const sidebar = t("pages.language_institutes.sidebar", {});

    const update = (key, value) => {
        onFiltersChange?.({ ...filters, [key]: value });
    };

    const allLabel = sidebar?.accommodation?.all || t("pages.language_institutes.sidebar.accommodation.all");

    return (
        <aside className="flex flex-col gap-4">
            <SidebarSection title={sidebar?.accommodation?.title || t("pages.language_institutes.sidebar.accommodation.title")}>
                <RadioOption
                    name="accommodation"
                    label={sidebar?.accommodation?.with_accommodation || t("pages.language_institutes.sidebar.accommodation.with_accommodation")}
                    checked={accommodation === true}
                    onChange={() => update("accommodation", true)}
                />
                <RadioOption
                    name="accommodation"
                    label={sidebar?.accommodation?.without_accommodation || t("pages.language_institutes.sidebar.accommodation.without_accommodation")}
                    checked={accommodation === false}
                    onChange={() => update("accommodation", false)}
                />
            </SidebarSection>

            <SidebarSection title={sidebar?.pickup?.title || t("pages.language_institutes.sidebar.pickup.title")}>
                <RadioOption
                    name="pickup"
                    label={sidebar?.pickup?.with_pickup || t("pages.language_institutes.sidebar.pickup.with_pickup")}
                    checked={pickup === true}
                    onChange={() => update("pickup", true)}
                />
                <RadioOption
                    name="pickup"
                    label={sidebar?.pickup?.without_pickup || t("pages.language_institutes.sidebar.pickup.without_pickup")}
                    checked={pickup === false}
                    onChange={() => update("pickup", false)}
                />
            </SidebarSection>
        </aside>
    );
}

// -- Main Page Inner Component --
function LanguageInstitutesPageInner({
    basePath = DEFAULT_BASE_PATH,
    offersOnly = false,
    pageKey = DEFAULT_PAGE_KEY,
}) {
    const searchParams = useSearchParams();
    useCounselorBookingUrlAge();
    useAgentBookingUrlAge();
    const queryString = searchParams.toString();
    const selectedWeeksParam = searchParams.get("weeks");
    const selectedStartDateParam = searchParams.get("start_date");
    const selectedStudentUserId = searchParams.get("student_user_id");
    const selectedAgentStudentId = searchParams.get("agent_student_id");
    const selectedAccAge = searchParams.get("acc_age");
    const { t } = useLocale();
    const page = t(`pages.${pageKey}`, {});
    const fallbackPage = t("pages.language_institutes", {});
    const results = page?.results || fallbackPage?.results || {};

    const [filters, setFilters] = useState({
        accommodation: null,
        pickup: null,
    });

    const [sortTag, setSortTag] = useState(null);
    const [sortPrice, setSortPrice] = useState(null);

    const handleSortChange = useCallback(({ tag, priceDirection }) => {
        setSortTag(tag);
        setSortPrice(priceDirection);
    }, []);

    const apiSort = sortPrice === "asc" ? "price_asc" : sortPrice === "desc" ? "price_desc" : null;

    const {
        courses: visibleCourses,
        tags,
        searchData,
        total,
        hasMore,
        loading,
        loadingMore,
        loadMore,
    } = useLanguageInstitutesList({
        queryString,
        offersOnly,
        accommodation: filters.accommodation,
        pickup: filters.pickup,
        tag: sortTag,
        sort: apiSort,
    });

    const handleFiltersChange = useCallback((newFilters) => {
        setFilters(newFilters);
    }, []);

    const headingText = `${total} ${results?.count_label || t("pages.language_institutes.results.count_label")}`;
    const subheadingText = results?.step_label || t("pages.language_institutes.results.step_label");
    const loadMoreText = t("layouts.common.load_more");
    const noMatchText =
        results?.no_course_filter_match || t("pages.language_institutes.results.no_course_filter_match");
    const noMatchHint =
        results?.no_course_filter_match_hint ||
        t("pages.language_institutes.results.no_course_filter_match_hint");

    return (
        <div className="flex min-h-screen flex-col">
            <DesktopHeader />
            <main className="flex-1 bg-white">
                <LanguageInstitutesHero
                    searchData={searchData}
                    basePath={basePath}
                    pageKey={pageKey}
                />

                <div className="container mx-auto px-4 py-8">
                    <div className="relative z-20 mb-6 flex flex-col items-start justify-between gap-4 pb-6 md:flex-row md:items-end">
                        <div>
                            <h2 className="text-2xl text-[#0F172A] text-start">
                                {headingText}
                            </h2>
                            <p className="mt-2 text-xl font-normal text-slate-700 text-start">{subheadingText}</p>
                        </div>

                        <SortDropdown tags={tags} onSortChange={handleSortChange} />
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
                        <div className="hidden lg:block lg:col-span-1 h-fit">
                            <LanguageInstitutesSidebar
                                filters={filters}
                                onFiltersChange={handleFiltersChange}
                            />
                        </div>

                        <div className="lg:col-span-3">
                            {loading ? (
                                <div className="flex justify-center py-20">
                                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#0057B7] border-t-transparent" />
                                </div>
                            ) : visibleCourses.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-20 text-center">
                                    <p className="text-lg font-normal text-slate-600">{noMatchText}</p>
                                    <p className="mt-2 text-sm text-slate-400">{noMatchHint}</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                                    {visibleCourses.map((course) => (
                                        <InstituteCard
                                            key={course.id}
                                            institute={course}
                                            searchParamsOverride={{
                                                weeks: selectedWeeksParam,
                                                start_date: selectedStartDateParam,
                                                student_user_id: selectedStudentUserId,
                                                agent_student_id: selectedAgentStudentId,
                                                acc_age: selectedAccAge,
                                            }}
                                        />
                                    ))}
                                </div>
                            )}

                            {!loading && hasMore && (
                                <div className="mt-12 flex justify-center">
                                    <button
                                        type="button"
                                        disabled={loadingMore}
                                        className="flex items-center gap-2 rounded-full border-2 border-[#0057B7] bg-transparent px-8 py-3 font-medium text-[#0057B7] transition hover:bg-[#0057B7] hover:text-white disabled:opacity-60"
                                        onClick={loadMore}
                                    >
                                        <span>{loadingMore ? "..." : loadMoreText}</span>
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                        </svg>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
            <DesktopFooter />
        </div>
    );
}

export default function DesktopLanguageInstitutes({
    basePath = DEFAULT_BASE_PATH,
    offersOnly = false,
    pageKey = DEFAULT_PAGE_KEY,
} = {}) {
    return (
        <Suspense fallback={null}>
            <LanguageInstitutesPageInner
                basePath={basePath}
                offersOnly={offersOnly}
                pageKey={pageKey}
            />
        </Suspense>
    );
}
