import React, { useState, useEffect } from 'react';
import { ShieldCheck, Mail, Lock, User, UserCheck, AlertCircle, ArrowRight, Globe, CheckSquare, Square, RefreshCw, Smartphone, MapPin, PhoneCall, CheckCircle2 } from 'lucide-react';
import { AppUser } from '../types';
import { useLanguage } from '../LanguageContext';
import BrandLogo from './BrandLogo';

interface AuthGateProps {
  onAuthSuccess: (user: AppUser) => void;
}

export default function AuthGate({ onAuthSuccess }: AuthGateProps) {
  const { language, setLanguage, t } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);
  
  // Field States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');

  // Signup method: 'email' or 'phone'
  const [signupMethod, setSignupMethod] = useState<'email' | 'phone'>('email');

  // Registration individual fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | ''>('');
  const [birthday, setBirthday] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);

  // ReCAPTCHA states
  const [recaptchaChecked, setRecaptchaChecked] = useState(false);
  const [recaptchaLoading, setRecaptchaLoading] = useState(false);

  // Email verification simulation states
  const [verificationStep, setVerificationStep] = useState(false);
  const [generatedPin, setGeneratedPin] = useState('');
  const [enteredPin, setEnteredPin] = useState('');
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [pendingUserToAuth, setPendingUserToAuth] = useState<AppUser | null>(null);

  const [error, setError] = useState<string | null>(null);

  // Only member is left in standard prefilled client options as requested
  const defaultMember = { email: 'member@teh.com', password: 'member' };

  // Sync / initialize pre-configured users in localStorage
  useEffect(() => {
    const existingUsers = localStorage.getItem('teh_auth_users');
    if (!existingUsers) {
      const initialUsers = [
        { ...defaultMember, name: 'Demo Member', role: 'member' }
      ];
      localStorage.setItem('teh_auth_users', JSON.stringify(initialUsers));
    }
  }, []);

  // Handle reCAPTCHA click with simulation
  const handleRecaptchaClick = () => {
    if (recaptchaChecked || recaptchaLoading) return;
    setRecaptchaLoading(true);
    setTimeout(() => {
      setRecaptchaLoading(false);
      setRecaptchaChecked(true);
      setError(null);
    }, 1000);
  };

  const handlePreVerificationCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Initial validations
    if (!recaptchaChecked) {
      setError(t('pleaseCompleteRecaptcha'));
      return;
    }

    if (isLogin) {
      if (!email.trim() || !password) {
        setError(t('supplyEmailAndPassword'));
        return;
      }

      try {
        const response = await fetch('/api/users/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: signupMethod === 'email' ? email.trim() : undefined,
            phone: signupMethod === 'phone' ? phone.trim() : undefined,
            password
          })
        });

        const data = await response.json();

        if (response.ok) {
          onAuthSuccess(data.user);
        } else {
          setError(data.error || t('loginFailed'));
        }
      } catch (error) {
        setError(t('loginFailed'));
      }
    } else {
      // Register validation
      const contactField = signupMethod === 'email' ? email.trim() : phone.trim();
      const contactLabel = signupMethod === 'email' ? 'Email' : 'Phone Number';

      if (!firstName.trim() || !lastName.trim() || !contactField || !password) {
        setError(t('populateRequiredFields').replace('{contactLabel}', contactLabel));
        return;
      }

      if (password.length < 8) {
        setError(t('errorShortPassword'));
        return;
      }

      if (!acceptTerms) {
        setError(t('acceptSecurityConditions'));
        return;
      }

      const combinedFullName = `${firstName.trim()} ${lastName.trim()}`;

      try {
        const response = await fetch('/api/users/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: combinedFullName,
            email: signupMethod === 'email' ? email.trim() : undefined,
            phone: signupMethod === 'phone' ? phone.trim() : undefined,
            password
          })
        });

        const data = await response.json();

        if (response.ok) {
          // Auto-login after registration
          const loginResponse = await fetch('/api/users/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: signupMethod === 'email' ? email.trim() : undefined,
              phone: signupMethod === 'phone' ? phone.trim() : undefined,
              password
            })
          });

          const loginData = await loginResponse.json();
          if (loginResponse.ok) {
            onAuthSuccess(loginData.user);
          } else {
            setError(t('registrationSuccessfulButLoginFailed'));
          }
        } else {
          setError(data.error || t('registrationFailed'));
        }
      } catch (error) {
        setError(t('registrationFailed'));
      }
    }
  };

  const handleConfirmVerification = (e: React.FormEvent) => {
    e.preventDefault();
    setVerificationError(null);

    if (enteredPin === generatedPin) {
      // Success! Proceed with authenticating the user
      if (!isLogin && pendingUserToAuth) {
        // Write standard registered user to local storage
        const usersData = localStorage.getItem('teh_auth_users');
        const usersList = usersData ? JSON.parse(usersData) : [];
        
        const newUserRecord = {
          name: pendingUserToAuth.name,
          email: pendingUserToAuth.email,
          password: password,
          role: 'member',
          gender,
          birthday
        };
        
        localStorage.setItem('teh_auth_users', JSON.stringify([...usersList, newUserRecord]));
      }

      if (pendingUserToAuth) {
        onAuthSuccess(pendingUserToAuth);
      }
    } else {
      setVerificationError(t('verificationPinInvalid'));
    }
  };

  const fillQuickAuth = () => {
    setEmail(defaultMember.email);
    setPassword(defaultMember.password);
    setIsLogin(true);
    setError(null);
    setRecaptchaChecked(true); // fast bypass for fluid testing

    // Instantly log in using demo member coordinates for fast lane evaluation
    const authenticatedUser: AppUser = {
      email: defaultMember.email,
      name: 'Standard Member Account',
      role: 'member'
    };
    onAuthSuccess(authenticatedUser);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] flex flex-col justify-between selection:bg-[#E51E25] selection:text-white font-sans text-stone-800">
      
      {/* Top micro decorative frame with Language Selector */}
      <div className="w-full bg-[#1C1C1A] text-stone-400 font-mono text-[9px] uppercase tracking-widest py-2.5 px-6 border-b border-stone-800 flex flex-col sm:flex-row justify-between items-center gap-2">
        <span>{t('techHeader')}</span>
        <div className="flex items-center gap-2">
          <Globe className="w-3 h-3 text-stone-500 animate-pulse" />
          <button 
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-1.5 py-0.5 rounded transition-all text-[10px] ${language === 'en' ? 'text-[#E51E25] font-bold border border-[#E51E25]/30 bg-stone-900' : 'text-stone-500 hover:text-stone-300'}`}
          >
            English
          </button>
          <span className="text-stone-800">|</span>
          <button 
            type="button"
            onClick={() => setLanguage('fr')}
            className={`px-1.5 py-0.5 rounded transition-all text-[10px] ${language === 'fr' ? 'text-[#E51E25] font-bold border border-[#E51E25]/30 bg-stone-900' : 'text-stone-500 hover:text-stone-300'}`}
          >
            Français
          </button>
        </div>
      </div>

      {/* Main card center viewport */}
      <div className="flex-1 flex items-center justify-center p-6 my-10">
        <div className="w-full max-w-md bg-white border border-stone-200 shadow-xl rounded-3xl overflow-hidden self-center animate-fade-in">
          
          {/* Accent Header block */}
          <div className="bg-[#1C1C1A] text-white p-8 relative overflow-hidden border-b border-stone-800/60 w-full">
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#E51E25]/2 to-[#E51E25]/60"></div>
            
            <div className="flex items-center gap-3">
              <BrandLogo size="md" />
            </div>

            {!verificationStep ? (
              <>
                <h2 className="font-serif text-xl font-light mt-6 text-white tracking-wide">
                  {isLogin ? t('authTitleLogin') : t('authTitleRegister')}
                </h2>
                <p className="text-stone-400 text-[11px] font-mono uppercase tracking-wider mt-1.5 leading-relaxed">
                  {isLogin ? t('authSubtitleLogin') : t('authSubtitleRegister')}
                </p>
              </>
            ) : (
              <>
                <h2 className="font-serif text-xl font-semibold mt-6 text-[#E51E25] tracking-wide">
                  {t('securityVerificationRequired')}
                </h2>
                <p className="text-stone-300 text-[11px] font-mono uppercase tracking-wider mt-1.5 leading-relaxed">
                  {t('weSentVerificationCode').replace('{contact}', signupMethod === 'email' ? email : phone)}
                </p>
                <p className="text-yellow-300 text-[10px] font-mono uppercase tracking-wider mt-1 leading-relaxed">
                  {t('verificationCode')} {generatedPin}
                </p>
              </>
            )}
          </div>

          <div className="p-8 space-y-6">
            
            {!verificationStep ? (
              <>
                {/* Tab switchers */}
                <div className="grid grid-cols-2 bg-stone-100/80 rounded-xl p-1 border border-stone-200">
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(true);
                      setError(null);
                    }}
                    className={`py-2 text-[11px] font-mono font-bold tracking-widest uppercase rounded-lg transition-all ${
                      isLogin
                        ? 'bg-[#E51E25] text-white shadow-md'
                        : 'text-stone-500 hover:text-[#E51E25]'
                    }`}
                  >
                    {t('signIn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(false);
                      setError(null);
                    }}
                    className={`py-2 text-[11px] font-mono font-bold tracking-widest uppercase rounded-lg transition-all ${
                      !isLogin
                        ? 'bg-[#E51E25] text-white shadow-md'
                        : 'text-stone-500 hover:text-[#E51E25]'
                    }`}
                  >
                    {t('createProfile')}
                  </button>
                </div>

                {/* Error alerts */}
                {error && (
                  <div className="bg-amber-50 text-amber-950 border border-amber-500/25 rounded-2xl p-4 text-[11px] flex items-start gap-2.5 leading-relaxed">
                    <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Form system */}
                <form onSubmit={handlePreVerificationCheck} className="space-y-4">

                  {/* Signup method toggle for both login and register */}
                  <div className="grid grid-cols-2 bg-stone-100/80 rounded-xl p-1 border border-stone-200">
                    <button
                      type="button"
                      onClick={() => {
                        setSignupMethod('email');
                        setError(null);
                      }}
                      className={`py-2 text-[11px] font-mono font-bold tracking-widest uppercase rounded-lg transition-all flex items-center justify-center gap-2 ${
                        signupMethod === 'email'
                          ? 'bg-stone-900 text-white shadow-md'
                          : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {t('email')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSignupMethod('phone');
                        setError(null);
                      }}
                      className={`py-2 text-[11px] font-mono font-bold tracking-widest uppercase rounded-lg transition-all flex items-center justify-center gap-2 ${
                        signupMethod === 'phone'
                          ? 'bg-stone-900 text-white shadow-md'
                          : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      {t('phone')}
                    </button>
                  </div>

                  {!isLogin && (
                    <div className="space-y-4 animate-fade-in">

                      {/* Split First & Last Name */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 font-bold block">
                            {t('firstName')}
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              required
                              placeholder="e.g. Alexis"
                              value={firstName}
                              onChange={(e) => setFirstName(e.target.value)}
                              className="w-full bg-[#FAF9F5]/50 text-xs border border-stone-300 rounded-xl px-2.5 py-2.5 focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-[#E51E25] transition-all font-sans"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 font-bold block">
                            {t('lastName')}
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              required
                              placeholder="e.g. Vance"
                              value={lastName}
                              onChange={(e) => setLastName(e.target.value)}
                              className="w-full bg-[#FAF9F5]/40 text-xs border border-stone-300 rounded-xl px-2.5 py-2.5 focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-[#E51E25] transition-all font-sans"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Male or Female Selector */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 font-bold block">
                          {t('gender')}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setGender('Male')}
                            className={`py-2 rounded-xl text-xs font-mono font-medium border text-center transition-all ${
                              gender === 'Male'
                                ? 'bg-stone-900 border-stone-900 text-white font-bold'
                                : 'bg-[#FAF9F5]/50 border-stone-250 text-stone-600 hover:bg-stone-50'
                            }`}
                          >
                            {t('male')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setGender('Female')}
                            className={`py-2 rounded-xl text-xs font-mono font-medium border text-center transition-all ${
                              gender === 'Female'
                                ? 'bg-stone-900 border-stone-900 text-white font-bold'
                                : 'bg-[#FAF9F5]/50 border-stone-255 text-stone-600 hover:bg-stone-50'
                            }`}
                          >
                            {t('female')}
                          </button>
                        </div>
                      </div>

                      {/* Birthday date selection */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 font-bold block">
                          {t('dateOfBirth')}
                        </label>
                        <input
                          type="date"
                          required
                          value={birthday}
                          onChange={(e) => setBirthday(e.target.value)}
                          className="w-full bg-[#FAF9F5]/50 text-xs border border-stone-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-[#E51E25] transition-all font-sans"
                        />
                      </div>

                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 font-bold block">
                      {signupMethod === 'email' ? t('emailLabel') : t('phoneNumber')}
                    </label>
                    <div className="relative">
                      {signupMethod === 'email' ? (
                        <>
                          <input
                            type="email"
                            required
                            placeholder={t('emailPlaceholder')}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full bg-[#FAF9F5]/40 text-xs border border-stone-300 rounded-xl px-3 py-3 pl-9 focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-[#E51E25] transition-all font-sans"
                          />
                          <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3.5" />
                        </>
                      ) : (
                        <>
                          <input
                            type="tel"
                            required
                            placeholder="+216 XX XXX XXX"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full bg-[#FAF9F5]/40 text-xs border border-stone-300 rounded-xl px-3 py-3 pl-9 focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-[#E51E25] transition-all font-sans"
                          />
                          <Smartphone className="w-4 h-4 text-stone-400 absolute left-3 top-3.5" />
                        </>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-[#A8A29E] font-bold block">
                      {t('passkeyLabel')}
                    </label>
                    <div className="relative">
                      <input
                        type="password"
                        required
                        placeholder={t('passkeyPlaceholder')}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-[#FAF9F5]/40 text-xs border border-stone-300 rounded-xl px-3 py-3 pl-9 focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-[#E51E25] transition-all font-sans"
                      />
                      <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3.5" />
                    </div>
                  </div>

                  {/* Conditions Accept Checkbox for registration */}
                  {!isLogin && (
                    <div className="pt-2">
                      <label className="flex items-start gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={acceptTerms}
                          onChange={(e) => setAcceptTerms(e.target.checked)}
                          className="mt-0.5 rounded border-stone-300 text-[#E51E25] focus:ring-[#E51E25]"
                        />
                        <span className="text-[10px] text-stone-500 font-sans leading-snug">
                          {t('acceptCalibrationTerms')}
                        </span>
                      </label>
                    </div>
                  )}

                  {/* Google reCAPTCHA Simulator Box */}
                  <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between shadow-xs mt-3 select-none">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleRecaptchaClick}
                        className={`w-6 h-6 rounded border transition-all flex items-center justify-center ${
                          recaptchaChecked 
                            ? 'bg-emerald-600 border-emerald-600 text-white' 
                            : 'border-stone-350 bg-white hover:border-[#E51E25]/50'
                        }`}
                      >
                        {recaptchaLoading ? (
                          <RefreshCw className="w-3.5 h-3.5 text-[#E51E25] animate-spin" />
                        ) : recaptchaChecked ? (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                          </svg>
                        ) : null}
                      </button>
                      <span className="text-[11px] font-sans font-medium text-stone-600">
                        {t('imNotARobot')}
                      </span>
                    </div>
                    <div className="flex flex-col items-center">
                      <svg className="w-6 h-6 text-blue-500 opacity-90 animate-pulse" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z"/>
                      </svg>
                      <span className="text-[7px] text-stone-400 tracking-tighter uppercase font-mono mt-0.5">reCAPTCHA</span>
                    </div>
                  </div>
                   <button
                    type="submit"
                    className="w-full bg-stone-900 hover:bg-[#E51E25] text-white text-[11px] font-bold font-mono tracking-widest uppercase py-4 rounded-xl transition-all flex items-center justify-center gap-2 mt-4 shadow-lg border border-transparent hover:border-[#E51E25]/20"
                  >
                    <span>{isLogin ? t('generateVerificationCode') : t('registerAndVerify')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>



                </form>
              </>
            ) : (
              /* Security verification 6-digit OTP code input state */
              <form onSubmit={handleConfirmVerification} className="space-y-4 animate-fade-in">
                
                {verificationError && (
                  <div className="bg-red-50 text-red-950 border border-red-500/20 rounded-2xl p-4 text-[11px] flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-red-650 flex-shrink-0 mt-0.5" />
                    <span>{verificationError}</span>
                  </div>
                )}

                <div className="bg-[#FAF9F5] border-l-4 border-[#E51E25] p-4 rounded-r-xl space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-[#E51E25] animate-bounce" />
                    <span className="text-[10px] font-mono text-[#E51E25] uppercase font-bold tracking-widest">Simulated GSM/Email Transit</span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed font-sans">
                    {t('encryptedSecurityEmail')}
                  </p>
                  <div className="bg-white px-3 py-2 rounded-lg border border-stone-200 text-center">
                    <span className="text-[10px] font-mono text-stone-400 block tracking-widest">ONE-TIME PASSCODE PIN</span>
                    <strong className="text-lg font-mono text-stone-900 tracking-widest select-all">{generatedPin}</strong>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-stone-500 font-bold block text-center">
                    {t('enter6DigitCode')}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="e.g. 123456"
                    value={enteredPin}
                    onChange={(e) => setEnteredPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-[#FAF9F5]/40 text-center tracking-widest text-base font-mono font-bold border border-stone-300 rounded-xl px-3 py-3.5 focus:outline-none focus:ring-2 focus:ring-[#E51E25] focus:border-[#E51E25] transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setVerificationStep(false);
                      setEnteredPin('');
                      setVerificationError(null);
                    }}
                    className="py-3 bg-stone-100 hover:bg-stone-200 rounded-xl text-[10px] font-mono uppercase tracking-wider font-bold transition-all text-stone-600"
                  >
                    {t('back')}
                  </button>
                  <button
                    type="submit"
                    className="py-3 bg-stone-900 hover:bg-[#E51E25] text-white rounded-xl text-[10px] font-mono uppercase tracking-wider font-bold transition-all flex items-center justify-center gap-1 shadow"
                  >
                    <span>{t('confirmPin')}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const code = Math.floor(100000 + Math.random() * 900000).toString();
                      setGeneratedPin(code);
                      setEnteredPin('');
                      setVerificationError(null);
                    }}
                    className="text-[9px] font-mono text-stone-400 hover:text-stone-700 underline uppercase tracking-widest"
                  >
                    {t('resendSimulatedCode')}
                  </button>
                </div>

              </form>
            )}

          </div>

        </div>
      </div>

      {/* Frame footer with Contacts details as requested */}
      <footer className="bg-[#111110] border-t border-stone-950 pt-10 pb-8 select-none text-stone-450">
        
        {/* contacts in the foot */}
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8 text-left text-stone-500 font-mono text-[9px] uppercase tracking-widest pb-8 border-b border-stone-900/60 mb-6">
          <div className="space-y-2">
            <span className="block text-stone-450 font-bold tracking-widest text-[10px] text-[#E51E25]">— CONTACT HOTLINES DIRECT</span>
            <p className="normal-case text-stone-400 font-sans text-[11px]">English Line: <strong className="font-semibold text-stone-300">+44 20 7946 0192</strong></p>
            <p className="normal-case text-stone-400 font-sans text-[11px]">French Line: <strong className="font-semibold text-stone-300">+33 1 42 27 78 90</strong></p>
          </div>
          <div className="space-y-2">
            <span className="block text-stone-450 font-bold tracking-widest text-[10px] text-[#E51E25]">— CORRESPONDENCE DEPOT</span>
            <p className="normal-case text-stone-400 font-sans text-[11px]">Primary Dispatch: <span className="text-stone-300">priority.clearance@teh-equipments.com</span></p>
            <p className="normal-case text-stone-400 font-sans text-[11px]">Customer Protection: <span className="text-stone-300">shield.warranty@teh-equipments.com</span></p>
          </div>
          <div className="space-y-2">
            <span className="block text-stone-450 font-bold tracking-widest text-[10px] text-[#E51E25]">— LOGISTICS CHASSIS STATIONS</span>
            <p className="normal-case text-stone-400 font-sans text-[11px]">Sovereign Terminal Wharf 18, London E14, UK</p>
            <p className="normal-case text-stone-400 font-sans text-[11px]">B2B Depot Zone 12, Rue de la Paix, Paris, FR</p>
          </div>
        </div>

        <div className="text-center text-stone-600 font-mono text-[9px] uppercase tracking-widest">
          <p>&copy; {new Date().getFullYear()} TEH Professional Tools & Equipments. Fully sovereign secure clearance.</p>
        </div>
      </footer>

    </div>
  );
}
