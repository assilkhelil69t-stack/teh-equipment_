import React, { useState } from 'react';
import { X, Plus, Minus, ShoppingCart, Send, CheckCircle2, FileText } from 'lucide-react';
import { Product } from '../data/products';
import { useLanguage } from '../LanguageContext';

interface RfqBasketModalProps {
  isOpen: boolean;
  onClose: () => void;
  basket: { [key: string]: number };
  catalogProducts: Product[];
  onUpdateQty: (id: string, delta: number) => void;
  onSubmit: (data: { companyName: string; email: string; notes: string; customEngineeringSupport: boolean }) => void;
  submitting: boolean;
  submitSuccess: boolean;
}

export default function RfqBasketModal({
  isOpen,
  onClose,
  basket,
  catalogProducts,
  onUpdateQty,
  onSubmit,
  submitting,
  submitSuccess
}: RfqBasketModalProps) {
  const { t } = useLanguage();
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [customEngineeringSupport, setCustomEngineeringSupport] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ companyName, email, notes, customEngineeringSupport });
  };

  const basketItems = Object.entries(basket).map(([id, qty]) => {
    const product = catalogProducts.find(p => p.id === id);
    return product ? { ...product, qty } : null;
  }).filter(Boolean) as Array<Product & { qty: number }>;

  const totalItems = basketItems.reduce((sum, item) => sum + item.qty, 0);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in duration-300">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#E51E25] to-[#c41a20] text-white p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-3 rounded-2xl">
                <ShoppingCart className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold">{t('rfqBasketPortfolio')}</h2>
                <p className="text-white/80 text-sm mt-1">{totalItems} {totalItems === 1 ? t('item') : t('items')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-xl transition-colors text-sm font-semibold flex items-center gap-1.5"
              >
                <ShoppingCart className="w-4 h-4" />
                {t('continueShopping')}
              </button>
              <button
                onClick={onClose}
                className="bg-white/20 hover:bg-white/30 p-2 rounded-xl transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {basketItems.length === 0 ? (
            <div className="text-center py-12">
              <div className="bg-stone-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShoppingCart className="w-10 h-10 text-stone-400" />
              </div>
              <h3 className="text-xl font-bold text-stone-900 mb-2">{t('emptyRfqBasket')}</h3>
              <p className="text-stone-500">{t('emptyRfqBasketDesc')}</p>
            </div>
          ) : (
            <>
              {/* Items List */}
              <div className="space-y-3">
                {basketItems.map((item) => (
                  <div key={item.id} className="bg-gradient-to-r from-stone-50 to-white border border-stone-200 rounded-2xl p-4 flex items-center gap-4 hover:shadow-md transition-shadow">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="bg-[#E51E25]/10 text-[#E51E25] text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                          {item.code}
                        </span>
                        <span className="text-xs text-stone-500">{item.category}</span>
                      </div>
                      <h4 className="font-bold text-stone-900 truncate">{item.name}</h4>
                      {item.price && (
                        <p className="text-sm font-semibold text-[#E51E25] mt-1">{item.price}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 bg-white rounded-xl p-1 border border-stone-200">
                      <button
                        onClick={() => onUpdateQty(item.id, -1)}
                        className="w-8 h-8 flex items-center justify-center bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-bold text-stone-900">{item.qty}</span>
                      <button
                        onClick={() => onUpdateQty(item.id, 1)}
                        className="w-8 h-8 flex items-center justify-center bg-[#E51E25] hover:bg-stone-900 text-white rounded-lg transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-stone-200">
                <div>
                  <label className="text-sm font-semibold text-stone-700 block mb-2">{t('corporateCompanyName')}</label>
                  <input
                    type="text"
                    required
                    placeholder={t('companyName')}
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E51E25] focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-stone-700 block mb-2">{t('corporateContactEmail')}</label>
                  <input
                    type="email"
                    required
                    placeholder={`${t('email')} *`}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E51E25] focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-stone-700 block mb-2">{t('technicalProjectNotes')}</label>
                  <textarea
                    placeholder={t('notes')}
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E51E25] focus:border-transparent transition-all resize-none"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="opt-support"
                    checked={customEngineeringSupport}
                    onChange={(e) => setCustomEngineeringSupport(e.target.checked)}
                    className="w-5 h-5 accent-[#E51E25] rounded"
                  />
                  <label htmlFor="opt-support" className="text-sm text-stone-600 font-medium cursor-pointer">
                    {t('needTechnicalHelp')}
                  </label>
                </div>

                {submitSuccess && (
                  <div className="bg-emerald-50 text-emerald-800 border border-emerald-500/20 rounded-xl p-4 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span className="text-sm font-medium">{t('rfqSuccessMessage')}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-gradient-to-r from-[#E51E25] to-[#c41a20] hover:from-stone-900 hover:to-stone-800 text-white font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      {t('routing')}
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      {t('compileBuildRfq')}
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
