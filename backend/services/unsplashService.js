const UNSPLASH_API_ROOT = 'https://api.unsplash.com';

const regionalFoodQueries = [
  [/\bkafal\b/i, 'Myrica esculenta Kafal fruit'],
  [/\bmandua\b/i, 'finger millet cookies'],
  [/\bjhangora\b/i, 'barnyard millet kheer'],
  [/\bburansh\b/i, 'rhododendron arboreum drink'],
  [/\bnarangi\b/i, 'Kinnow orange juice'],
  [/\bragi\b/i, 'ragi energy balls snack'],
  [/\bamla\b/i, 'amla murabba Indian gooseberry preserve'],
  [/\bbhang seed\b/i, 'hemp seed chutney Indian food'],
  [/\bsea buckthorn\b/i, 'sea buckthorn berries juice'],
  [/\bhimalayan forest honey\b/i, 'wildflower honey jar'],
  [/\bapple pickle\b/i, 'Indian apple pickle'],
  [/\bmango pickle\b/i, 'Indian mango pickle'],
];

const withTracking = (url) => {
  const parsed = new URL(url);
  parsed.searchParams.set('utm_source', 'himshakti_digital_growth');
  parsed.searchParams.set('utm_medium', 'referral');
  return parsed.toString();
};

export async function findSafeProductPhoto({ name, category, imageSearchQuery = '' }) {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) {
    const error = new Error('Image search is not configured. Add UNSPLASH_ACCESS_KEY to the backend environment.');
    error.statusCode = 503;
    throw error;
  }

  const headers = { Authorization: `Client-ID ${accessKey}`, 'Accept-Version': 'v1' };
  const regionalQuery = regionalFoodQueries.find(([matcher]) => matcher.test(name))?.[1];
  // Do not use a generic category photo as a last resort: an unrelated photo is worse than the visual fallback.
  const queries = [
    imageSearchQuery.trim(),
    regionalQuery,
    `${name} ${category} food product`,
    `${name} Indian food`,
  ].filter(Boolean);

  let photo;
  for (const query of [...new Set(queries)]) {
    const searchUrl = new URL('/search/photos', UNSPLASH_API_ROOT);
    searchUrl.searchParams.set('query', query);
    searchUrl.searchParams.set('per_page', '1');
    searchUrl.searchParams.set('orientation', 'landscape');
    searchUrl.searchParams.set('content_filter', 'high');

    const response = await fetch(searchUrl, { headers, signal: AbortSignal.timeout(8000) });
    if (!response.ok) {
      const error = new Error('Safe image search is temporarily unavailable.');
      error.statusCode = response.status === 401 || response.status === 403 ? 503 : 502;
      throw error;
    }

    const payload = await response.json();
    photo = payload.results?.[0];
    if (photo?.urls?.regular) break;
  }

  if (!photo?.urls?.regular) {
    const error = new Error('No safe product photo was found. Add an approved image URL manually.');
    error.statusCode = 404;
    throw error;
  }

  // Unsplash requires this event when a photo is selected for use. Do not fail the selection if telemetry is unavailable.
  if (photo.links?.download_location) {
    fetch(photo.links.download_location, { headers, signal: AbortSignal.timeout(5000) }).catch(() => {});
  }

  return {
    imageUrl: photo.urls.regular,
    imageAlt: photo.alt_description || `${name} product photo`,
    imageAttribution: {
      photographer: photo.user?.name || 'Unsplash contributor',
      profileUrl: photo.user?.links?.html ? withTracking(photo.user.links.html) : '',
      photoUrl: photo.links?.html ? withTracking(photo.links.html) : '',
    },
  };
}
