
import React, { useState, useEffect, useRef } from 'react';
import { ShoppingBag, Search, Loader2, MapPin, ArrowUpDown, Store, Globe, Building2, Map as MapIcon, List, ShoppingCart } from 'lucide-react';
import { findDrugPrices } from '../services/geminiService';
import { PharmacyPrice } from '../types';

// We need to declare L here because it's loaded from CDN
declare const L: any;

const PriceSearch: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PharmacyPrice[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [gettingLocation, setGettingLocation] = useState(false);
  
  // Filters
  const [filterType, setFilterType] = useState<'all' | 'generic' | 'reference'>('all');
  const [channelFilter, setChannelFilter] = useState<'all' | 'online' | 'physical'>('all');
  const [sortBy, setSortBy] = useState<'price' | 'distance'>('price');
  
  // View Mode
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null); // Layer group to manage markers

  const handleGetLocation = () => {
    if (!navigator.geolocation) return;
    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGettingLocation(false);
        // Sort change is handled by useEffect below
      },
      (err) => {
        console.error(err);
        setGettingLocation(false);
        alert("Não foi possível obter sua localização. A busca será feita nas principais redes online.");
      }
    );
  };

  // Automatically switch to Distance sort when location is available
  useEffect(() => {
    if (location) {
        setSortBy('distance');
    }
  }, [location]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResults([]);
    setHasSearched(true);
    
    // Switch to map view only if we have location and not strictly looking for online
    if(location && channelFilter !== 'online') {
        setSortBy('distance'); // Prioritize distance immediately
        if (viewMode === 'list') {
            // Optional: keep list view but sorted, or switch to map. 
            // Let's keep user's view preference but ensure sort is distance.
        }
    }

    try {
      const prices = await findDrugPrices(query, location?.lat, location?.lng);
      setResults(prices);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const isOnlineItem = (item: PharmacyPrice) => {
    // Considera online se a distância for explicitamente 'Online' 
    // OU se tiver URL mas não tiver distância física calculada nem coordenadas
    return item.distance === 'Online' || (!!item.url && !item.distance && !item.coordinates);
  };

  // Automatically switch to List view if Online filter is selected (Map is useless for online only)
  useEffect(() => {
    if (channelFilter === 'online') {
      setViewMode('list');
    }
  }, [channelFilter]);

  const filteredAndSortedResults = results
    .filter(item => {
      // Type Filter
      const typeMatch = filterType === 'all' || (item.type && item.type.toLowerCase() === filterType);
      
      // Channel Filter (Online vs Physical)
      const isOnline = isOnlineItem(item);
      let channelMatch = true;

      if (channelFilter === 'online') {
        channelMatch = isOnline;
      } else if (channelFilter === 'physical') {
        channelMatch = !isOnline;
      }

      return typeMatch && channelMatch;
    })
    .sort((a, b) => {
      if (sortBy === 'distance') {
         // Sort by numeric distance value if available.
         // Use a very high number (999999) for undefined/null/Online to push them to the bottom
         // Ensure we handle strings that might come from JSON gently
         const getDist = (val: any) => {
             if (val === undefined || val === null) return 999999;
             const num = Number(val);
             return isNaN(num) ? 999999 : num;
         };

         const distA = getDist(a.distanceValue);
         const distB = getDist(b.distanceValue);
         
         // Primary Sort: Distance (Ascending: Smallest km to Largest km)
         if (distA !== distB) {
            return distA - distB;
         }
         
         // Secondary Sort: Price (Ascending) as tie-breaker
         return (a.priceValue || 0) - (b.priceValue || 0);
      }
      
      // Default Price Sort
      return (a.priceValue || 0) - (b.priceValue || 0);
    });

  // Map Initialization Effect
  useEffect(() => {
    if (viewMode === 'map' && mapContainerRef.current && typeof L !== 'undefined') {
      // 1. Initialize map if not exists
      if (!mapInstanceRef.current) {
        const center = location ? [location.lat, location.lng] : [-15.793889, -47.882778]; // Default Brasilia
        const zoom = location ? 13 : 4;
        
        mapInstanceRef.current = L.map(mapContainerRef.current).setView(center, zoom);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(mapInstanceRef.current);
        
        // Initialize marker layer group
        markersLayerRef.current = L.layerGroup().addTo(mapInstanceRef.current);

        // User Marker
        if (location) {
             const userIcon = L.divIcon({
                 className: 'bg-blue-500 rounded-full border-2 border-white shadow-lg pulse-user',
                 iconSize: [16, 16]
             });
             L.marker([location.lat, location.lng], { icon: userIcon }).addTo(mapInstanceRef.current)
              .bindPopup("<b>Você está aqui</b>").openPopup();
        }
      }

      // Critical: Invalidate size to ensure map renders tiles correctly after being hidden
      setTimeout(() => {
        mapInstanceRef.current?.invalidateSize();
      }, 100);

      // 2. Clear existing markers
      if (markersLayerRef.current) {
        markersLayerRef.current.clearLayers();
      }

      // 3. Add Pharmacy Markers
      const itemsWithCoords = filteredAndSortedResults.filter(i => i.coordinates && i.coordinates.lat && i.coordinates.lng);
      
      itemsWithCoords.forEach(item => {
        if (item.coordinates && markersLayerRef.current) {
            const marker = L.marker([item.coordinates.lat, item.coordinates.lng]);
            
            const popupContent = `
                <div class="p-2 min-w-[180px] font-sans">
                    <h3 class="font-bold text-sm text-gray-800 border-b pb-1 mb-1">${item.pharmacyName}</h3>
                    <div class="flex justify-between items-center mb-2">
                        <span class="text-teal-600 font-extrabold text-lg">${item.price}</span>
                        <span class="text-[10px] bg-gray-100 px-1 rounded uppercase">${item.type === 'generic' ? 'Genérico' : 'Ref.'}</span>
                    </div>
                    <div class="mb-2 text-xs text-gray-500 flex items-center">
                        <svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                        ${item.distanceValue ? item.distanceValue + ' km' : item.distance}
                    </div>
                    ${item.url ? `
                      <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="block w-full text-center bg-teal-600 text-white px-3 py-2 rounded-md text-xs font-bold hover:bg-teal-700 transition no-underline shadow-sm">
                        Comprar Agora
                      </a>
                    ` : '<span class="text-xs text-gray-400 italic text-center block">Venda apenas na loja</span>'}
                </div>
            `;
            
            marker.bindPopup(popupContent);
            marker.addTo(markersLayerRef.current);
        }
      });
      
      // 4. Fit bounds to show all markers + user
      if (itemsWithCoords.length > 0 && mapInstanceRef.current) {
         const group = new L.featureGroup(itemsWithCoords.map(i => L.marker([i.coordinates!.lat, i.coordinates!.lng])));
         if(location) {
             group.addLayer(L.marker([location.lat, location.lng]));
         }
         try {
            mapInstanceRef.current.fitBounds(group.getBounds().pad(0.1));
         } catch(e) {
             // Fallback if bounds are invalid
             console.log("Bounds error", e);
         }
      }
    }
  }, [viewMode, filteredAndSortedResults, location]);

  return (
    <div className="w-full max-w-md mx-auto p-4 pb-24 h-screen flex flex-col">
      <div className="flex-none">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
          <ShoppingBag className="mr-2 text-teal-600 dark:text-teal-400" /> Comparador de Preços
        </h2>
        
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 mb-4 border border-gray-100 dark:border-gray-700 transition-colors">
          <form onSubmit={handleSearch} className="flex space-x-2 mb-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ex: Dipirona 500mg"
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none text-sm"
            />
            <button 
              type="submit" 
              disabled={loading || !query}
              className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? <Loader2 className="animate-spin w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>
          </form>

          <div className="flex items-center justify-between">
            <button 
              type="button"
              onClick={handleGetLocation}
              className={`text-xs flex items-center px-3 py-1.5 rounded-full border transition-colors ${location ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800' : 'bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'}`}
            >
              {gettingLocation ? <Loader2 className="w-3 h-3 animate-spin mr-1"/> : <MapPin className="w-3 h-3 mr-1" />}
              {location ? "Localização Ativa" : "Buscar perto de mim"}
            </button>
            
            <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-0.5">
               <button 
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-white dark:bg-gray-600 shadow text-teal-600 dark:text-teal-400' : 'text-gray-400 dark:text-gray-500'}`}
               >
                  <List className="w-4 h-4" />
               </button>
               <button 
                  onClick={() => setViewMode('map')}
                  disabled={channelFilter === 'online'}
                  className={`p-1.5 rounded-md transition-all ${viewMode === 'map' ? 'bg-white dark:bg-gray-600 shadow text-teal-600 dark:text-teal-400' : 'text-gray-400 dark:text-gray-500'} ${channelFilter === 'online' ? 'opacity-50 cursor-not-allowed' : ''}`}
               >
                  <MapIcon className="w-4 h-4" />
               </button>
            </div>
          </div>
        </div>
      </div>

      {hasSearched && !loading && (
        <div className="flex-none mb-4 animate-fade-in space-y-3">
           {/* Channel Filters */}
           <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
              <button 
                onClick={() => setChannelFilter('all')}
                className={`flex-1 flex items-center justify-center py-1.5 rounded-md text-xs font-bold transition-all ${channelFilter === 'all' ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}
              >
                Todas
              </button>
              <button 
                onClick={() => setChannelFilter('physical')}
                className={`flex-1 flex items-center justify-center py-1.5 rounded-md text-xs font-bold transition-all ${channelFilter === 'physical' ? 'bg-white dark:bg-gray-700 shadow text-teal-600 dark:text-teal-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}
              >
                <Building2 className="w-3 h-3 mr-1" /> Físicas
              </button>
              <button 
                onClick={() => setChannelFilter('online')}
                className={`flex-1 flex items-center justify-center py-1.5 rounded-md text-xs font-bold transition-all ${channelFilter === 'online' ? 'bg-white dark:bg-gray-700 shadow text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}
              >
                <Globe className="w-3 h-3 mr-1" /> Online
              </button>
           </div>
           
           {/* Type Filters & Sorting */}
           <div className="flex items-center justify-between">
              <div className="flex space-x-2">
                <button onClick={() => setFilterType('all')} className={`px-3 py-1 text-xs rounded-full border transition-colors ${filterType === 'all' ? 'bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900 border-gray-800 dark:border-gray-200' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700'}`}>Todos</button>
                <button onClick={() => setFilterType('generic')} className={`px-3 py-1 text-xs rounded-full border transition-colors ${filterType === 'generic' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700'}`}>Genéricos</button>
              </div>
              
              <button 
                onClick={() => setSortBy(prev => prev === 'price' ? 'distance' : 'price')} 
                className={`flex items-center text-xs font-medium transition-colors px-2 py-1 rounded border ${sortBy === 'distance' ? 'bg-teal-600 text-white border-teal-600' : 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-900/30 border-teal-100 dark:border-teal-800'}`}
              >
                  <ArrowUpDown className="w-3 h-3 mr-1" /> {sortBy === 'price' ? 'Preço' : 'Distância'}
              </button>
           </div>
        </div>
      )}

      {/* Loading State - More Prominent */}
      {loading && (
          <div className="flex-1 flex flex-col justify-center items-center p-8 text-center animate-fade-in">
            <div className="relative mb-6">
                <div className="absolute inset-0 bg-teal-200 dark:bg-teal-800 rounded-full opacity-20 animate-ping"></div>
                <div className="relative bg-white dark:bg-gray-800 p-5 rounded-full shadow-2xl border border-teal-100 dark:border-teal-700">
                    <Loader2 className="w-12 h-12 text-teal-600 dark:text-teal-400 animate-spin" />
                </div>
                <div className="absolute -bottom-2 -right-2 bg-yellow-400 text-yellow-900 p-2 rounded-full shadow-lg animate-bounce">
                    <ShoppingBag className="w-5 h-5" />
                </div>
            </div>
            
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Buscando os melhores preços</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-[250px] mx-auto leading-relaxed">
               Analisando farmácias online e lojas físicas próximas a você...
            </p>
          </div>
      )}

      {/* Content Area (List or Map) */}
      {!loading && hasSearched && (
        <>
            {/* MAP VIEW */}
            <div className={`${viewMode === 'map' ? 'block' : 'hidden'} flex-1 relative rounded-xl overflow-hidden shadow-inner border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900 z-0`}>
                 <div ref={mapContainerRef} className="absolute inset-0 z-0" style={{ height: '100%', width: '100%' }} />
                 {filteredAndSortedResults.filter(i => i.coordinates).length === 0 && (
                     <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur p-3 rounded-lg shadow-lg text-xs text-center z-[500] border border-gray-200">
                         <p>Nenhuma localização exata encontrada.</p>
                         <p className="text-gray-400 mt-1">Veja a lista para ofertas online.</p>
                     </div>
                 )}
            </div>

            {/* LIST VIEW */}
            <div className={`${viewMode === 'list' ? 'block' : 'hidden'} flex-1 overflow-y-auto space-y-3 pb-4`}>
                {filteredAndSortedResults.length === 0 && (
                  <div className="text-center py-12 text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
                    <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-20"/>
                    <p>Nenhuma oferta encontrada para estes filtros.</p>
                  </div>
                )}

                {filteredAndSortedResults.map((item, index) => (
                  <div key={index} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition relative overflow-hidden">
                    {index === 0 && sortBy === 'price' && filteredAndSortedResults.length > 1 && (
                      <div className="absolute top-0 right-0 bg-teal-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-bl-lg shadow-sm">
                        MELHOR PREÇO
                      </div>
                    )}
                    {index === 0 && sortBy === 'distance' && filteredAndSortedResults.length > 1 && item.distanceValue && item.distanceValue < 9999 && (
                      <div className="absolute top-0 right-0 bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-bl-lg shadow-sm">
                        MAIS PRÓXIMO
                      </div>
                    )}
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-gray-800 dark:text-white flex items-center">
                            <Store className="w-4 h-4 mr-1 text-gray-400"/>
                            {item.pharmacyName}
                        </h3>
                        <div className="flex items-center space-x-2 mt-2">
                          {item.type && (
                            <span className={`text-[10px] px-2 py-0.5 rounded border uppercase tracking-wide font-bold ${item.type === 'generic' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-100 dark:border-blue-900/50' : 'bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600'}`}>
                              {item.type === 'generic' ? 'Genérico' : item.type === 'reference' ? 'Referência' : 'Similar'}
                            </span>
                          )}
                        </div>
                        {isOnlineItem(item) ? (
                            <span className="text-[10px] text-blue-500 dark:text-blue-400 flex items-center mt-1 font-medium bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 rounded w-fit"><Globe className="w-2.5 h-2.5 mr-1" /> Online / Entrega</span>
                        ) : (
                            <span className={`text-[10px] flex items-center mt-1 font-bold ${item.distanceValue && item.distanceValue < 5 ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                                <MapPin className="w-2.5 h-2.5 mr-0.5" /> 
                                {item.distance ? item.distance : (item.distanceValue ? `${item.distanceValue} km` : 'Loja Física')}
                            </span>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-extrabold text-teal-700 dark:text-teal-400">{item.price}</p>
                        {item.hasDelivery && <span className="text-[10px] text-green-600 dark:text-green-400 font-medium">Entrega Disponível</span>}
                      </div>
                    </div>
                    
                    <div className="mt-3 pt-3 border-t border-gray-50 dark:border-gray-700 flex justify-end">
                        {item.url ? (
                          <a 
                            href={item.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="w-full text-center bg-teal-600 text-white px-3 py-2 rounded-lg text-sm font-bold hover:bg-teal-700 transition flex items-center justify-center shadow-sm"
                          >
                            Comprar Agora <ShoppingCart className="w-4 h-4 ml-2" />
                          </a>
                        ) : (
                          <button className="w-full text-center bg-gray-50 dark:bg-gray-700 text-gray-400 dark:text-gray-500 px-3 py-2 rounded-lg text-sm font-bold cursor-not-allowed">
                              Apenas Loja Física
                          </button>
                        )}
                    </div>
                  </div>
                ))}
            </div>
        </>
      )}
      
      {!hasSearched && !loading && (
        <div className="flex-1 flex flex-col justify-center items-center text-center opacity-50 pb-20">
            <div className="flex justify-center space-x-4 mb-4 grayscale opacity-60">
                <div className="w-8 h-8 bg-red-200 rounded-full"></div>
                <div className="w-8 h-8 bg-blue-200 rounded-full"></div>
                <div className="w-8 h-8 bg-yellow-200 rounded-full"></div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Comparamos preços em Drogasil, Raia, Pague Menos, Ultrafarma e mais.</p>
        </div>
      )}
    </div>
  );
};

export default PriceSearch;
