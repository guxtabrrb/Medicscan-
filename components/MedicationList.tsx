import React, { useEffect, useState, useRef } from 'react';
import { Pill, Clock, Trash2, BellRing, Check, AlertTriangle, PackageOpen, Settings, X, Save, Calendar, Plus } from 'lucide-react';
import { Medication } from '../types';

interface MedicationListProps {
  medications: Medication[];
  onRemove: (id: string) => void;
  onTakeDose: (id: string) => void;
  onUpdateMedication: (id: string, updates: Partial<Medication>) => void;
  onAddManual: () => void;
}

const MedicationList: React.FC<MedicationListProps> = ({ medications, onRemove, onTakeDose, onUpdateMedication, onAddManual }) => {
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [editingMed, setEditingMed] = useState<Medication | null>(null);
  
  // Temp states for editing
  const [editNextDose, setEditNextDose] = useState('');
  const [editStock, setEditStock] = useState('');

  // Audio Context Ref for beeping
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
      checkNotifications();
    }, 10000); // Check every 10s for smoother UI updates
    return () => clearInterval(timer);
  }, [medications]);

  // Effect to handle Haptics and Sound when late items exist
  useEffect(() => {
    const lateItems = medications.filter(m => {
        if (!m.nextDoseTime) return false;
        return (m.nextDoseTime - currentTime) < 0;
    });

    if (lateItems.length > 0) {
        // 1. Vibrate device (SOS pattern mostly supported on Android)
        if (navigator.vibrate) {
            navigator.vibrate([200, 100, 200]);
        }

        // 2. Play Sound (Simple Beep via Web Audio API)
        playAlertSound();
    }
  }, [medications, currentTime]); // Re-run when time updates and items are still late

  const playAlertSound = () => {
    try {
        if (!audioCtxRef.current) {
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
            if (AudioContext) {
                audioCtxRef.current = new AudioContext();
            }
        }
        
        if (audioCtxRef.current && audioCtxRef.current.state === 'running') {
            const osc = audioCtxRef.current.createOscillator();
            const gain = audioCtxRef.current.createGain();
            
            osc.connect(gain);
            gain.connect(audioCtxRef.current.destination);
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, audioCtxRef.current.currentTime); // A4
            osc.frequency.exponentialRampToValueAtTime(880, audioCtxRef.current.currentTime + 0.1);
            
            gain.gain.setValueAtTime(0.1, audioCtxRef.current.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + 0.5);
            
            osc.start();
            osc.stop(audioCtxRef.current.currentTime + 0.5);
        }
    } catch (e) {
        console.warn("Audio play failed (user interaction needed first usually)", e);
    }
  };

  const checkNotifications = () => {
    medications.forEach(med => {
      if (med.nextDoseTime && med.nextDoseTime <= Date.now()) {
        // In a real app, implement robust push notification logic here
      }
    });
  };

  const getStatus = (nextTime?: number) => {
    if (!nextTime) return 'unknown';
    const diff = nextTime - currentTime;
    if (diff < 0) return 'late';
    if (diff < 60 * 60 * 1000) return 'soon'; // Warn 1 hour before
    return 'ok';
  };

  const formatTimeRemaining = (nextTime?: number) => {
    if (!nextTime) return '--:--';
    const diff = nextTime - currentTime;
    
    if (diff < 0) {
      const lateMins = Math.abs(Math.floor(diff / 60000));
      const hours = Math.floor(lateMins / 60);
      const mins = lateMins % 60;
      return `+ ${hours > 0 ? `${hours}h ` : ''}${mins}min`;
    }

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours === 0) return `${minutes} min`;
    return `${hours}h ${minutes}m`;
  };

  const formatNextTime = (timestamp?: number) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const handleOpenEdit = (med: Medication) => {
      setEditingMed(med);
      const date = new Date(med.nextDoseTime || Date.now());
      const localDate = new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
      setEditNextDose(localDate.toISOString().slice(0, 16));
      
      const currentStock = Math.max(0, (med.totalDoses || 0) - (med.dosesTaken || 0));
      setEditStock(currentStock.toString());
  };

  const handleSaveEdit = () => {
      if (!editingMed) return;
      
      const newNextTime = new Date(editNextDose).getTime();
      const newStock = parseInt(editStock);
      
      onUpdateMedication(editingMed.id, {
          nextDoseTime: newNextTime,
          totalDoses: newStock,
          dosesTaken: 0 
      });
      
      setEditingMed(null);
  };

  if (medications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-400 dark:text-gray-500 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 mx-4 transition-colors">
        <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-full mb-4">
             <BellRing className="w-8 h-8 opacity-20 text-gray-800 dark:text-gray-200" />
        </div>
        <p className="font-medium text-gray-500 dark:text-gray-400">Sem alarmes ativos.</p>
        <p className="text-sm mb-4">Escaneie uma receita para começar.</p>
        <button 
          onClick={onAddManual}
          className="text-teal-600 dark:text-teal-400 text-sm font-bold flex items-center bg-teal-50 dark:bg-teal-900/30 px-4 py-2 rounded-full hover:bg-teal-100 dark:hover:bg-teal-900/50 transition"
        >
          <Plus className="w-4 h-4 mr-1" /> Criar Alarme Manual
        </button>
      </div>
    );
  }

  const sortedMeds = [...medications].sort((a, b) => {
     if (!a.nextDoseTime) return 1;
     if (!b.nextDoseTime) return -1;
     return a.nextDoseTime - b.nextDoseTime;
  });

  const lateCount = sortedMeds.filter(m => getStatus(m.nextDoseTime) === 'late').length;

  return (
    <div className="w-full max-w-md mx-auto space-y-4 pb-20">
      
      {/* Global Alert Banner */}
      {lateCount > 0 && (
        <div className="bg-gradient-to-r from-red-600 to-orange-600 dark:from-red-800 dark:to-orange-800 rounded-xl p-4 mx-4 text-white shadow-lg shadow-red-500/30 animate-pulse flex items-center justify-between border-2 border-red-400 dark:border-red-500">
           <div className="flex items-center">
              <div className="bg-white/20 p-2 rounded-full mr-3">
                 <BellRing className="w-6 h-6 text-white animate-wiggle" />
              </div>
              <div>
                <p className="font-bold text-lg leading-tight">{lateCount} Dose{lateCount > 1 ? 's' : ''} Atrasada{lateCount > 1 ? 's' : ''}!</p>
                <p className="text-xs text-red-100 font-medium">Regularize seu horário agora.</p>
              </div>
           </div>
        </div>
      )}
      
      <div className="flex justify-between items-center mb-2 px-4">
         <h2 className="text-xl font-bold text-gray-800 dark:text-white">Próximas Doses</h2>
         <span className="text-xs bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 border border-teal-100 dark:border-teal-800 px-2 py-1 rounded-full flex items-center font-semibold">
             <Clock className="w-3 h-3 mr-1" /> Tempo Real
         </span>
      </div>

      <div className="space-y-3 px-4">
        {sortedMeds.map((med) => {
            const status = getStatus(med.nextDoseTime);
            const timeLeft = formatTimeRemaining(med.nextDoseTime);
            
            // Calculate Interval Progress Bar (Time)
            const intervalMs = (med.intervalHours || 24) * 60 * 60 * 1000;
            const startTime = med.lastTakenTime || (med.nextDoseTime! - intervalMs);
            const elapsed = currentTime - startTime;
            let progress = Math.min(100, Math.max(0, (elapsed / intervalMs) * 100));
            
            // Calculate Stock Progress Bar (Quantity)
            const totalDoses = med.totalDoses || 30; // Default or parsed
            const dosesTaken = med.dosesTaken || 0;
            const dosesRemaining = Math.max(0, totalDoses - dosesTaken);
            const stockPercent = Math.min(100, Math.max(0, (dosesRemaining / totalDoses) * 100));

            // Visual Styles
            let cardStyle = "bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700";
            let statusBadgeStyle = "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300";
            let statusText = "NO PRAZO";
            let timerColor = "text-gray-700 dark:text-gray-200";
            let progressBarColor = "bg-teal-500";
            
            if (status === 'late') {
                // Vibrant Gradient Background for Late Items
                cardStyle = "bg-gradient-to-br from-red-50 via-red-100 to-orange-100 dark:from-red-900/40 dark:via-red-900/20 dark:to-orange-900/10 border-red-300 dark:border-red-500 shadow-lg shadow-red-200/50 dark:shadow-none";
                statusBadgeStyle = "bg-red-600 text-white animate-pulse shadow-md";
                statusText = "ATRASADO";
                timerColor = "text-red-600 dark:text-red-400 drop-shadow-sm";
                progressBarColor = "bg-gradient-to-r from-red-500 to-orange-500";
                progress = 100; // Full bar when late
            } else if (status === 'soon') {
                cardStyle = "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 shadow-amber-50 dark:shadow-none";
                statusBadgeStyle = "bg-amber-100 dark:bg-amber-800 text-amber-800 dark:text-amber-200";
                statusText = "EM BREVE";
                timerColor = "text-amber-700 dark:text-amber-400";
                progressBarColor = "bg-amber-500";
            }

            return (
            <div key={med.id} className={`${cardStyle} border rounded-2xl p-4 shadow-sm transition-all duration-300 relative overflow-hidden group`}>
                
                <div className="flex justify-between items-start mb-3">
                    <div className="flex items-start">
                        <div className={`p-2 rounded-xl mr-3 ${status === 'late' ? 'bg-white/50 dark:bg-red-900/50 text-red-600 dark:text-red-400' : 'bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400'}`}>
                            <Pill className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-800 dark:text-white leading-tight">{med.name}</h3>
                            <p className="text-xs text-gray-600 dark:text-gray-300 font-medium mt-0.5 opacity-80">{med.dosage} • {med.form || 'Comprimido'}</p>
                        </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-lg uppercase tracking-wide flex items-center ${statusBadgeStyle}`}>
                        {status === 'late' && <AlertTriangle className="w-3 h-3 mr-1 animate-pulse" />}
                        {statusText}
                    </span>
                </div>

                {/* Big Timer Row */}
                <div className={`flex items-center justify-between rounded-xl p-3 mb-3 border ${status === 'late' ? 'bg-white/60 dark:bg-red-900/10 border-red-200 dark:border-red-500/30' : 'bg-white/60 dark:bg-black/20 border-gray-100/50 dark:border-gray-700/50'}`}>
                    <div className="flex flex-col">
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${status === 'late' ? 'text-red-800 dark:text-red-300' : 'text-gray-400 dark:text-gray-500'}`}>Próximo Horário</span>
                        <div className="flex items-center text-xl font-bold text-gray-800 dark:text-gray-200">
                             {formatNextTime(med.nextDoseTime)}
                        </div>
                    </div>
                    
                    <div className={`h-8 w-px mx-2 ${status === 'late' ? 'bg-red-300 dark:bg-red-700' : 'bg-gray-300 dark:bg-gray-600'}`}></div>

                    <div className="flex flex-col items-end">
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${status === 'late' ? 'text-red-800 dark:text-red-300' : 'text-gray-400 dark:text-gray-500'}`}>
                            {status === 'late' ? 'Tempo de Atraso' : 'Faltam'}
                        </span>
                        <div className={`text-2xl font-black flex items-center ${timerColor}`}>
                            {timeLeft}
                        </div>
                    </div>
                </div>

                {/* Time Progress Bar */}
                <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden mb-3">
                    <div 
                        className={`h-full rounded-full transition-all duration-1000 ease-out ${progressBarColor} ${status === 'late' ? 'animate-pulse' : ''}`} 
                        style={{ width: `${progress}%` }}
                    />
                </div>
                
                {/* Stock / Quantity Progress Bar */}
                <div className="mb-4">
                    <div className="flex justify-between items-center text-[10px] text-gray-500 dark:text-gray-400 mb-1">
                        <span className="flex items-center font-bold"><PackageOpen className="w-3 h-3 mr-1" /> Estoque do Tratamento</span>
                        <span>Restam <b>{dosesRemaining}</b> de {totalDoses}</span>
                    </div>
                    <div className="w-full bg-indigo-50 dark:bg-indigo-900/30 h-2 rounded-full overflow-hidden border border-indigo-100 dark:border-indigo-900/50">
                         <div 
                            className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-purple-500 transition-all duration-500"
                            style={{ width: `${stockPercent}%` }}
                         />
                    </div>
                </div>
                
                {/* Actions */}
                <div className="flex space-x-3">
                    <button 
                        onClick={() => onTakeDose(med.id)}
                        className={`flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center shadow-md active:scale-95 transition-transform ${
                            status === 'late' 
                            ? 'bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white shadow-red-300/50 dark:shadow-none animate-pulse' 
                            : 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-200 dark:shadow-none'
                        }`}
                    >
                        <Check className="w-5 h-5 mr-2" />
                        {status === 'late' ? 'TOMAR AGORA' : 'Confirmar Dose'}
                    </button>
                    
                    <button 
                        onClick={() => handleOpenEdit(med)}
                        className="w-12 flex items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/50 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        title="Editar Quantidade/Horário"
                    >
                        <Settings className="w-5 h-5" />
                    </button>
                    
                    <button 
                        onClick={() => onRemove(med.id)}
                        className="w-12 flex items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/50 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                        title="Remover medicamento"
                    >
                        <Trash2 className="w-5 h-5" />
                    </button>
                </div>

            </div>
            );
        })}
        
        {/* Add Manual Button in List */}
        <button 
          onClick={onAddManual}
          className="w-full py-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-2xl flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 hover:text-teal-600 dark:hover:text-teal-400 hover:border-teal-300 dark:hover:border-teal-700 hover:bg-teal-50 dark:hover:bg-teal-900/20 transition-all group"
        >
           <Clock className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" />
           <span className="text-xs font-bold uppercase tracking-wider">Adicionar Alarme Manual</span>
        </button>
      </div>

      {/* EDIT MODAL */}
      {editingMed && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
           <div className="bg-white dark:bg-gray-800 w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-slide-up border border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center mb-6 border-b border-gray-100 dark:border-gray-700 pb-4">
                 <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
                    <Settings className="w-5 h-5 mr-2 text-teal-600 dark:text-teal-400" /> Editar {editingMed.name}
                 </h3>
                 <button onClick={() => setEditingMed(null)} className="p-1 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600">
                    <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                 </button>
              </div>

              <div className="space-y-5">
                 {/* Stock Edit */}
                 <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 flex items-center">
                       <PackageOpen className="w-4 h-4 mr-1.5 text-indigo-500" /> Estoque Atual (Quantidade)
                    </label>
                    <input 
                      type="number" 
                      value={editStock}
                      onChange={(e) => setEditStock(e.target.value)}
                      className="w-full text-lg font-bold text-gray-800 dark:text-white bg-white dark:bg-gray-900 border-2 border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 focus:border-teal-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">Isso atualizará a contagem restante.</p>
                 </div>

                 {/* Time Edit */}
                 <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 flex items-center">
                       <Calendar className="w-4 h-4 mr-1.5 text-blue-500" /> Próxima Dose
                    </label>
                    <input 
                      type="datetime-local" 
                      value={editNextDose}
                      onChange={(e) => setEditNextDose(e.target.value)}
                      className="w-full text-sm font-medium text-gray-800 dark:text-white bg-white dark:bg-gray-900 border-2 border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 focus:border-teal-500 focus:outline-none"
                    />
                 </div>
                 
                 <div className="pt-2">
                    <button 
                      onClick={handleSaveEdit}
                      className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-4 rounded-xl flex items-center justify-center shadow-lg active:scale-95 transition-transform"
                    >
                       <Save className="w-5 h-5 mr-2" /> Salvar Alterações
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}

    </div>
  );
};

export default MedicationList;