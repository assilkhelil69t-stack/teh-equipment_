import React from 'react';
import { ShoppingCart, HelpCircle, FileText, Phone, Mail, MapPin, ArrowRight } from 'lucide-react';
import { useLanguage } from '../LanguageContext';

interface QuickActionsPageProps {
  onNavigate: (tab: string) => void;
}

export default function QuickActionsPage({ onNavigate }: QuickActionsPageProps) {
  const { t } = useLanguage();

  const actions = [
    {
      id: 'catalog',
      icon: ShoppingCart,
      color: '#E51E25',
      title: t('viewCatalog'),
      description: t('browseAllProducts'),
      onClick: () => onNavigate('catalog')
    },
    {
      id: 'support',
      icon: HelpCircle,
      color: '#1C1C1A',
      title: t('getHelp'),
      description: t('technicalSupport'),
      onClick: () => onNavigate('support')
    },
    {
      id: 'rfq',
      icon: FileText,
      color: '#E51E25',
      title: t('rfqBasketPortfolio'),
      description: t('manageQuoteRequests'),
      onClick: () => {}
    }
  ];

  const contactInfo = [
    {
      icon: Phone,
      label: 'Phone',
      value: '+216 23 410 815 & 26 410 815'
    },
    {
      icon: Mail,
      label: 'Email',
      value: 'contact@teh-equipments.com'
    },
    {
      icon: MapPin,
      label: 'Address',
      value: 'Wed El Far, Cité La Coline, Hammamet 8050, Tunisie'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 space-y-8 animate-fade-in pb-16">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#1C1C1A] through-[#2B2B28] to-[#1C1C1A] text-white rounded-3xl p-8 md:p-12 shadow-lg border-b-2 border-[#E51E25]/30">
        <span className="font-mono text-[9px] uppercase tracking-widest text-[#E51E25] font-bold block mb-1">{t('quickActions')}</span>
        <h2 className="font-serif text-3xl sm:text-4xl font-light tracking-wide mt-2">{t('usefulShortcuts')}</h2>
        <p className="text-stone-300 text-sm mt-3 leading-relaxed max-w-xl">
          {t('quickActionsDesc')}
        </p>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              onClick={action.onClick}
              className="bg-white border border-stone-200 rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all duration-300 group text-left"
            >
              <div className="flex items-center gap-4 mb-4">
                <div 
                  className="p-3 rounded-2xl transition-all duration-300 group-hover:scale-110"
                  style={{ backgroundColor: `${action.color}15` }}
                >
                  <Icon 
                    className="w-6 h-6 transition-colors"
                    style={{ color: action.color }}
                  />
                </div>
                <ArrowRight className="w-5 h-5 text-stone-300 group-hover:text-[#E51E25] transition-colors ml-auto" />
              </div>
              <h3 className="font-serif text-xl font-bold text-stone-900 mb-2">{action.title}</h3>
              <p className="text-sm text-stone-500 leading-relaxed">{action.description}</p>
            </button>
          );
        })}
      </div>

      {/* Contact Information */}
      <div className="bg-white border border-stone-200 rounded-3xl p-8 shadow-sm">
        <h3 className="font-serif text-2xl font-bold text-stone-900 mb-6 flex items-center gap-2">
          <FileText className="w-6 h-6 text-[#E51E25]" />
          {t('contactInformation')}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {contactInfo.map((info) => {
            const Icon = info.icon;
            return (
              <div key={info.label} className="flex items-start gap-4 p-4 bg-stone-50 rounded-2xl">
                <div className="p-2 bg-[#E51E25] text-white rounded-xl">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">{info.label}</p>
                  <p className="text-sm font-medium text-stone-900">{info.value}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
