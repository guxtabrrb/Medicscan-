
import React, { useState } from 'react';
import { Search, FileText, AlertOctagon, Info, Loader2, Baby, PersonStanding, HeartPulse, MessageCircle, AlertTriangle } from 'lucide-react';
import { getDrugDetails } from '../services/geminiService';
import { DrugInfo } from '../types';

interface LeafletProps {
    onOpenChat: () => void;
}

const LeafletSearch: React.FC<LeafletProps> = ({ onOpenChat }) => {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<DrugInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'simple' | 'technical'>('simple');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const data = await getDrugDetails(query);
      if (data) {
        setResult(data);
      } else {
        setError("Não foi possível encontrar a bula deste medicamento. Tente verificar o nome.");
      }
    } catch (err) {
      console.error(err);
      setError("Ocorreu um erro ao buscar as informações. Verifique sua conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-4 pb-24">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
        <FileText className="mr-2 text-teal-600 dark:text-teal-400" /> Bulário Inteligente
      </h2>

      <form onSubmit={handleSearch} className="mb-6 relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Busque um medicamento (ex: Amoxicilina)"
          className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white focus:ring-2 focus:ring-teal-500 focus:outline-none shadow-sm"
        />
        <Search className="absolute left-3 top-3.5 text-gray-400 dark:text-gray-500 w-5 h-5" />
        <button 
          type="submit" 
          disabled={loading || !query}
          className="absolute right-2 top-2 bg-teal-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-teal-700 transition disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Ver Bula'}
        </button>
      </form>
      
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-300 p-4 rounded-xl flex items-center text-sm mb-4 border border-red-100 dark:border-red-900/30">
           <AlertTriangle className="w-5 h-5 mr-2 flex-shrink-0" />
           {error}
        </div>
      )}

      {loading && (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400 animate-fade-in">
           <div className="relative w-12 h-12 mx-auto mb-4">
              <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-teal-600 rounded-full border-t-transparent animate-spin"></div>
              <FileText className="absolute inset-0 m-auto w-5 h-5 text-teal-600" />
           </div>
           <p className="font-semibold text-gray-700 dark:text-gray-300">Analisando Bula Oficial...</p>
           <p className="text-xs text-gray-400 mt-1 max-w-[200px] mx-auto">Nossa IA está lendo documentos da ANVISA e bases farmacológicas.</p>
        </div>
      )}

      {result && (
        <div className="animate-fade-in space-y-4">
          <div className="flex space-x-2 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
             <button 
                onClick={() => setMode('simple')} 
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${mode === 'simple' ? 'bg-white dark:bg-gray-700 shadow text-teal-700 dark:text-teal-300' : 'text-gray-500 dark:text-gray-400'}`}
             >
                Linguagem Simples
             </button>
             <button 
                onClick={() => setMode('technical')} 
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${mode === 'technical' ? 'bg-white dark:bg-gray-700 shadow text-teal-700 dark:text-teal-300' : 'text-gray-500 dark:text-gray-400'}`}
             >
                Técnico
             </button>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden border border-gray-100 dark:border-gray-700 transition-colors">
            <div className="bg-teal-50 dark:bg-teal-900/20 p-4 border-b border-teal-100 dark:border-teal-900/30 flex justify-between items-start">
              <div>
                 <h3 className="text-xl font-bold text-teal-900 dark:text-teal-100 capitalize">{result.name}</h3>
                 <p className="text-sm text-teal-700 dark:text-teal-300 mt-1">{result.description}</p>
              </div>
              <button 
                 onClick={onOpenChat}
                 className="bg-white dark:bg-gray-700 p-2 rounded-full shadow-sm text-teal-600 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-200"
                 title="Chat Explicativo"
              >
                  <MessageCircle className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-4 space-y-6">
              {/* Main Explanation */}
              <div>
                <h4 className="flex items-center text-sm font-bold text-gray-800 dark:text-white mb-2">
                  <Info className="w-4 h-4 mr-2 text-blue-500" /> 
                  {mode === 'simple' ? 'Para que serve?' : 'Farmacologia'}
                </h4>
                <div className={`p-4 rounded-xl leading-relaxed text-sm ${mode === 'simple' ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-900 dark:text-blue-100' : 'bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-mono text-xs'}`}>
                    {mode === 'simple' ? result.simpleExplanation : result.technicalExplanation}
                </div>
              </div>

              {/* Usage */}
              <div>
                <h4 className="flex items-center text-sm font-bold text-gray-800 dark:text-white mb-2">
                  <Info className="w-4 h-4 mr-2 text-teal-500" /> Como usar
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700 p-3 rounded-lg border border-gray-100 dark:border-gray-600">{result.usage}</p>
              </div>

              {/* Special Populations Grid */}
              <div>
                 <h4 className="flex items-center text-sm font-bold text-gray-800 dark:text-white mb-3">
                    <HeartPulse className="w-4 h-4 mr-2 text-red-500" /> Grupos de Risco
                 </h4>
                 <div className="grid grid-cols-1 gap-3">
                    <div className="flex items-start p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-100 dark:border-red-900/30">
                       <PersonStanding className="w-5 h-5 text-red-500 mr-2 flex-shrink-0" />
                       <div>
                          <p className="text-xs font-bold text-red-700 dark:text-red-300">Idosos</p>
                          <p className="text-xs text-red-600 dark:text-red-200">{result.specialPopulations?.elderly || "Sem dados específicos."}</p>
                       </div>
                    </div>
                    <div className="flex items-start p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-100 dark:border-purple-900/30">
                       <Baby className="w-5 h-5 text-purple-500 mr-2 flex-shrink-0" />
                       <div>
                          <p className="text-xs font-bold text-purple-700 dark:text-purple-300">Gestantes/Crianças</p>
                          <p className="text-xs text-purple-600 dark:text-purple-200">
                            {result.specialPopulations?.pregnancy} / {result.specialPopulations?.children}
                          </p>
                       </div>
                    </div>
                 </div>
              </div>

              {/* Side Effects */}
              {result.sideEffects && result.sideEffects.length > 0 && (
                <div>
                  <h4 className="flex items-center text-sm font-bold text-gray-800 dark:text-white mb-2">
                    <AlertOctagon className="w-4 h-4 mr-2 text-orange-500" /> Efeitos Colaterais
                  </h4>
                  <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-300 pl-2 space-y-1 bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                    {result.sideEffects.slice(0, 5).map((effect, idx) => (
                      <li key={idx}>{effect}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {/* Contraindications - Added field visualization */}
              {result.contraindications && result.contraindications.length > 0 && (
                <div>
                   <h4 className="flex items-center text-sm font-bold text-gray-800 dark:text-white mb-2">
                    <AlertTriangle className="w-4 h-4 mr-2 text-red-600" /> Contraindicações
                  </h4>
                  <ul className="list-disc list-inside text-sm text-red-700 dark:text-red-300 pl-2 space-y-1 bg-red-50 dark:bg-red-900/10 p-3 rounded-lg border border-red-100 dark:border-red-900/30">
                    {result.contraindications.slice(0, 5).map((contra, idx) => (
                      <li key={idx}>{contra}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-700/50 p-3 text-center border-t border-gray-200 dark:border-gray-700">
               <button onClick={onOpenChat} className="text-sm text-teal-700 dark:text-teal-300 font-semibold hover:underline flex items-center justify-center">
                  <MessageCircle className="w-4 h-4 mr-1"/> Ainda tem dúvidas? Falar com IA
               </button>
            </div>
          </div>
        </div>
      )}

      {!result && !loading && !error && (
         <div className="mt-8 text-center opacity-50">
            <FileText className="w-16 h-16 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
            <p className="text-sm text-gray-500 dark:text-gray-400">Digite o nome para ver a bula detalhada</p>
         </div>
      )}
    </div>
  );
};

export default LeafletSearch;
