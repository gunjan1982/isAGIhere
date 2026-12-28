const TRACKING_PARAMS = /^(utm_\w+|ocid|cvid|fbclid|gclid|mc_cid|mc_eid)$/i;

/**
 * Bing News RSS wraps every article in a click-tracking link whose `tid` changes on each fetch.
 * Unwrap it (and drop tracking params) so the same article always maps to one URL.
 */
export function canonicalUrl(link: string): string {
  try {
    let url = new URL(link);
    if (/(^|\.)bing\.com$/i.test(url.hostname) && /apiclick/i.test(url.pathname)) {
      const target = url.searchParams.get("url");
      if (target && /^https?:\/\//i.test(target)) url = new URL(target);
    }
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
    }
    url.hash = "";
    return url.toString();
  } catch {
    return link;
  }
}
