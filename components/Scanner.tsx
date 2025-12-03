import React, { useState, useRef } from 'react';
import { Camera, Upload, CheckCircle, AlertTriangle, Loader2, FileText, Plus, Calendar, UserRound } from 'lucide-react';
import { analyzePrescriptionImage } from '../services/geminiService';
import { Medication } from '../types';

interface ScannerProps {
  onScanComplete: (meds: Medication[]) => void;
}

const Scanner: React.FC<ScannerProps> = ({ onScanComplete }) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("image/jpeg");
  const [fileName, setFileName] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<{ medications: any[], warnings: string[] } | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      setMimeType(file.type);
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setPreview(base64String);
        setError(null);
        setResults(null); // Reset previous results
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!preview) return;
    
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const base64Data = preview.split(',')[1];
      const result = await analyzePrescriptionImage(base64Data, mimeType);
      setResults(result);
    } catch (err) {
      setError("Não foi possível analisar o documento. Verifique a nitidez e tente novamente.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddToTreatment = () => {
    if (!results) return;

    const mappedMeds: Medication[] = results.medications.map((m: any, idx: number) => {
        // Calculate initial next dose time (Current time + interval, or default 24h)
        const interval = m.intervalHours || 24;
        const now = Date.now();
        
        // Try to parse numeric quantity for stock tracking (e.g. "30 comprimidos" -> 30)
        let totalDoses = 0;
        if (m.quantity) {
           const numbers = m.quantity.match(/\d+/);
           if (numbers) {
              totalDoses = parseInt(numbers[0], 10);
           }
        }
        
        return {
          id: Date.now().toString() + idx,
          name: m.name,
          dosage: m.dosage,
          posology: m.posology,
          quantity: m.quantity,
          form: m.form,
          duration: m.duration,
          doctorName: m.doctorName,
          doctorCRM: m.doctorCRM,
          prescriptionDate: m.prescriptionDate,
          
          // Alarm Logic
          intervalHours: interval,
          lastTakenTime: now,
          nextDoseTime: now + (interval * 60 * 60 * 1000), // Next dose is interval from now
          status: 'ok',
          
          // Stock Logic
          totalDoses: totalDoses > 0 ? totalDoses : 30, // Default to 30 if not found
          dosesTaken: 0,

          addedAt: now,
          notes: results.warnings.length > 0 ? results.warnings.join(' | ') : undefined
        };
    });

    onScanComplete(mappedMeds);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto p-4 pb-24">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
        <Camera className="mr-2 text-teal-600 dark:text-teal-400" /> Escanear Receita
      </h2>
      
      {/* Upload Area */}
      {!results && (
        <div className="w-full bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-6 transition-colors duration-200">
          <div 
            className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg h-56 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors relative overflow-hidden"
            onClick={() => fileInputRef.current?.click()}
          >
            {preview ? (
              mimeType.includes('pdf') ? (
                 <div className="flex flex-col items-center text-red-500">
                    <FileText className="w-16 h-16 mb-2" />
                    <span className="font-semibold">{fileName}</span>
                 </div>
              ) : (
                <img src={preview} alt="Preview" className="w-full h-full object-contain" />
              )
            ) : (
              <>
                <Upload className="w-10 h-10 text-gray-400 mb-2" />
                <p className="text-sm text-gray-500 dark:text-gray-300 font-medium">Foto ou PDF da Receita</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Toque para selecionar</p>
              </>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*,application/pdf" 
              onChange={handleFileChange}
            />
          </div>

          <div className="mt-4 flex space-x-3">
             <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-900/30 rounded-lg border border-teal-200 dark:border-teal-700"
             >
                <Camera className="w-4 h-4 inline mr-1" /> Câmera / Galeria
             </button>
             {/* Note: PDF is handled via system file picker typically */}
          </div>

          {error && (
            <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-300 text-sm rounded-lg flex items-start border border-red-100 dark:border-red-900/50">
              <AlertTriangle className="w-5 h-5 mr-2 flex-shrink-0" />
              {error}
            </div>
          )}

          <button
            onClick={handleAnalyze}
            disabled={!preview || isAnalyzing}
            className={`mt-6 w-full py-3 rounded-xl font-bold text-white flex items-center justify-center transition-all shadow-md ${
              !preview || isAnalyzing 
                ? 'bg-gray-300 dark:bg-gray-600 cursor-not-allowed' 
                : 'bg-teal-600 hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500'
            }`}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="animate-spin mr-2" /> Analisando IA Pro...
              </>
            ) : (
              <>
                <CheckCircle className="mr-2" /> Processar Receita
              </>
            )}
          </button>
        </div>
      )}

      {/* Results Area */}
      {results && (
        <div className="w-full animate-fade-in space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-teal-100 dark:border-teal-900/50 overflow-hidden">
            <div className="bg-teal-600 dark:bg-teal-700 p-4 text-white flex justify-between items-center">
              <h3 className="font-bold flex items-center"><CheckCircle className="mr-2 w-5 h-5"/> Receita Identificada</h3>
              <button onClick={() => setResults(null)} className="text-xs bg-teal-700 dark:bg-teal-800 px-2 py-1 rounded hover:bg-teal-800">Escanear Outra</button>
            </div>
            
            <div className="p-4 space-y-4">
              {/* Doctor Info */}
              {(results.medications[0]?.doctorName || results.medications[0]?.prescriptionDate) && (
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/50 p-2 rounded-lg">
                   <div className="flex items-center">
                      <UserRound className="w-3 h-3 mr-1" />
                      {results.medications[0]?.doctorName || "Médico não ident."} ({results.medications[0]?.doctorCRM || "S/CRM"})
                   </div>
                   <div className="flex items-center">
                      <Calendar className="w-3 h-3 mr-1" />
                      {results.medications[0]?.prescriptionDate || "Data desc."}
                   </div>
                </div>
              )}

              {/* Warnings */}
              {results.warnings && results.warnings.length > 0 && (
                <div className="bg-orange-50 dark:bg-orange-900/20 border-l-4 border-orange-400 p-3 rounded text-sm text-orange-800 dark:text-orange-200">
                  <div className="font-bold flex items-center mb-1"><AlertTriangle className="w-4 h-4 mr-1"/> Atenção</div>
                  <ul className="list-disc list-inside text-xs space-y-1">
                    {results.warnings.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
              )}

              {/* Meds List */}
              <div className="space-y-3">
                {results.medications.map((med: any, idx: number) => (
                  <div key={idx} className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 hover:border-teal-300 dark:hover:border-teal-500 transition-colors bg-white dark:bg-gray-700/30">
                    <div className="flex justify-between items-start">
                        <h4 className="font-bold text-gray-800 dark:text-gray-100 text-lg">{med.name}</h4>
                        <span className="text-xs font-bold bg-teal-100 dark:bg-teal-900 text-teal-800 dark:text-teal-200 px-2 py-0.5 rounded-full">{med.dosage}</span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1"><span className="font-semibold">Posologia:</span> {med.posology}</p>
                    {med.intervalHours && <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold mt-1">🕒 Alarmes a cada {med.intervalHours}h</p>}
                    {med.form && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Forma: {med.form}</p>}
                    {med.duration && <p className="text-xs text-gray-500 dark:text-gray-400">Duração: {med.duration}</p>}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 bg-gray-50 dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
               <button 
                  onClick={handleAddToTreatment}
                  className="w-full bg-teal-600 hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500 text-white font-bold py-3 rounded-lg flex items-center justify-center shadow-lg transition-transform active:scale-95"
               >
                  <Plus className="w-5 h-5 mr-2" /> Adicionar ao Meu Tratamento
               </button>
            </div>
          </div>
        </div>
      )}

      {!results && (
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg text-xs text-blue-800 dark:text-blue-300 w-full mt-4 flex items-start border border-blue-100 dark:border-blue-900/30">
          <FileText className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
          <p>A tecnologia OCR Pro detecta caligrafia, nomes de médicos, datas e duração do tratamento. Para melhores resultados, garanta boa iluminação.</p>
        </div>
      )}
    </div>
  );
};

export default Scanner;