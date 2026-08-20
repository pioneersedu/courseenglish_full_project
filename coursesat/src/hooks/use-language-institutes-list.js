"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchApiJson } from "@/lib/api";

const PAGE_SIZE = 12;

/**
 * Paginated language-institutes listing: first paint loads 12 courses;
 * Load more fetches the next page from the API.
 * Search meta comes from /coursesat/home in parallel (slimmer course payload).
 */
export function useLanguageInstitutesList({
  queryString = "",
  offersOnly = false,
  accommodation = null,
  pickup = null,
  tag = null,
  sort = null,
} = {}) {
  const [courses, setCourses] = useState([]);
  const [tags, setTags] = useState([]);
  const [searchData, setSearchData] = useState(null);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const requestIdRef = useRef(0);

  const listKey = useMemo(
    () =>
      JSON.stringify({
        queryString,
        offersOnly,
        accommodation,
        pickup,
        tag,
        sort,
      }),
    [queryString, offersOnly, accommodation, pickup, tag, sort]
  );

  const buildPath = useCallback(
    (pageNumber) => {
      const params = new URLSearchParams(queryString || "");
      params.set("per_page", String(PAGE_SIZE));
      params.set("page", String(pageNumber));
      params.set("slim", "1");

      if (offersOnly) {
        params.set("offers_only", "1");
      } else {
        params.delete("offers_only");
      }

      if (accommodation === true) params.set("has_accommodation", "1");
      else if (accommodation === false) params.set("has_accommodation", "0");
      else params.delete("has_accommodation");

      if (pickup === true) params.set("has_pickup", "1");
      else if (pickup === false) params.set("has_pickup", "0");
      else params.delete("has_pickup");

      if (tag) params.set("tag", tag);
      else params.delete("tag");

      if (sort) params.set("sort", sort);
      else params.delete("sort");

      return `/coursesat/language-institutes?${params.toString()}`;
    },
    [queryString, offersOnly, accommodation, pickup, tag, sort]
  );

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let active = true;

    setLoading(true);
    setLoadingMore(false);
    setError(null);
    setPage(1);
    setCourses([]);
    setHasMore(false);

    const coursesPromise = fetchApiJson(buildPath(1));
    const homePromise = fetchApiJson("/coursesat/home").catch(() => null);

    coursesPromise
      .then((data) => {
        if (!active || requestId !== requestIdRef.current) return;
        setCourses(Array.isArray(data?.courses) ? data.courses : []);
        setTags(Array.isArray(data?.tags) ? data.tags : []);
        setTotal(Number(data?.total) || 0);
        setHasMore(Boolean(data?.has_more));
        setPage(1);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || requestId !== requestIdRef.current) return;
        setCourses([]);
        setTotal(0);
        setHasMore(false);
        setError(err);
        setLoading(false);
      });

    homePromise.then((home) => {
      if (!active || requestId !== requestIdRef.current) return;
      if (home?.hero?.search_data) {
        setSearchData(home.hero.search_data);
      }
    });

    return () => {
      active = false;
    };
  }, [listKey, buildPath]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;

    const nextPage = page + 1;
    const requestId = requestIdRef.current;
    setLoadingMore(true);

    fetchApiJson(buildPath(nextPage))
      .then((data) => {
        if (requestId !== requestIdRef.current) return;
        const nextCourses = Array.isArray(data?.courses) ? data.courses : [];
        setCourses((prev) => {
          const seen = new Set(prev.map((c) => c.id));
          return [...prev, ...nextCourses.filter((c) => !seen.has(c.id))];
        });
        setTotal(Number(data?.total) || 0);
        setHasMore(Boolean(data?.has_more));
        setPage(nextPage);
        setLoadingMore(false);
      })
      .catch((err) => {
        if (requestId !== requestIdRef.current) return;
        setError(err);
        setLoadingMore(false);
      });
  }, [loading, loadingMore, hasMore, page, buildPath]);

  return {
    courses,
    tags,
    searchData,
    total,
    hasMore,
    loading,
    loadingMore,
    error,
    loadMore,
    pageSize: PAGE_SIZE,
  };
}

export { PAGE_SIZE };
