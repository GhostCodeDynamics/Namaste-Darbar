import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps';
import { RESTAURANT_INFO } from '../data/restaurant';

export interface PlacePhotoAttribution {
  displayName: string;
  uri: string | null;
}

export interface LivePlacePhoto {
  id: string;
  src: string;
  lightboxSrc: string;
  widthPx: number;
  heightPx: number;
  authorAttributions: PlacePhotoAttribution[];
  googleMapsURI?: string;
}

export interface ResolvedGooglePlace {
  name: string;
  formattedAddress: string;
  location: { lat: number; lng: number };
  googleMapsURI?: string;
}

interface GooglePlaceContextValue {
  hasApiKey: boolean;
  place: ResolvedGooglePlace | null;
  photos: LivePlacePhoto[];
  loading: boolean;
  error: string | null;
}

const DEFAULT_CONTEXT: GooglePlaceContextValue = {
  hasApiKey: false,
  place: null,
  photos: [],
  loading: false,
  error: null,
};

const GooglePlaceContext = createContext<GooglePlaceContextValue>(DEFAULT_CONTEXT);

interface RawAuthorAttribution {
  displayName?: string | null;
  uri?: string | null;
}

interface RawPlacePhoto {
  getURI: (options?: { maxWidth?: number; maxHeight?: number }) => string;
  widthPx?: number | null;
  heightPx?: number | null;
  authorAttributions?: RawAuthorAttribution[] | null;
  googleMapsURI?: string | null;
}

interface RawPlaceResult {
  displayName?: string | null;
  formattedAddress?: string | null;
  location?: { lat: () => number; lng: () => number } | null;
  googleMapsURI?: string | null;
  photos?: RawPlacePhoto[] | null;
  fetchFields?: (options: { fields: string[] }) => Promise<unknown>;
}

function isQuotaError(error: unknown): boolean {
  const text = String(error ?? '').toLowerCase();
  return (
    text.includes('resource_exhausted') ||
    text.includes('over_query_limit') ||
    text.includes('quotaexceeded') ||
    text.includes('overquotamaperror') ||
    text.includes('429')
  );
}

function normalizeAttributionUri(uri?: string | null): string | null {
  if (!uri) return null;
  if (uri.startsWith('//')) return `https:${uri}`;
  if (uri.startsWith('http://') || uri.startsWith('https://')) return uri;
  return null;
}

const PRIMARY_BUSINESS_QUERY = 'Namaste Darbar Tarapur Bihar';
const FALLBACK_BUSINESS_QUERY = 'Namaste Darbar Tarapur Munger Bihar 813221';

