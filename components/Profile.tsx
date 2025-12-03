import React, { useState } from 'react';
import { User, Settings, History, Pill, Bell, LogOut, ChevronRight, Crown, Edit2, Check, X } from 'lucide-react';
import { UserProfile, AppView } from '../types';

interface ProfileProps {
  user: UserProfile;
  onNavigate: (view: AppView) => void;
  onUpdateUser: (updates: Partial<UserProfile>) => void;
}

const Profile: React.FC<ProfileProps> = ({ user, onNavigate, onUpdateUser }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editEmail, setEditEmail] = useState(user.email);

  const handleSave = () => {
    onUpdateUser({ name: editName, email: editEmail });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditName(user.name);
    setEditEmail(user.email);
    setIsEditing(false);
  };

  return (
    <div className="w-full max-w-md mx-auto p-4 pb-24">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6 flex items-center">
        <User className="mr-2 text-teal-600 dark:text-teal-400" /> Meu Perfil
      </h2>

      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 mb-6 flex items-start transition-colors relative">
        <div className="w-16 h-16 bg-teal-100 dark:bg-teal-900/30 rounded-full flex items-center justify-center text-teal-600 dark:text-teal-400 text-2xl font-bold mr-4 flex-shrink-0">
          {user.name.charAt(0).toUpperCase()}
        </div>
        
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase">Nome</label>
                <input 
                  type="text" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded px-2 py-1 text-sm text-gray-800 dark:text-white focus:outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase">Email</label>
                <input 
                  type="email" 
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded px-2 py-1 text-sm text-gray-800 dark:text-white focus:outline-none focus:border-teal-500"
                />
              </div>
              <div className="flex space-x-2 pt-1">
                <button 
                  onClick={handleSave}
                  className="flex items-center text-xs bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 rounded-lg transition"
                >
                  <Check className="w-3 h-3 mr-1" /> Salvar
                </button>
                <button 
                  onClick={handleCancel}
                  className="flex items-center text-xs bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-lg transition"
                >
                  <X className="w-3 h-3 mr-1" /> Cancelar
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex justify-between items-start">
                 <div>
                    <h3 className="font-bold text-lg text-gray-800 dark:text-white truncate pr-2">{user.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
                 </div>
                 <button 
                    onClick={() => setIsEditing(true)}
                    className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-teal-50 dark:hover:bg-teal-900/30 text-gray-500 dark:text-gray-400 hover:text-teal-600 dark:hover:text-teal-400 transition"
                 >
                    <Edit2 className="w-4 h-4" />
                 </button>
              </div>
              {!user.isPremium && (
                 <button 
                    onClick={() => onNavigate(AppView.PREMIUM)}
                    className="mt-3 text-xs bg-gradient-to-r from-yellow-400 to-orange-400 text-white px-3 py-1 rounded-full font-bold flex items-center w-fit shadow-sm hover:scale-105 transition-transform"
                 >
                    <Crown className="w-3 h-3 mr-1" fill="currentColor" /> Seja Premium
                 </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
         <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 text-center transition-colors">
            <Pill className="w-6 h-6 mx-auto text-teal-500 mb-1" />
            <span className="block text-2xl font-bold text-gray-800 dark:text-white">{user.activeMeds.length}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">Medicamentos Ativos</span>
         </div>
         <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 text-center transition-colors">
            <History className="w-6 h-6 mx-auto text-blue-500 mb-1" />
            <span className="block text-2xl font-bold text-gray-800 dark:text-white">{user.history.length}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">Receitas Escaneadas</span>
         </div>
      </div>

      {/* Menu Options */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden transition-colors">
         {[
           { icon: Bell, label: "Notificações e Lembretes", sub: "Ativado", color: "text-blue-500" },
           { icon: History, label: "Histórico de Receitas", sub: "Ver tudo", color: "text-purple-500" },
           { icon: Settings, label: "Preferências", sub: null, color: "text-gray-500" },
         ].map((item, idx) => (
           <button key={idx} className="w-full flex items-center justify-between p-4 border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition">
              <div className="flex items-center">
                 <div className={`p-2 rounded-lg bg-gray-50 dark:bg-gray-700 mr-3 ${item.color}`}>
                    <item.icon className="w-5 h-5" />
                 </div>
                 <div className="text-left">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{item.label}</p>
                    {item.sub && <p className="text-xs text-gray-400">{item.sub}</p>}
                 </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600" />
           </button>
         ))}
         
         <button className="w-full flex items-center p-4 hover:bg-red-50 dark:hover:bg-red-900/10 transition text-red-600 dark:text-red-400">
             <div className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 mr-3">
                <LogOut className="w-5 h-5" />
             </div>
             <span className="text-sm font-semibold">Sair da conta</span>
         </button>
      </div>

      <div className="mt-8 text-center">
         <p className="text-xs text-gray-400">MedicScan-IA v2.0</p>
         <p className="text-[10px] text-gray-300 mt-1">Todos os direitos reservados</p>
      </div>
    </div>
  );
};

export default Profile;