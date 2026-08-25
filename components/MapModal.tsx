import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Lote } from '../types';
import L from 'leaflet';

// Fix for default marker icons in React-Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom marker icon with blue gradient
const customIcon = L.divIcon({
    className: 'custom-marker',
    html: `
    <div style="
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      width: 28px;
      height: 28px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      border: 2px solid white;
      box-shadow: 0 3px 10px rgba(0,0,0,0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    ">
      <div style="
        transform: rotate(45deg);
        color: white;
        font-size: 14px;
        font-weight: bold;
      ">📍</div>
    </div>
  `,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
});

interface MapModalProps {
    isOpen: boolean;
    onClose: () => void;
    lotes: Lote[];
}

const MapModal: React.FC<MapModalProps> = ({ isOpen, onClose, lotes }) => {
    if (!isOpen) return null;

    // Filter lotes that have coordinates
    const lotesWithCoordinates = (lotes || []).filter(lote => lote.latitude && lote.longitude);

    // Center of Brazil - will stay at this zoom level initially
    const centerBrazil: [number, number] = [-14.235, -51.925];

    // Cast MapContainer to any to avoid type issues with 'center' prop in this version
    const MapContainerAny = MapContainer as any;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fadeIn"
            onClick={onClose}
        >
            <div
                className="relative w-[95vw] h-[90vh] bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-700"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-4 bg-gradient-to-b from-slate-900/95 to-transparent backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                        <div className="text-emerald-400">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white">Mapa de Lotes</h2>
                            <p className="text-sm text-white">
                                {lotesWithCoordinates.length} {lotesWithCoordinates.length === 1 ? 'lote disponível' : 'lotes disponíveis'}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-white hover:text-white transition-all p-3 hover:bg-white/10 rounded-xl backdrop-blur-sm"
                        title="Fechar"
                    >
                        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Map Container */}
                <div className="w-full h-full pt-20">
                    <MapContainerAny
                        center={centerBrazil}
                        zoom={4}
                        style={{ height: '100%', width: '100%' }}
                        className="z-0"
                        zoomControl={true}
                        scrollWheelZoom={true}
                        // Stricter bounds to keep focus on Brazil
                        maxBounds={[
                            [-34.5, -74.5], // Southwest (near Uruguay/Argentina border)
                            [5.5, -34.0]    // Northeast (Atlantic Ocean)
                        ]}
                        maxBoundsViscosity={1.0}
                        minZoom={3} // Allow slightly more zoom out to see full country shape
                    >
                        <TileLayer
                            // @ts-ignore
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            maxZoom={19}
                        />
                        <MapInvalidator />
                        {/* Only fit bounds if we have multiple distant lots, otherwise stay at Brazil view */}
                        {lotesWithCoordinates.length > 1 && <FitBounds lotes={lotesWithCoordinates} />}

                        {lotesWithCoordinates.map((lote) => (
                            <MarkerWithZoom
                                key={lote.id}
                                lote={lote}
                            />
                        ))}
                    </MapContainerAny>
                </div>

                {/* Legend/Info Card */}
                <div className="absolute bottom-6 left-6 bg-white/95 backdrop-blur-md px-4 py-3 rounded-xl shadow-2xl border border-slate-200 max-w-xs">
                    <div className="flex items-center gap-3">
                        <div className="text-2xl">ℹ️</div>
                        <div>
                            <p className="text-sm font-semibold text-slate-800">Clique nos pins para ver detalhes</p>
                            <p className="text-xs text-slate-100 mt-1">Use scroll ou + / - para zoom</p>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
        .custom-popup .leaflet-popup-content-wrapper {
          background: linear-gradient(135deg, #1e40af 0%, #1e3a8a 100%);
          border-radius: 8px;
          padding: 0;
          box-shadow: 0 4px 16px rgba(0,0,0,0.3);
        }
        .custom-popup .leaflet-popup-content {
          margin: 0;
          min-width: 180px;
        }
        .custom-popup .leaflet-popup-tip {
          background: #1e3a8a;
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .leaflet-container {
          font-family: inherit;
        }
      `}</style>
        </div>
    );
};

// Component for individual marker with zoom functionality
const MarkerWithZoom: React.FC<{ lote: Lote }> = ({ lote }) => {
    const map = useMap();

    const handleMarkerClick = () => {
        // Zoom to the marker location when clicked
        map.flyTo([lote.latitude!, lote.longitude!], 15, {
            duration: 1.5,
            easeLinearity: 0.5
        });
    };

    return (
        <Marker
            position={[lote.latitude!, lote.longitude!]}
            // @ts-ignore
            icon={customIcon}
            eventHandlers={{
                click: handleMarkerClick
            }}
        >
            {/* @ts-ignore */}
            <Popup className="custom-popup" maxWidth={200} minWidth={180}>
                <div className="p-3 text-white">
                    <h3 className="font-bold text-base mb-2 border-b border-white/20 pb-2">
                        {lote.nomeEmpreendimento}
                    </h3>
                    <div className="space-y-1.5 text-xs">
                        <div className="flex items-center gap-2">
                            <span>📍</span>
                            <span className="font-medium">{lote.cidade}/{lote.estado}</span>
                        </div>
                        <div className="flex items-center gap-2 pt-1.5 border-t border-white/20">
                            <span>💰</span>
                            <span className="font-bold text-sm text-green-300">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(lote.valorAVista)}
                            </span>
                        </div>
                        {lote.loteEstrategico && (
                            <div className="flex items-center gap-2 bg-yellow-500/20 px-2 py-1 rounded mt-2">
                                <span>⭐</span>
                                <span className="text-xs font-semibold text-yellow-300">Estratégico</span>
                            </div>
                        )}
                    </div>
                </div>
            </Popup>
        </Marker>
    );
};

// Component to handle map resizing issues in modals
const MapInvalidator: React.FC = () => {
    const map = useMap();

    React.useEffect(() => {
        // Invalidate size immediately and after a short delay
        map.invalidateSize();
        const timer = setTimeout(() => {
            map.invalidateSize();
        }, 100);
        return () => clearTimeout(timer);
    }, [map]);

    return null;
};

// Component to fit bounds to visible lots
const FitBounds: React.FC<{ lotes: Lote[] }> = ({ lotes }) => {
    const map = useMap();

    React.useEffect(() => {
        const lotesWithCoordinates = (lotes || []).filter(
            lote => lote.latitude && lote.longitude
        );

        if (lotesWithCoordinates.length > 1) { // Only auto-fit if multiple lots exist
            const bounds = L.latLngBounds(
                (lotesWithCoordinates || []).map(lote => [lote.latitude!, lote.longitude!])
            );
            map.fitBounds(bounds, { padding: [50, 50], maxZoom: 10 });
        }
    }, [lotes, map]);

    return null;
};

export default MapModal;
