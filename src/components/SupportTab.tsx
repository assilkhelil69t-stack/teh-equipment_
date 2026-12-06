import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../LanguageContext';

interface ContactTabProps {
  onSubmitContact: (contact: { name: string; email: string; subject: string; message: string; accountName?: string }) => void;
  contactInfo?: {
    phone?: string;
    email?: string;
    address?: string;
  };
  currentUser?: { name: string; email: string; role: string } | null;
}

const DEFAULT_CONTACT_INFO = {
  phone: '+216 23 410 815  &  26 410 815 ',
  email: 'contact@teh-equipments.com',
  address: 'Wed El Far, Cité La Coline, Hammamet 8050, Tunisie'
};

export default function ContactTab({ onSubmitContact, contactInfo = DEFAULT_CONTACT_INFO, currentUser }: ContactTabProps) {
  const { language, t } = useLanguage();

  const [formData, setFormData] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    subject: '',
    message: ''
  });
  const [successMsg, setSuccessMsg] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      alert(t('pleaseFillFields'));
      return;
    }

    onSubmitContact({
      ...formData,
      accountName: currentUser?.name
    });
    setFormData({ name: '', email: '', subject: '', message: '' });
    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 5000);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 mt-8 space-y-12 animate-fade-in pb-16 font-sans">
      
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="font-serif text-4xl md:text-5xl font-light text-stone-900">
          {t('contactUsTitle')}
        </h1>
        <p className="text-stone-600 text-sm max-w-2xl mx-auto leading-relaxed">
          {t('contactUsSubtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        
        {/* Contact Information */}
        <div className="space-y-8">
          <div className="relative bg-gradient-to-br from-[#1C1C1A] to-[#242422] text-white rounded-3xl p-8 shadow-lg overflow-hidden">
            {/* Background image with overlay */}
            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&q=80')] bg-cover bg-center opacity-20"></div>
            <div className="absolute inset-0 bg-gradient-to-br from-[#1C1C1A]/90 to-[#242422]/90"></div>
            
            <div className="relative z-10">
              <h2 className="font-serif text-2xl font-medium mb-6">
                {t('contactInfo')}
              </h2>
            
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="bg-[#E51E25]/20 p-3 rounded-xl">
                  <Phone className="w-5 h-5 text-[#E51E25]" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-1">{t('phone')}</h3>
                  <p className="text-stone-300 text-sm">{contactInfo.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="bg-[#E51E25]/20 p-3 rounded-xl">
                  <Mail className="w-5 h-5 text-[#E51E25]" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-1">{t('email')}</h3>
                  <p className="text-stone-300 text-sm">{contactInfo.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="bg-[#E51E25]/20 p-3 rounded-xl">
                  <MapPin className="w-5 h-5 text-[#E51E25]" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-1">{t('address')}</h3>
                  <p className="text-stone-300 text-sm">{contactInfo.address}</p>
                </div>
              </div>
            </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-stone-200 p-8 shadow-sm">
            <h3 className="font-serif text-xl font-medium text-stone-900 mb-4">
              {t('openingHours')}
            </h3>
            <div className="space-y-2 text-sm text-stone-600">
              <div className="flex justify-between">
                <span>{t('mondayFriday')}</span>
                <span className="font-medium">9:00 - 18:00</span>
              </div>
              <div className="flex justify-between">
                <span>{t('saturday')}</span>
                <span className="font-medium">9:00 - 14:00</span>
              </div>
              <div className="flex justify-between">
                <span>{t('sunday')}</span>
                <span className="font-medium text-stone-400">{t('closed')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="bg-white rounded-3xl border border-stone-200 p-8 shadow-sm">
          <h2 className="font-serif text-2xl font-medium text-stone-900 mb-6">
            {t('sendMessage')}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-medium text-stone-700 block">
                {t('fullName')}
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-stone-50 text-sm border border-stone-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E51E25] focus:border-transparent transition-all"
                placeholder={t('yourName')}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-stone-700 block">
                {t('email')} *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full bg-stone-50 text-sm border border-stone-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E51E25] focus:border-transparent transition-all"
                placeholder={t('yourEmail')}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-stone-700 block">
                {t('subject')}
              </label>
              <input
                type="text"
                required
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full bg-stone-50 text-sm border border-stone-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E51E25] focus:border-transparent transition-all"
                placeholder={t('subjectPlaceholder')}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-stone-700 block">
                {t('message')}
              </label>
              <textarea
                required
                rows={5}
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="w-full bg-stone-50 text-sm border border-stone-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E51E25] focus:border-transparent transition-all resize-none"
                placeholder={t('messagePlaceholder')}
              />
            </div>

            {successMsg && (
              <div className="bg-emerald-50 border border-emerald-500/20 text-emerald-800 p-4 rounded-xl text-sm flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>
                  {t('messageSent')}
                </span>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-[#E51E25] hover:bg-[#C41E1E] text-white text-sm font-bold font-mono tracking-widest uppercase py-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#E51E25]/30"
            >
              <Send className="w-4 h-4" />
              {t('send')}
            </button>
          </form>
        </div>

      </div>

    </div>
  );
}