function GooglePlaceLoader({ children }: { children: ReactNode }) {
  const placesLib = useMapsLibrary('places');
  const [place, setPlace] = useState<ResolvedGooglePlace | null>(null);
  const [photos, setPhotos] = useState<LivePlacePhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const queryKey = PRIMARY_BUSINESS_QUERY;

  useEffect(() => {
    if (!placesLib) return;
    if (lastFetchedKeyRef.current === queryKey) return;

    let cancelled = false;

    const fetchPlaceAndPhotos = async () => {
      try {
        setLoading(true);
        setError(null);

        const searchFields = ['displayName', 'formattedAddress', 'location', 'googleMapsURI', 'photos'];

        const primaryResponse = await placesLib.Place.searchByText({
          textQuery: PRIMARY_BUSINESS_QUERY,
          fields: searchFields,
          region: 'IN',
        });

        let candidates = (primaryResponse?.places ?? []) as RawPlaceResult[];

        // Only run secondary clean query when primary succeeded with zero matches
        if (candidates.length === 0) {
          const fallbackResponse = await placesLib.Place.searchByText({
            textQuery: FALLBACK_BUSINESS_QUERY,
            fields: searchFields,
            region: 'IN',
          });
          candidates = (fallbackResponse?.places ?? []) as RawPlaceResult[];
        }

        const matchedPlace =
          candidates.find((candidate: RawPlaceResult) => {
            const label = (candidate.displayName ?? '').toLowerCase();
            return label.includes('namaste') || label.includes('darbar');
          }) ?? candidates[0];

        // Fetch full Place Details fields (including all available Google Business Profile photos, up to API max 10)
        if (matchedPlace && typeof matchedPlace.fetchFields === 'function') {
          try {
            await matchedPlace.fetchFields({
              fields: ['displayName', 'formattedAddress', 'location', 'googleMapsURI', 'photos'],
            });
          } catch (detailErr) {
            if (isQuotaError(detailErr)) {
              window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            }
            // Continue with fields already present on matchedPlace
          }
        }

        if (!cancelled) {
          lastFetchedKeyRef.current = queryKey;

          if (matchedPlace?.location) {
            setPlace({
              name: matchedPlace.displayName || RESTAURANT_INFO.brandName,
              formattedAddress: matchedPlace.formattedAddress || RESTAURANT_INFO.address,
              location: {
                lat: matchedPlace.location.lat(),
                lng: matchedPlace.location.lng(),
              },
              googleMapsURI: matchedPlace.googleMapsURI || undefined,
            });

            // Place Photos (New): up to 10 fresh photo URIs kept strictly in memory (never cached)
            const rawPhotos = (matchedPlace.photos ?? []) as RawPlacePhoto[];
            const mappedPhotos: LivePlacePhoto[] = rawPhotos
              .slice(0, 10)
              .map((photo: RawPlacePhoto, index: number): LivePlacePhoto => {
                const attributions: PlacePhotoAttribution[] = (photo.authorAttributions ?? [])
                  .filter((attr: RawAuthorAttribution) => Boolean(attr?.displayName))
                  .map((attr: RawAuthorAttribution) => ({
                    displayName: attr.displayName || 'Google Maps Contributor',
                    uri: normalizeAttributionUri(attr.uri),
                  }));

                return {
                  id: `gmp-photo-${index}`,
                  src: photo.getURI({ maxWidth: 1000, maxHeight: 750 }),
                  lightboxSrc: photo.getURI({ maxWidth: 1600, maxHeight: 1200 }),
                  widthPx: photo.widthPx ?? 1000,
                  heightPx: photo.heightPx ?? 750,
                  authorAttributions: attributions,
                  googleMapsURI: photo.googleMapsURI || matchedPlace.googleMapsURI || undefined,
                };
              })
              .filter((p: LivePlacePhoto) => Boolean(p.src));

            setPhotos(mappedPhotos);
          } else {
            setError(
              'Live Google Business Profile pin could not be matched automatically. Use Get Directions to open the verified listing.'
            );
          }
          setLoading(false);
        }
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (!cancelled) {
          lastFetchedKeyRef.current = queryKey;
          setError(
            'Unable to load live Google Maps details right now. Use Get Directions to navigate directly.'
          );
          setLoading(false);
        }
      } finally {
        if (inFlightRef.current?.key === queryKey) {
          inFlightRef.current = null;
        }
      }
    };

    if (!inFlightRef.current || inFlightRef.current.key !== queryKey) {
      inFlightRef.current = { key: queryKey, promise: fetchPlaceAndPhotos() };
    }

    return () => {
      cancelled = true;
    };
  }, [placesLib, queryKey]);

  return (
    <GooglePlaceContext.Provider
      value={{
        hasApiKey: true,
        place,
        photos,
        loading,
        error,
      }}
    >
      {children}
    </GooglePlaceContext.Provider>
  );
}

export function GooglePlaceProvider({ children }: { children: ReactNode }) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!apiKey) {
    return (
      <GooglePlaceContext.Provider value={DEFAULT_CONTEXT}>
        {children}
      </GooglePlaceContext.Provider>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['marker', 'places']}
      language="en"
      region="IN"
    >
      <GooglePlaceLoader>{children}</GooglePlaceLoader>
    </APIProvider>
  );
}

export function useGooglePlace(): GooglePlaceContextValue {
  return useContext(GooglePlaceContext);
}
