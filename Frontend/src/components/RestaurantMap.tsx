import { useEffect, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps';
import { ExternalLink, Loader2, MapPin } from 'lucide-react';
import { useGooglePlace } from '../context/GooglePlaceContext';
import { RESTAURANT_INFO } from '../data/restaurant';

const INITIAL_INDIA_VIEW = { lat: 25.1, lng: 86.6 };

function DarbarMapContents() {
  const { place, loading, error } = useGooglePlace();
  const mapInstance = useMap();
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  useEffect(() => {
    if (mapInstance && place?.location) {
      mapInstance.panTo(place.location);
      mapInstance.setZoom(16);
    }
  }, [mapInstance, place]);

  return (
    <>
      {place && (
        <>
          <AdvancedMarker
            ref={markerRef}
            position={place.location}
            title={place.name}
            onClick={() => setInfoOpen(true)}
          >
            <Pin
              background="#C83226"
              borderColor="#161412"
              glyphColor="#FFFFFF"
              scale={1.25}
            />
          </AdvancedMarker>

          {infoOpen && marker && (
            <InfoWindow
              anchor={marker}
              maxWidth={260}
              onCloseClick={() => setInfoOpen(false)}
            >
              <div className="p-1 text-[#161412] font-sans">
                <p className="font-serif text-base font-semibold text-[#161412]">
                  {place.name}
                </p>
                <p className="text-xs text-[#5C5650] mt-1 leading-relaxed">
                  {place.formattedAddress}
                </p>
                <a
                  href={place.googleMapsURI || RESTAURANT_INFO.googleDirectionsFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-[#C83226] underline underline-offset-2"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </InfoWindow>
          )}
        </>
      )}

      {loading && (
        <div className="pointer-events-none absolute top-3.5 left-3.5 z-10 bg-white/95 backdrop-blur-xs text-[#161412] px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 shadow-sm border border-black/[0.08]">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C83226]" aria-hidden="true" />
          <span>Locating Namaste Darbar…</span>
        </div>
      )}

      {!loading && error && (
        <div className="absolute bottom-3.5 inset-x-3.5 z-10 bg-white/95 backdrop-blur-xs border border-black/[0.08] rounded-xl px-4 py-2.5 text-xs text-[#161412] shadow-sm">
          {error}
        </div>
      )}
    </>
  );
}

export function RestaurantMap() {
  const { hasApiKey } = useGooglePlace();

  if (!hasApiKey) {
    return (
      <div className="h-[300px] sm:h-[380px] lg:h-full lg:min-h-[420px] w-full bg-[#F4F2EE] text-[#161412] rounded-3xl flex flex-col items-center justify-center p-6 sm:p-8 text-center">
        <MapPin className="w-8 h-8 text-[#C83226] mb-3" aria-hidden="true" />
        <h3 className="font-serif text-2xl font-semibold">Namaste Darbar, Tarapur</h3>
        <p className="text-sm text-[#5C5650] mt-2 max-w-sm">{RESTAURANT_INFO.address}</p>
        <a
          href={RESTAURANT_INFO.googleDirectionsFallbackUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] transition-colors rounded-xl"
        >
          <span>Open on Google Maps</span>
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <div className="relative h-[300px] sm:h-[380px] lg:h-full lg:min-h-[420px] w-full rounded-3xl overflow-hidden bg-[#F4F2EE] shadow-[0_4px_20px_rgba(22,20,18,0.06)]">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        defaultCenter={INITIAL_INDIA_VIEW}
        defaultZoom={9}
        gestureHandling="cooperative"
        style={{ width: '100%', height: '100%' }}
      >
        <DarbarMapContents />
      </GoogleMap>
    </div>
  );
}
