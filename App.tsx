import React, { useState, useEffect } from 'react';
import { AppView, Medication, UserProfile } from './types';
import Navigation from './components/Navigation';
import Scanner from './components/Scanner';
import MedicationList from './components/MedicationList';
import SmartChat from './components/SmartChat';
import LeafletSearch from './components/LeafletSearch';
import PriceSearch from './components/PriceSearch';
import Profile from './components/Profile';
import Premium from './components/Premium';
import ManualEntry from './components/ManualEntry';
import { ShieldCheck, UserCircle, PlusCircle, Crown, Bot, Moon, Sun } from 'lucide-react';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [userMeds, setUserMeds] = useState<Medication[]>([]);
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState<UserProfile>({
    name: "Dr. Paciente",
    email: "usuario@medicscan.pro",
    isPremium: false,
    history: [],
    activeMeds: [],
    preferences: { notifications: true, useLocation: true }
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  const handleScanComplete = (newMeds: Medication[]) => {
    setUserMeds(prev => [...newMeds, ...prev]);
    // Also update history in a real app
    setCurrentView(AppView.DASHBOARD);
  };

  const handleManualAdd = (newMed: Medication) => {
    setUserMeds(prev => [newMed, ...prev]);
    setCurrentView(AppView.DASHBOARD);
  };

  const handleRemoveMed = (id: string) => {
    setUserMeds(prev => prev.filter(m => m.id !== id));
  };

  const handleUpdateMedication = (id: string, updates: Partial<Medication>) => {
    setUserMeds(prev => prev.map(med => med.id === id ? { ...med, ...updates } : med));
  };

  const handleUpdateUser = (updates: Partial<UserProfile>) => {
    setUser(prev => ({ ...prev, ...updates }));
  };

  const handleTakeDose = (id: string) => {
    setUserMeds(prev => prev.map(med => {
        if (med.id === id) {
            const now = Date.now();
            const interval = med.intervalHours || 24;
            // Calculate next dose based on NOW, assuming they just took it
            return {
                ...med,
                lastTakenTime: now,
                nextDoseTime: now + (interval * 60 * 60 * 1000),
                dosesTaken: (med.dosesTaken || 0) + 1 // Increment taken count
            };
        }
        return med;
    }));
  };

  const renderContent = () => {
    switch (currentView) {
      case AppView.SCANNER:
        return <Scanner onScanComplete={handleScanComplete} />;
      case AppView.MANUAL:
        return <ManualEntry onAdd={handleManualAdd} onCancel={() => setCurrentView(AppView.DASHBOARD)} />;
      case AppView.CHAT:
        return (
          <div className="pb-20 relative">
             <button onClick={() => setCurrentView(AppView.LEAFLET)} className="absolute top-4 left-4 z-10 text-teal-600 font-bold text-sm bg-white dark:bg-gray-800 dark:text-teal-400 px-3 py-1 rounded-full shadow">← Voltar</button>
             <SmartChat />
          </div>
        );
      case AppView.LEAFLET:
        return <LeafletSearch onOpenChat={() => setCurrentView(AppView.CHAT)} />;
      case AppView.PRICES:
        return <PriceSearch />;
      case AppView.PROFILE:
        return <Profile user={{...user, activeMeds: userMeds, history: userMeds}} onNavigate={setCurrentView} onUpdateUser={handleUpdateUser} />;
      case AppView.PREMIUM:
        return <Premium />;
      case AppView.DASHBOARD:
      default:
        return (
          <div className="pb-24">
            <div className="bg-teal-600 dark:bg-teal-800 text-white p-6 rounded-b-[2.5rem] shadow-xl mb-6 relative overflow-hidden transition-colors duration-300">
              {/* Decorative circle */}
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-teal-500 dark:bg-teal-700 rounded-full opacity-50"></div>
              
              <div className="flex justify-between items-center mb-6 relative z-10">
                <div className="flex items-center">
                  <div className="bg-white/20 p-2 rounded-2xl mr-3 backdrop-blur-sm border border-white/10 shadow-inner">
                    <img src="logo.png" alt="Logo" className="w-10 h-10 object-contain" onError={(e) => e.currentTarget.style.display = 'none'} />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold flex items-center">
                      MedicScan-IA
                      {!user.isPremium && <span className="ml-2 text-[10px] bg-teal-800 dark:bg-teal-900 px-2 py-0.5 rounded-full text-teal-200">Free</span>}
                    </h1>
                    <p className="text-teal-100 text-sm">Sua saúde organizada.</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={toggleDarkMode}
                    className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm cursor-pointer hover:bg-white/30 transition"
                  >
                    {darkMode ? <Sun className="w-6 h-6 text-yellow-300" /> : <Moon className="w-6 h-6 text-white" />}
                  </button>
                  <div 
                    className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm cursor-pointer hover:bg-white/30 transition"
                    onClick={() => setCurrentView(AppView.PROFILE)}
                  >
                     <UserCircle className="w-6 h-6 text-white" />
                  </div>
                </div>
              </div>
              
              {!user.isPremium && (
                <div 
                   onClick={() => setCurrentView(AppView.PREMIUM)}
                   className="bg-gradient-to-r from-yellow-400 to-orange-500 dark:from-yellow-500 dark:to-orange-600 p-3 rounded-xl flex items-center justify-between cursor-pointer shadow-lg transform transition hover:scale-[1.02]"
                >
                   <div className="flex items-center text-white">
                      <Crown className="w-5 h-5 mr-2" fill="white" />
                      <div>
                         <p className="text-xs font-bold uppercase">Seja Premium</p>
                         <p className="text-[10px] opacity-90">IA ilimitada e preços reais</p>
                      </div>
                   </div>
                   <div className="bg-white/20 px-2 py-1 rounded text-[10px] font-bold text-white">Ver</div>
                </div>
              )}
            </div>
            
            <div className="px-4">
               <div className="flex justify-between items-center mb-3">
                  <h2 className="text-lg font-bold text-gray-800 dark:text-white">Tratamento Atual</h2>
                  <button 
                    onClick={() => setCurrentView(AppView.SCANNER)}
                    className="text-teal-600 dark:text-teal-400 text-sm font-bold flex items-center hover:bg-teal-50 dark:hover:bg-teal-900/30 px-2 py-1 rounded-lg transition"
                  >
                    <PlusCircle className="w-4 h-4 mr-1" /> Adicionar
                  </button>
               </div>
               
               <MedicationList 
                  medications={userMeds} 
                  onRemove={handleRemoveMed} 
                  onTakeDose={handleTakeDose}
                  onUpdateMedication={handleUpdateMedication}
                  onAddManual={() => setCurrentView(AppView.MANUAL)}
               />
               
               {userMeds.length === 0 && (
                  <div className="bg-white border-dashed border-2 border-gray-300 rounded-xl p-8 text-center mt-4 hidden">
                     {/* Hidden because MedList empty state handles it now, keeping this just in case logic changes */}
                  </div>
               )}
               
               <div className="mt-8 bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 flex items-start border border-blue-100 dark:border-blue-900/50">
                  <ShieldCheck className="w-5 h-5 mr-3 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                  <p className="text-xs text-blue-800 dark:text-blue-300 leading-relaxed">
                    <strong>Aviso Legal:</strong> O MedicScan-IA utiliza Inteligência Artificial para auxiliar na leitura de receitas e gestão de medicamentos. As informações não substituem a consulta com médicos ou farmacêuticos.
                  </p>
               </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className={`min-h-screen flex flex-col relative font-sans transition-colors duration-300 ${darkMode ? 'dark' : ''} bg-gray-50 dark:bg-gray-900`}>
      <main className="flex-1 w-full max-w-lg mx-auto bg-white dark:bg-gray-900 min-h-screen shadow-2xl relative transition-colors duration-300">
        {renderContent()}

        {/* Floating Chat Button */}
        {currentView !== AppView.CHAT && (
           <button 
             onClick={() => setCurrentView(AppView.CHAT)}
             className="fixed bottom-24 right-5 z-40 bg-gradient-to-br from-teal-500 to-teal-700 text-white p-3.5 rounded-full shadow-lg shadow-teal-200/50 dark:shadow-teal-900/50 hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center group"
             title="Falar com IA"
           >
             <Bot className="w-7 h-7" />
             <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-white dark:border-gray-800 animate-pulse"></span>
           </button>
        )}
      </main>
      
      <Navigation currentView={currentView} onNavigate={setCurrentView} />
    </div>
  );
};

export default App;