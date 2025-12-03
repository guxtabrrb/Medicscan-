import React, { useState } from 'react';
import { Save, X, Clock, Pill, Package, Calendar } from 'lucide-react';
import { Medication } from '../types';

interface ManualEntryProps {
  onAdd: (med: Medication) => void;
  onCancel: () => void;
}

const ManualEntry: React.FC<ManualEntryProps> = ({ onAdd, onCancel }) => {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [interval, setInterval] = useState('');
  const [stock, setStock] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !interval) return;

    const intervalHours = parseFloat(interval);
    const now = Date.now();
    const totalDoses = parseInt(stock) || 30;

    const newMed: Medication = {
      id: Date.now().toString(),
      name,
      dosage: dosage || 'Padrão',
      posology: `Tomar a cada ${intervalHours} horas`,
      quantity: `${totalDoses} unidades`,
      intervalHours: intervalHours,
      nextDoseTime: now + (intervalHours * 60 * 60 * 1000),
      lastTakenTime: now,
      totalDoses: totalDoses,
      dosesTaken: 0,
      status: 'ok',
      addedAt: now,
      form: 'Manual'
    };

    onAdd(newMed);
  };

  return (
    <div className="w-full max-w-md mx-auto p-4 pb-24 animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center">
          <Clock className="mr-2 text-teal-600 dark:text-teal-400" /> Novo Alarme
        </h2>
        <button onClick={onCancel} className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 bg-gray-100 dark:bg-gray-800 rounded-full transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
        
        <div>
          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
            <Pill className="w-4 h-4 mr-2 text-teal-500" /> Nome do Medicamento
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Paracetamol"
            className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-teal-500 focus:ring-2 focus:ring-teal-200 outline-none transition"
          />
        </div>

        <div className="flex space-x-4">
          <div className="flex-1">
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Dosagem</label>
            <input
              type="text"
              value={dosage}
              onChange={(e) => setDosage(e.target.value)}
              placeholder="Ex: 500mg"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-teal-500 focus:ring-2 focus:ring-teal-200 outline-none transition"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Estoque (Qtd)</label>
            <input
              type="number"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="Ex: 20"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-teal-500 focus:ring-2 focus:ring-teal-200 outline-none transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
            <Clock className="w-4 h-4 mr-2 text-blue-500" /> Intervalo (Horas)
          </label>
          <div className="relative">
            <input
              type="number"
              required
              min="1"
              max="168"
              value={interval}
              onChange={(e) => setInterval(e.target.value)}
              placeholder="Ex: 8"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-teal-500 focus:ring-2 focus:ring-teal-200 outline-none transition"
            />
            <span className="absolute right-4 top-3.5 text-gray-400 text-sm font-medium">horas</span>
          </div>
          <p className="text-xs text-gray-400 mt-2 ml-1">
            O próximo alarme será definido para daqui a {interval || 'X'} horas.
          </p>
        </div>

        <button
          type="submit"
          className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-teal-200 dark:shadow-teal-900/50 transition-transform active:scale-95 flex items-center justify-center mt-4"
        >
          <Save className="w-5 h-5 mr-2" /> Salvar Alarme
        </button>

      </form>
    </div>
  );
};

export default ManualEntry;