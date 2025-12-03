
import React, { useState } from 'react';
import { Check, Crown, ShieldCheck, Sparkles } from 'lucide-react';

const Premium: React.FC = () => {
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'quarterly' | 'yearly'>('yearly');

  const plans = [
    {
      id: 'monthly',
      title: 'Mensal',
      price: '19,90',
      period: '/mês',
      total: 'Cobrado R$ 19,90 todo mês',
      badge: null,
      savings: null
    },
    {
      id: 'quarterly',
      title: 'Trimestral',
      price: '16,63',
      period: '/mês',
      total: 'Cobrado R$ 49,90 a cada 3 meses',
      badge: 'Popular',
      savings: 'Economize 16%'
    },
    {
      id: 'yearly',
      title: 'Anual',
      price: '12,49',
      period: '/mês',
      total: 'Cobrado R$ 149,90 por ano',
      badge: 'Melhor Valor',
      savings: 'Economize 37%' // (19.90 * 12 = 238.80) vs 149.90
    }
  ];

  const currentPlan = plans.find(p => p.id === selectedPlan) || plans[0];

  return (
    <div className="w-full max-w-md mx-auto p-4 pb-24 animate-fade-in font-sans">
      <div className="text-center mb-6">
        <div className="inline-block p-3 bg-gradient-to-br from-yellow-300 to-orange-400 rounded-full shadow-lg mb-3 ring-4 ring-orange-100 dark:ring-orange-900/50">
           <Crown className="w-10 h-10 text-white" fill="currentColor" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">MedicScan-IA Premium</h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Desbloqueie o poder total da sua saúde</p>
      </div>

      {/* Benefits List - Compact */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 mb-6 transition-colors">
         <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-3 uppercase tracking-wide flex items-center">
            <Sparkles className="w-4 h-4 mr-2 text-yellow-500" /> Vantagens Exclusivas
         </h3>
         <div className="space-y-3">
            {[
              "Análise de interações medicamentosas",
              "Histórico ilimitado de receitas",
              "Radar de preços em tempo real",
              "Chat IA 24h sem limites",
              "Sem anúncios"
            ].map((feature, i) => (
              <div key={i} className="flex items-center text-sm text-gray-700 dark:text-gray-300">
                 <div className="w-5 h-5 rounded-full bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center mr-3 flex-shrink-0">
                    <Check className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                 </div>
                 {feature}
              </div>
            ))}
         </div>
      </div>
      
      {/* Plan Selection */}
      <div className="space-y-3 mb-6">
         <h3 className="text-sm font-bold text-gray-800 dark:text-gray-200 ml-1">Escolha seu plano</h3>
         
         {plans.map((plan) => (
            <div 
              key={plan.id}
              onClick={() => setSelectedPlan(plan.id as any)}
              className={`relative rounded-xl border-2 p-4 cursor-pointer transition-all duration-200 flex justify-between items-center ${
                 selectedPlan === plan.id 
                 ? 'border-orange-400 bg-orange-50 dark:bg-orange-900/20 shadow-md transform scale-[1.02]' 
                 : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-orange-200 dark:hover:border-orange-800'
              }`}
            >
               {plan.badge && (
                  <div className={`absolute -top-2.5 right-4 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide text-white shadow-sm ${plan.id === 'yearly' ? 'bg-gradient-to-r from-teal-500 to-green-500' : 'bg-gray-500'}`}>
                     {plan.badge}
                  </div>
               )}
               
               <div>
                  <h4 className={`font-bold ${selectedPlan === plan.id ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'}`}>
                     {plan.title}
                  </h4>
                  {plan.savings && (
                     <span className="text-xs font-semibold text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 px-1.5 py-0.5 rounded">
                        {plan.savings}
                     </span>
                  )}
               </div>

               <div className="text-right">
                  <div className="flex items-end justify-end">
                     <span className="text-sm text-gray-500 dark:text-gray-400 mb-1 mr-0.5">R$</span>
                     <span className={`text-2xl font-bold ${selectedPlan === plan.id ? 'text-orange-600 dark:text-orange-400' : 'text-gray-800 dark:text-gray-200'}`}>
                        {plan.price}
                     </span>
                     <span className="text-xs text-gray-400 dark:text-gray-500 mb-1">{plan.period}</span>
                  </div>
                  {/* Total price subtitle only for active selection to keep UI clean */}
                  {selectedPlan === plan.id && (
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 font-medium">{plan.total}</p>
                  )}
               </div>

               {/* Radio Indicator */}
               <div className={`absolute -left-2 top-1/2 transform -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center bg-white dark:bg-gray-800 ${selectedPlan === plan.id ? 'border-orange-500' : 'border-gray-300 dark:border-gray-600 hidden'}`}>
                  {selectedPlan === plan.id && <div className="w-3 h-3 bg-orange-500 rounded-full" />}
               </div>
            </div>
         ))}
      </div>

      {/* Sticky Action Footer */}
      <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm p-4 rounded-t-2xl border-t border-gray-100 dark:border-gray-800 fixed bottom-16 left-0 right-0 max-w-lg mx-auto z-10 transition-colors">
         <button className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white font-bold py-3.5 rounded-xl shadow-lg transition transform active:scale-95 flex items-center justify-center">
            ASSINAR {currentPlan.title.toUpperCase()}
         </button>
         <p className="text-[10px] text-center text-gray-400 mt-2 flex items-center justify-center">
            <ShieldCheck className="w-3 h-3 mr-1" /> Pagamento Seguro via Stripe • Cancele quando quiser
         </p>
      </div>

      <div className="text-center space-y-2 pb-8">
         <button className="text-xs text-teal-600 dark:text-teal-400 font-bold hover:underline">Restaurar compras</button>
      </div>
    </div>
  );
};

export default Premium;
