import React, { useState } from 'react';
import { CreditCard, ShieldCheck, CheckCircle2, ChevronRight, X, Clock, HelpCircle, Download } from 'lucide-react';
import { CheckoutItem } from '../types';
import { useLanguage } from '../LanguageContext';

interface CheckoutModalProps {
  item: CheckoutItem | null;
  onClose: () => void;
  onSuccess: (receipt: any) => void;
}

export default function CheckoutModal({ item, onClose, onSuccess }: CheckoutModalProps) {
  const { language, t } = useLanguage();
  const [address, setAddress] = useState('');
  const [corporatePhone, setCorporatePhone] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'credit' | 'invoice'>('credit');
  const [cardNum, setCardNum] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [stepMsg, setStepMsg] = useState('');
  const [receipt, setReceipt] = useState<any | null>(null);

  if (!item) return null;

  const handlePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!address || !corporatePhone) {
      alert(t('enterShippingAddress'));
      return;
    }

    setIsProcessing(true);
    setStepMsg(t('establishingConnection'));

    setTimeout(() => {
      setStepMsg(t('verifyingCredit'));
      setTimeout(() => {
        setStepMsg(t('authorizingProcurement'));
        setTimeout(() => {
          const generatedReceipt = {
            invoiceId: `INV-${Math.floor(100000 + Math.random() * 900000)}`,
            transactionToken: `TXN-${Math.random().toString(36).substring(3, 11).toUpperCase()}`,
            dispatchDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
            itemName: item.name,
            itemPrice: item.price,
            shippingAddress: address,
            paymentType: paymentMethod === 'credit' ? t('corporateCreditCard') : t('accountsReceivableInvoice'),
            trackingNumber: `GB-${Math.floor(100000000 + Math.random() * 900000000)}-TEH`
          };
          setReceipt(generatedReceipt);
          setIsProcessing(false);
          onSuccess(generatedReceipt);
        }, 1200);
      }, 1200);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 bg-[#0B0B0A]/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      {/* Click outside to close */}
      <div className="absolute inset-0" onClick={!isProcessing ? onClose : undefined}></div>

      <div className="relative bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border border-stone-200 z-10 animate-scale-up">
        
        {/* Header */}
        <div className="bg-brand-charcoal text-white p-6 flex justify-between items-center bg-gradient-to-r from-[#1C1C1A] to-[#2B2B28] border-b border-stone-800">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#E51E25]" />
            <div>
              <h3 className="font-serif text-lg font-medium leading-none">
                {t('checkout')}
              </h3>
              <span className="text-xs text-stone-400 mt-1 block">
                {t('securePayment')}
              </span>
            </div>
          </div>
          {!isProcessing && (
            <button 
              onClick={onClose}
              className="text-stone-400 hover:text-white transition-colors p-1 bg-stone-800/50 hover:bg-stone-800 rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Receipt view or Form */}
        {receipt ? (
          <div className="p-6 md:p-8 space-y-6 max-h-[500px] overflow-y-auto">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-serif text-xl text-stone-900 font-medium">
                {t('paymentConfirmed')}
              </h4>
              <p className="text-sm text-stone-500">
                {t('orderPlaced')}
              </p>
            </div>

            {/* Receipt Summary */}
            <div className="bg-[#FAF9F5] border border-stone-200 rounded-2xl p-5 font-sans text-xs space-y-3.5 shadow-inner">
              <div className="flex justify-between border-b border-stone-200/60 pb-2">
                <span className="text-stone-400 font-mono text-[10px] uppercase">
                  {t('invoiceRef')}
                </span>
                <strong className="text-brand-charcoal font-bold font-mono">{receipt.invoiceId}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/60 pb-2">
                <span className="text-stone-400 font-mono text-[10px] uppercase">
                  {t('transactionToken')}
                </span>
                <span className="font-mono text-stone-700">{receipt.transactionToken}</span>
              </div>
              <div className="flex justify-between border-b border-stone-200/60 pb-2">
                <span className="text-stone-400 font-mono text-[10px] uppercase">
                  {t('acquisitionItem')}
                </span>
                <span className="text-stone-800 font-medium text-right font-serif">{receipt.itemName}</span>
              </div>
              <div className="flex justify-between border-b border-stone-200/60 pb-2">
                <span className="text-stone-400 font-mono text-[10px] uppercase">
                  {t('totalCharged')}
                </span>
                <strong className="text-[#E51E25] text-sm font-bold font-mono">{receipt.itemPrice}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200/60 pb-2">
                <span className="text-stone-400 font-mono text-[10px] uppercase">
                  {t('clearingAccount')}
                </span>
                <span className="text-stone-700 font-mono">{corporatePhone || receipt.paymentType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400 font-mono text-[10px] uppercase">
                  {t('logisticsCourierTrack')}
                </span>
                <span className="text-stone-800 font-mono font-semibold">{receipt.trackingNumber}</span>
              </div>
            </div>

            {/* Shipment details */}
            <div className="bg-stone-50 rounded-xl p-4 border border-stone-200/60 space-y-2">
              <span className="text-[#E51E25] font-mono text-[9px] uppercase tracking-widest font-bold block">
                {t('despatchRoutingDetails')}
              </span>
              <div className="text-[11px] text-stone-600 space-y-1">
                <p><span className="text-stone-400">{t('scheduledDispatch')}</span> <span className="text-stone-800 font-medium">{receipt.dispatchDate}</span></p>
                <p><span className="text-stone-400">Destination:</span> <span className="text-stone-800 italic">{receipt.shippingAddress}</span></p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={() => window.print()}
                className="flex-1 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-mono font-bold py-3 rounded-lg border border-stone-300 flex items-center justify-center gap-1 transition-all"
              >
                <Download className="w-3.5 h-3.5" /> {t('printReceipt')}
              </button>
              <button 
                onClick={onClose}
                className="flex-1 bg-brand-charcoal hover:bg-brand-dark text-white text-xs font-mono font-bold py-3 rounded-lg flex items-center justify-center transition-all"
              >
                {t('returnToPortal')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePurchase} className="p-6 md:p-8 space-y-5">
            {/* Item summary strip */}
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 flex justify-between items-center">
              <div>
                <span className="text-[10px] text-stone-400 font-mono uppercase">
                  {t('acquisitionsPortfolioLine')}
                </span>
                <h4 className="text-sm font-semibold text-stone-800 font-serif leading-tight mt-0.5">{item.name}</h4>
                {item.code && <span className="text-[9px] font-mono text-[#E51E25] uppercase block mt-1 font-semibold">{item.code}</span>}
              </div>
              <div className="text-right">
                <span className="text-[9px] text-stone-400 font-mono uppercase block">{t('corporatePrice')}</span>
                <span className="text-base font-mono font-bold text-[#E51E25]">{item.price}</span>
              </div>
            </div>

            {/* Address fields */}
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-mono text-stone-500 uppercase tracking-widest block font-bold">
                  {t('b2bShippingDocksAddress')}
                </label>
                <input 
                  type="text" 
                  required
                  placeholder={t('b2bShippingPlaceholder')}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  disabled={isProcessing}
                  className="w-full bg-white text-xs border border-stone-300 rounded px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#E51E25] focus:border-[#E51E25] transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-mono text-stone-500 uppercase tracking-widest block font-bold">
                  {t('corporateBillingAccountPhone')}
                </label>
                <input 
                  type="tel" 
                  required
                  placeholder={t('corporateBillingPhonePlaceholder')}
                  value={corporatePhone}
                  onChange={(e) => setCorporatePhone(e.target.value)}
                  disabled={isProcessing}
                  className="w-full bg-white text-xs border border-stone-300 rounded px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#E51E25] focus:border-[#E51E25] transition-all"
                />
              </div>

              {/* Toggle secure billing account */}
              <div className="space-y-1.5">
                <label className="text-[9px] font-mono text-stone-500 uppercase tracking-widest block font-bold">
                  {t('routingBillingMethod')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => { setPaymentMethod('credit'); }}
                    disabled={isProcessing}
                    className={`py-2 px-3 rounded border text-xs font-mono font-bold transition-all ${paymentMethod === 'credit' ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-600 border-stone-300 hover:border-stone-400'}`}
                  >
                    {t('b2bInvoicePOAccount')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPaymentMethod('invoice'); }}
                    disabled={isProcessing}
                    className={`py-2 px-3 rounded border text-xs font-mono font-bold transition-all ${paymentMethod === 'invoice' ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-600 border-stone-300 hover:border-stone-400'}`}
                  >
                    {t('corporateCreditCardOption')}
                  </button>
                </div>
              </div>

              {paymentMethod === 'invoice' ? (
                <div className="space-y-1 animate-fade-in">
                  <label className="text-[9px] font-mono text-stone-500 uppercase tracking-widest block font-bold">
                    {t('creditCardNumber')}
                  </label>
                  <input 
                    type="text"
                    required
                    placeholder="•••• •••• •••• ••••"
                    value={cardNum}
                    onChange={(e) => setCardNum(e.target.value)}
                    disabled={isProcessing}
                    className="w-full bg-white text-xs border border-stone-300 rounded px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#E51E25] focus:border-[#E51E25] transition-all"
                  />
                </div>
              ) : (
                <div className="space-y-1 animate-fade-in">
                  <label className="text-[9px] font-mono text-stone-500 uppercase tracking-widest block font-bold">
                    {t('purchaseOrderIdentifier')}
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g. PO-771B-PARIS"
                    value={poNumber}
                    onChange={(e) => setPoNumber(e.target.value)}
                    disabled={isProcessing}
                    className="w-full bg-white text-xs border border-stone-300 rounded px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#E51E25] focus:border-[#E51E25] transition-all font-mono"
                  />
                </div>
              )}
            </div>

            {isProcessing ? (
              <div className="py-6 space-y-4 text-center">
                <div className="w-8 h-8 border-3 border-[#E51E25] border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-xs font-mono text-[#E51E25] font-bold animate-pulse">{stepMsg}</p>
                <span className="text-[9px] text-stone-400 block font-light">
                  {t('clearingValidations')}
                </span>
              </div>
            ) : (
              <div className="space-y-3 pt-3">
                <button 
                  type="submit"
                  className="w-full bg-[#1C1C1A] hover:bg-[#E51E25] text-white text-xs font-bold font-mono tracking-widest uppercase py-4 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 border border-[#E51E25]/30 shadow-lg group"
                >
                  <ShieldCheck className="w-4 h-4 text-[#E51E25] group-hover:text-white" /> 
                  {t('authorizeImmediateProcurement')}
                </button>
                <div className="flex items-center justify-center gap-1 text-[10px] text-stone-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {t('shipsIn24Hours')}
                  </span>
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
