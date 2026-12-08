import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  Wrench, 
  HelpCircle, 
  FileText, 
  Building2, 
  Layers, 
  CheckCircle2, 
  Clock, 
  Users, 
  Settings, 
  ShoppingCart, 
  CreditCard, 
  X, 
  FolderLock,
  ArrowRight,
  Search,
  Menu,
  ChevronDown,
  Zap,
  Package
} from 'lucide-react';
import { Product } from './data/products';
import ProductImage from './components/ProductImage';
import { CustomTab, CustomElement, SupportTicket, CheckoutItem, AppUser } from './types';
import { useLanguage } from './LanguageContext';

// Import our cohesive extracted modules
import { lazy, Suspense } from 'react';
const SupportTab = lazy(() => import('./components/SupportTab'));
const AdminTab = lazy(() => import('./components/AdminTab'));
const CatalogAdminBar = lazy(() => import('./components/CatalogAdminBar'));
const CheckoutModal = lazy(() => import('./components/CheckoutModal'));
const AuthGate = lazy(() => import('./components/AuthGate'));
const BrandLogo = lazy(() => import('./components/BrandLogo'));
const ProductDetail = lazy(() => import('./components/ProductDetail'));
import ProductCard from './components/ProductCard';
import RfqBasketModal from './components/RfqBasketModal';
import QuickActionsPage from './components/QuickActionsPage';

export default function App() {
  const { language, setLanguage, t } = useLanguage();
  
  // States
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [activeProductDrawer, setActiveProductDrawer] = useState<Product | null>(null);

  // Controlling login screen display during Guest Mode clicks
  const [showAuthScreen, setShowAuthScreen] = useState<boolean>(false);

  // Current authenticated user state
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    const cached = localStorage.getItem('teh_current_user');
    return cached ? JSON.parse(cached) : null;
  });

  // Role system toggles
  const [isAdminMode, setIsAdminMode] = useState<boolean>(() => {
    const cached = localStorage.getItem('teh_current_user');
    if (cached) {
      const u = JSON.parse(cached) as AppUser;
      return u.role === 'admin';
    }
    return false;
  });
  const [activeMainTab, setActiveMainTab] = useState<string>('catalog'); // 'catalog' | 'support' | 'admin' | 'quick-actions' | custom-tab-id
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dynamic Categories initialized from localStorage or defaults
  const [categories, setCategories] = useState<string[]>(() => {
    const saved = localStorage.getItem('teh_categories');
    return saved ? JSON.parse(saved) : [];
  });

  // Category images map
  const [categoryImages, setCategoryImages] = useState<{ [key: string]: string }>({});

  // Subcategories state
  const [subcategories, setSubcategories] = useState<{ [category: string]: string[] }>({});

  // Offers state
  const [offers, setOffers] = useState<any[]>([]);
  // Refs for interactive offers animations
  const offersSectionRef = useRef<HTMLDivElement | null>(null);
  // Use RAF-based tilt handlers for smoother animations
  const tiltRafRef = useRef<Map<HTMLElement, number>>(new Map());

  const handleOfferTilt = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget as HTMLDivElement;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const rotateY = ((x - cx) / cx) * 6; // max 6deg
    const rotateX = -((y - cy) / cy) * 6;

    const apply = () => {
      el.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(6px)`;
    };

    const prev = tiltRafRef.current.get(el);
    if (prev) cancelAnimationFrame(prev);
    const id = requestAnimationFrame(apply);
    tiltRafRef.current.set(el, id);
  }, []);

  const handleOfferTiltLeave = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget as HTMLDivElement;
    const prev = tiltRafRef.current.get(el);
    if (prev) cancelAnimationFrame(prev);
    tiltRafRef.current.delete(el);
    el.style.transform = '';
  }, []);

  // Contact messages state
  const [contactMessages, setContactMessages] = useState<Array<{ id: string; name: string; email: string; subject: string; message: string; submittedAt: string; read: boolean; accountName?: string }>>(() => {
    const saved = localStorage.getItem('contactMessages');
    return saved ? JSON.parse(saved) : [];
  });

  // Save contact messages to localStorage whenever they change (debounced) - with cleanup
  const contactMessagesRef = useRef(contactMessages);
  contactMessagesRef.current = contactMessages;
  useEffect(() => {
    const timeout = setTimeout(() => {
      localStorage.setItem('contactMessages', JSON.stringify(contactMessagesRef.current));
    }, 500);
    return () => clearTimeout(timeout);
  }, [contactMessages]);

  // Product detail state
  const [selectedProductForDetail, setSelectedProductForDetail] = useState<Product | null>(null);

  // Search dropdown state
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // Dynamic Catalog Products state — fetch from database API
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  // Fetch products and categories from database on mount
  useEffect(() => {
    const fetchFromDatabase = async () => {
      try {
        const [productsRes, categoriesRes, subcategoriesRes, offersRes] = await Promise.all([
          fetch('/api/catalog'),
          fetch('/api/categories'),
          fetch('/api/subcategories'),
          fetch('/api/offers')
        ]);
        
        const productsData = await productsRes.json();
        const categoriesData = await categoriesRes.json();
        const subcategoriesData = await subcategoriesRes.json();
        const offersData = await offersRes.json();
        
        if (productsData.products) {
          setCatalogProducts(productsData.products);
          // Don't save to localStorage to avoid quota exceeded errors
        }
        
        if (categoriesData.categories) {
          const categoryNames = categoriesData.categories.map((cat: any) => cat.name);
          setCategories(categoryNames);
          
          // Create category images map
          const imagesMap: { [key: string]: string } = {};
          categoriesData.categories.forEach((cat: any) => {
            if (cat.image) {
              imagesMap[cat.name] = cat.image;
            }
          });
          setCategoryImages(imagesMap);
          
          // Don't save to localStorage to avoid quota exceeded errors
        }

        if (subcategoriesData.subcategories) {
          const subcategoriesMap: { [category: string]: string[] } = {};
          subcategoriesData.subcategories.forEach((sub: any) => {
            if (!subcategoriesMap[sub.category_name]) {
              subcategoriesMap[sub.category_name] = [];
            }
            subcategoriesMap[sub.category_name].push(sub.name);
          });
          setSubcategories(subcategoriesMap);
        }

        if (offersData.offers) {
          setOffers(offersData.offers);
        }
      } catch (error) {
        console.error('Failed to fetch from database:', error);
        // Don't fallback to localStorage to avoid quota exceeded errors
      } finally {
        setIsLoadingProducts(false);
      }
    };
    
    fetchFromDatabase();
  }, []);

  // Dynamic custom Tabs defined by Admin
  const [customTabs, setCustomTabs] = useState<CustomTab[]>(() => {
    const saved = localStorage.getItem('teh_custom_tabs');
    return saved ? JSON.parse(saved) : [];
  });

  // Support Tickets Ledger state
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() => {
    const saved = localStorage.getItem('teh_support_tickets');
    return saved ? JSON.parse(saved) : [];
  });

  const [basket, setBasket] = useState<{ [productId: string]: number }>({});
  const [showRfqModal, setShowRfqModal] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Quote Requests Ledger Sessions
  const [quotesList, setQuotesList] = useState<any[]>([]);
  const [isLoadingQuotes, setIsLoadingQuotes] = useState(true);

  // Quote Submission form states
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [projectType, setProjectType] = useState('Cabinet Assembly');
  const [timeline, setTimeline] = useState('1-2 Weeks');
  const [notes, setNotes] = useState('');
  const [customEngineeringSupport, setCustomEngineeringSupport] = useState(true);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submittingRfq, setSubmittingRfq] = useState(false);

  // Active checkout item state
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null);

  // Remove empty persistence effects - they only waste CPU cycles
  // Fetch quotes from server ledger
  const fetchQuotesFromServer = useCallback(async () => {
    try {
      const res = await fetch('/api/quotes');
      if (!res.ok) {
        throw new Error(`Quote request failed with status ${res.status}`);
      }
      const data = await res.json();
      if (data && data.quotes) {
        setQuotesList(data.quotes);
      }
    } catch (e) {
      console.warn("Could not synchronize remote quotes ledger, using memory fallback.", e);
    } finally {
      setIsLoadingQuotes(false);
    }
  }, []);

  useEffect(() => {
    const DEFAULT_PRODUCT_IDS = ['teh-dd20', 'teh-id20', 'teh-cs1800', 'teh-js750', 'teh-ac50', 'teh-rh40'];
    const DEFAULT_CATS = ['Cordless Power', 'Precision Cutting', 'Industrial Equipment'];

    const prodSaved = localStorage.getItem('teh_products');
    if (prodSaved) {
      const parsed = JSON.parse(prodSaved) as Product[];
      if (parsed.some(p => DEFAULT_PRODUCT_IDS.includes(p.id))) {
        localStorage.setItem('teh_products', '[]');
        setCatalogProducts([]);
      }
    }

    const catSaved = localStorage.getItem('teh_categories');
    if (catSaved) {
      const parsedCat = JSON.parse(catSaved) as string[];
      if (parsedCat.some(c => DEFAULT_CATS.includes(c))) {
        localStorage.setItem('teh_categories', '[]');
        setCategories([]);
      }
    }

    const tabSaved = localStorage.getItem('teh_custom_tabs');
    if (tabSaved) {
      const parsedTab = JSON.parse(tabSaved);
      if (parsedTab.length > 0 && parsedTab[0].id === 'tab-custom-parts') {
        localStorage.removeItem('teh_custom_tabs');
        setCustomTabs([]);
      }
    }

  }, []);

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      void fetchQuotesFromServer();
    } else {
      setQuotesList([]);
      setIsLoadingQuotes(false);
    }
  }, [currentUser, fetchQuotesFromServer]);

  useEffect(() => {
    let active = true;

    fetch('/api/users/session')
      .then(async (response) => {
        if (!active) return;
        if (!response.ok) {
          if (response.status === 401 || response.status === 404) {
            localStorage.removeItem('teh_current_user');
            setCurrentUser(null);
            setIsAdminMode(false);
          }
          return;
        }

        const data = await response.json();
        if (active && data.user) {
          setCurrentUser(data.user);
          localStorage.setItem('teh_current_user', JSON.stringify(data.user));
          setIsAdminMode(data.user.role === 'admin');
        }
      })
      .catch((error) => {
        console.error('Failed to validate the current session:', error);
      });

    return () => {
      active = false;
    };
  }, []);

  // RFQ quantity updates
  const updateBasketQty = (id: string, diff: number) => {
    setBasket(prev => {
      const copy = { ...prev };
      const current = copy[id] || 0;
      const next = current + diff;
      if (next <= 0) {
        delete copy[id];
      } else {
        copy[id] = next;
      }
      return copy;
    });
  };

  const handleBuyItem = (item: CheckoutItem) => {
    if (!currentUser) {
      setShowAuthScreen(true);
    } else {
      setCheckoutItem(item);
    }
  };

  const addToBasket = (id: string) => {
    if (!currentUser) {
      setShowAuthScreen(true);
      return;
    }
    setBasket(prev => ({
      ...prev,
      [id]: (prev[id] || 0) + 1
    }));
    // Show toast notification and open RFQ basket modal so the client sees something happened
    setToastMessage(t('addedToBasket'));
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
    setShowRfqModal(true);
  };

  // Submit RFQ Quotation Request
  const handleSubmitRFQ = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setShowAuthScreen(true);
      return;
    }
    if (!companyName || !email) {
      alert(t('pleaseProvideShippingDetails'));
      return;
    }
    const basketItems = Object.entries(basket).map(([productId, quantity]) => ({
      productId,
      quantity
    }));
    if (!basketItems.length) {
      alert(t('rfqBasketEmpty'));
      return;
    }

    setSubmittingRfq(true);

    try {
      const res = await fetch('/api/quote/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          contactPerson,
          email,
          phone,
          projectType,
          timeline,
          notes,
          items: basketItems,
          customEngineeringSupport
        })
      });
      const data = await res.json();
      if (data && data.success) {
        setSubmitSuccess(true);
        // Add to upper local list as well for zero-lag reactivity
        setQuotesList(prev => [data.quote, ...prev]);
        setBasket({});
        setCompanyName('');
        setContactPerson('');
        setEmail('');
        setPhone('');
        setNotes('');
        setTimeout(() => setSubmitSuccess(false), 5000);
      }
    } catch (err) {
      console.error(err);
      alert("Submission error. Please ensure the backend is running properly.");
    } finally {
      setSubmittingRfq(false);
    }
  };

  // Support ticket handle
  const handleCreateTicket = (rawTicket: Omit<SupportTicket, 'id' | 'status' | 'submittedAt'>) => {
    const newT: SupportTicket = {
      ...rawTicket,
      id: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'Open',
      notes: 'Our team will review your request shortly.',
      submittedAt: new Date().toISOString()
    };
    setSupportTickets([newT, ...supportTickets]);
  };

  const handleCheckoutSuccess = () => {
    setCheckoutItem(null);
  };

  const [trackedOrder, setTrackedOrder] = useState<any | null>(null);
  const [orderTrackingError, setOrderTrackingError] = useState('');
  const [orderTrackingLoading, setOrderTrackingLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('payment_order');
    if (!orderId) return;
    setOrderTrackingLoading(true);
    fetch(`/api/orders/${encodeURIComponent(orderId)}`)
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load order status.');
        setTrackedOrder(data.order);
        window.history.replaceState({}, '', `${window.location.pathname}${window.location.hash}`);
      })
      .catch(error => setOrderTrackingError(error.message || 'Unable to load order status.'))
      .finally(() => setOrderTrackingLoading(false));
  }, []);

  // Offer products are displayed only in the exclusive-offers section.
  const offerProductIds = useMemo(
    () => new Set(offers.map(offer => String(offer.product_id ?? offer.productId ?? ''))),
    [offers],
  );
  const regularCatalogProducts = useMemo(
    () => catalogProducts.filter(product => {
      const isOffer = (product as any).is_offer === true || (product as any).is_offer === 1 || (product as any).is_offer === '1';
      return !isOffer && !offerProductIds.has(String(product.id));
    }),
    [catalogProducts, offerProductIds],
  );

  // Compute filtered search list (memoized for performance)
  const filteredProducts = useMemo(() => {
    return regularCatalogProducts.filter(p => {
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesSubcategory = selectedSubcategory === 'All' || (p as any).sub_category === selectedSubcategory || p.subCategory === selectedSubcategory;
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            p.description.toLowerCase().includes(searchTerm.toLowerCase());

      let matchesPrice = true;
      if (minPrice && p.price) {
        const priceNum = parseFloat(p.price.replace(/[^0-9.]/g, ''));
        matchesPrice = matchesPrice && priceNum >= parseFloat(minPrice);
      }
      if (maxPrice && p.price) {
        const priceNum = parseFloat(p.price.replace(/[^0-9.]/g, ''));
        matchesPrice = matchesPrice && priceNum <= parseFloat(maxPrice);
      }

      return matchesCategory && matchesSubcategory && matchesSearch && matchesPrice;
    });
  }, [regularCatalogProducts, selectedCategory, selectedSubcategory, searchTerm, minPrice, maxPrice]);

  // Memoize search dropdown results
  const searchResults = useMemo(() => {
    if (searchTerm.length === 0) return [];
    const searchLower = searchTerm.toLowerCase();
    return regularCatalogProducts
      .filter(p =>
        p.name.toLowerCase().includes(searchLower) ||
        p.code.toLowerCase().includes(searchLower) ||
        p.category.toLowerCase().includes(searchLower)
      )
      .slice(0, 8);
  }, [regularCatalogProducts, searchTerm]);

  // Memoize category products for "All" view
  const categoryProductsMap = useMemo(() => {
    if (selectedCategory !== 'All') return {};
    const map: { [category: string]: Product[] } = {};
    categories.forEach(cat => {
      map[cat] = filteredProducts.filter(p => p.category === cat);
    });
    return map;
  }, [categories, filteredProducts, selectedCategory]);

  const navigateTo = useCallback((tab: string) => {
    setActiveMainTab(tab);
    setMobileMenuOpen(false);
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      const response = await fetch('/api/users/logout', { method: 'POST' });
      if (!response.ok) {
        throw new Error(`Logout request failed with status ${response.status}`);
      }
    } catch (error) {
      console.error('Failed to clear the server session:', error);
    }
    localStorage.removeItem('teh_current_user');
    setCurrentUser(null);
    setIsAdminMode(false);
    setMobileMenuOpen(false);
  }, []);

  const navLinkClass = useCallback((tab: string) =>
    `hover:text-[#E51E25] py-3 transition-all ${activeMainTab === tab ? 'text-[#E51E25] font-bold border-b-2 border-[#E51E25]' : ''}`, [activeMainTab]);

  // Memoize event handlers for ProductCard
  const handleViewDetails = useCallback((product: Product) => {
    setSelectedProductForDetail(product);
  }, []);

  const handleShowSpecs = useCallback((product: Product) => {
    setActiveProductDrawer(product);
  }, []);

  if (showAuthScreen) {
    return (
      <div className="relative min-h-screen bg-[#FAF9F5]">
        <button
          onClick={() => setShowAuthScreen(false)}
          className="absolute top-16 right-6 z-50 bg-[#E51E25] hover:bg-stone-900 text-white px-4 py-2 rounded-xl text-xs font-mono uppercase tracking-widest font-extrabold transition-all shadow"
        >
          {t('backToCatalog')}
        </button>
        <Suspense fallback={<div className="text-center py-12 text-stone-400">Loading...</div>}>
          <AuthGate
            onAuthSuccess={(user) => {
              setCurrentUser(user);
              localStorage.setItem('teh_current_user', JSON.stringify(user));
              if (user.role === 'admin') {
                setIsAdminMode(true);
              } else {
                setIsAdminMode(false);
                setActiveMainTab('catalog');
              }
              setShowAuthScreen(false);
            }}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-stone-800 font-sans tracking-tight leading-relaxed selection:bg-[#E51E25] selection:text-white">
      
      {/* 1. Header & Navigation System */}
      <header className="sticky top-0 bg-white/95 backdrop-blur-md z-40 border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {/* Top bar with logo and main navigation */}
          <div className="flex items-center justify-between gap-3 min-h-[56px] sm:min-h-[64px]">

          {/* Brand + mobile menu toggle */}
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 -ml-1 text-stone-600 hover:text-[#E51E25] rounded-lg"
              aria-label={t('menu')}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <BrandLogo size="md" />
          </div>

          {/* Search bar - centered */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <input
                type="text"
                placeholder={t('searchProducts')}
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowSearchDropdown(e.target.value.length > 0);
                }}
                onFocus={() => setShowSearchDropdown(searchTerm.length > 0)}
                onBlur={() => setTimeout(() => setShowSearchDropdown(false), 200)}
                className="w-full bg-stone-50 border border-stone-200 rounded-full px-5 py-2.5 pl-12 text-sm focus:outline-none focus:border-[#E51E25] focus:ring-2 focus:ring-[#E51E25]/20 transition-all shadow-sm"
              />
              <Search className="w-5 h-5 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2" />

              {/* Search dropdown */}
              {showSearchDropdown && searchTerm.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-stone-200 rounded-xl shadow-lg z-50 max-h-96 overflow-y-auto">
                  {searchResults.map(p => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setSelectedProductForDetail(p);
                          setShowSearchDropdown(false);
                          setSearchTerm('');
                        }}
                        className="w-full flex items-center gap-3 p-3 hover:bg-stone-50 transition-colors text-left"
                      >
                        <div className="w-12 h-12 bg-stone-100 rounded-lg flex items-center justify-center shrink-0">
                          <ProductImage id={p.id} image={p.image} className="w-8 h-8" color="#E51E25" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-stone-900 truncate">{p.name}</p>
                          <p className="text-xs text-stone-500">{p.category}</p>
                        </div>
                        {p.price && (
                          <span className="text-sm font-bold text-[#E51E25]">{p.price}</span>
                        )}
                      </button>
                    ))}
                  {regularCatalogProducts.filter(p =>
                    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    p.category.toLowerCase().includes(searchTerm.toLowerCase())
                  ).length === 0 && (
                    <div className="p-4 text-center text-sm text-stone-500">
                      {t('noProductsFound')}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            {!currentUser && (
              <button
                onClick={() => setShowAuthScreen(true)}
                className="hidden sm:inline-flex bg-stone-900 hover:bg-[#E51E25] text-white text-[10px] font-semibold uppercase tracking-wide px-3 py-1.5 rounded-lg transition-all shrink-0"
              >
                {t('loginRegister')}
              </button>
            )}
          </div>

          {/* Desktop navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold tracking-wide uppercase text-stone-600">
            <button id="nav-catalogue" onClick={() => navigateTo('catalog')} className={navLinkClass('catalog')}>
              {t('catalogTab')}
            </button>

            <button
              id="nav-support"
              onClick={() => {
                if (!currentUser) setShowAuthScreen(true);
                else navigateTo('support');
              }}
              className={navLinkClass('support')}
            >
              {t('supportTab')}
            </button>

            {customTabs.map(tab => (
              <button
                key={tab.id}
                id={`nav-${tab.id}`}
                onClick={() => {
                  if (!currentUser) setShowAuthScreen(true);
                  else navigateTo(tab.id);
                }}
                className={navLinkClass(tab.id)}
              >
                {tab.title}
              </button>
            ))}

            {currentUser?.role === 'admin' && isAdminMode && (
              <button id="nav-admin" onClick={() => navigateTo('admin')} className={`${navLinkClass('admin')} flex items-center gap-1`}>
                <Settings className="w-3.5 h-3.5" /> {t('adminPanelTab')}
              </button>
            )}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-0.5 bg-stone-100 border border-stone-200 rounded-lg p-0.5 text-[9px] font-bold uppercase">
              <button
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 rounded transition-all ${language === 'en' ? 'bg-[#E51E25] text-white' : 'text-stone-400 hover:text-stone-700'}`}
              >
                EN
              </button>
              <button
                onClick={() => setLanguage('fr')}
                className={`px-2 py-1 rounded transition-all ${language === 'fr' ? 'bg-[#E51E25] text-white' : 'text-stone-400 hover:text-stone-700'}`}
              >
                FR
              </button>
            </div>

            {currentUser ? (
              <div className="hidden md:flex items-center gap-2 border-r border-stone-200 pr-2">
                <div className="text-right">
                  <span className="block text-[11px] font-bold text-stone-900 truncate max-w-[100px]">{currentUser.name}</span>
                  <span className="block text-[8px] uppercase text-[#E51E25] font-bold">
                    {currentUser.role === 'admin' ? t('systemAdmin') : t('memberPro')}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-[9px] bg-stone-100 hover:bg-[#E51E25] text-stone-600 hover:text-white px-2 py-1.5 rounded-lg font-bold uppercase transition-all"
                >
                  {t('logout')}
                </button>
              </div>
            ) : (
              <span className="hidden sm:inline text-[9px] font-bold bg-[#E51E25]/10 text-[#E51E25] px-2 py-1 rounded uppercase">
                {t('guestMode')}
              </span>
            )}

            {currentUser?.role === 'admin' && (
              <div className="hidden sm:flex bg-stone-100 rounded-full p-0.5 border border-stone-200">
                <button
                  onClick={() => {
                    setIsAdminMode(false);
                    if (activeMainTab === 'admin') setActiveMainTab('catalog');
                  }}
                  className={`px-2.5 py-1 rounded-full text-[9px] font-semibold uppercase ${!isAdminMode ? 'bg-stone-900 text-white' : 'text-stone-500'}`}
                >
                  <Users className="w-3 h-3 inline mr-0.5" /> Client
                </button>
                <button
                  onClick={() => setIsAdminMode(true)}
                  className={`px-2.5 py-1 rounded-full text-[9px] font-semibold uppercase ${isAdminMode ? 'bg-[#E51E25] text-white' : 'text-stone-500'}`}
                >
                  <FolderLock className="w-3 h-3 inline mr-0.5" /> Admin
                </button>
              </div>
            )}

            <button
              onClick={() => setShowRfqModal(true)}
              className="bg-stone-900 hover:bg-[#E51E25] text-white text-[10px] font-semibold uppercase px-2.5 sm:px-4 py-2 rounded transition-all flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 hidden sm:block" />
              <span className="hidden xs:inline">{t('rfqBasketCount')}</span>({Object.keys(basket).length})
            </button>
            <button
              onClick={() => setActiveMainTab('quick-actions')}
              className="bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-semibold uppercase px-2.5 sm:px-4 py-2 rounded transition-all flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5 hidden sm:block" />
              <span className="hidden xs:inline">{t('quickActions')}</span>
            </button>
          </div>
          </div>

          {/* Category navigation bar */}
          <nav className="hidden lg:flex items-center gap-1 py-2 border-t border-stone-100 overflow-x-auto">
            <button
              onClick={() => {
                setSelectedCategory('All');
                setSelectedSubcategory('All');
                setActiveMainTab('catalog');
                setTimeout(() => {
                  document.getElementById('catalog-anchor')?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${selectedCategory === 'All' ? 'bg-[#E51E25] text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}`}
            >
              {t('allProducts')}
            </button>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  setSelectedSubcategory('All');
                  setActiveMainTab('catalog');
                  setTimeout(() => {
                    document.getElementById('catalog-anchor')?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${selectedCategory === cat ? 'bg-[#E51E25] text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}`}
              >
                {cat}
              </button>
            ))}
          </nav>

          {/* Mobile navigation drawer */}
          {mobileMenuOpen && (
            <nav className="lg:hidden border-t border-stone-100 py-3 space-y-1 animate-fade-in">
              <button onClick={() => navigateTo('catalog')} className={`block w-full text-left px-2 py-2.5 text-sm font-semibold ${activeMainTab === 'catalog' ? 'text-[#E51E25]' : 'text-stone-700'}`}>
                {t('catalogTab')}
              </button>
              <button
                onClick={() => {
                  if (!currentUser) setShowAuthScreen(true);
                  else navigateTo('support');
                }}
                className={`block w-full text-left px-2 py-2.5 text-sm font-semibold ${activeMainTab === 'support' ? 'text-[#E51E25]' : 'text-stone-700'}`}
              >
                {t('supportTab')}
              </button>
              {customTabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => {
                    if (!currentUser) setShowAuthScreen(true);
                    else navigateTo(tab.id);
                  }}
                  className={`block w-full text-left px-2 py-2.5 text-sm font-semibold ${activeMainTab === tab.id ? 'text-[#E51E25]' : 'text-stone-700'}`}
                >
                  {tab.title}
                </button>
              ))}
              {currentUser?.role === 'admin' && isAdminMode && (
                <button onClick={() => navigateTo('admin')} className={`block w-full text-left px-2 py-2.5 text-sm font-semibold ${activeMainTab === 'admin' ? 'text-[#E51E25]' : 'text-stone-700'}`}>
                  {t('adminPanelTab')}
                </button>
              )}
              {!currentUser && (
                <button onClick={() => setShowAuthScreen(true)} className="block w-full text-left px-2 py-2.5 text-sm font-semibold text-[#E51E25]">
                  {t('loginRegister')}
                </button>
              )}
              {currentUser && (
                <button
                  onClick={handleLogout}
                  className="block w-full text-left px-2 py-2.5 text-sm text-stone-500"
                >
                  {t('logout')} ({currentUser.name})
                </button>
              )}
              {currentUser?.role === 'admin' && (
                <div className="flex gap-2 px-2 pt-2">
                  <button onClick={() => setIsAdminMode(false)} className={`flex-1 py-2 rounded-lg text-xs font-semibold ${!isAdminMode ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-600'}`}>Client</button>
                  <button onClick={() => setIsAdminMode(true)} className={`flex-1 py-2 rounded-lg text-xs font-semibold ${isAdminMode ? 'bg-[#E51E25] text-white' : 'bg-stone-100 text-stone-600'}`}>Admin</button>
                </div>
              )}
            </nav>
          )}
        </div>
      </header>

      {/* 2. Routing Render block */}
      {activeMainTab === 'catalog' && (
        <>
          {/* HERO BANNER SECTION (ONLY active in Main Catalog view) */}
          <section className="relative text-white overflow-hidden py-10 sm:py-16 md:py-24 bg-brand-charcoal bg-gradient-to-r from-[#1C1C1A] to-[#2B2B28] border-b border-stone-800">
            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&q=80')] opacity-15 bg-cover bg-center"></div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
              <div className="md:col-span-8 space-y-4 sm:space-y-6">
                <div className="flex items-center gap-2 bg-stone-800/80 border border-stone-700 text-stone-300 text-[10px] sm:text-xs tracking-wide uppercase px-3 py-1.5 rounded-md w-fit">
                  <Building2 className="w-3.5 h-3.5 text-[#E51E25]" />
                  <span>{t('industrialPartner')}</span>
                </div>
                
                <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-light tracking-wide text-white leading-tight">
                  {t('heroTitle')} <span className="text-[#E51E25] font-semibold">{t('heroSubtitle')}</span>
                </h1>
                
                <p className="text-stone-400 text-sm max-w-xl font-light leading-relaxed">
                  {t('heroDescription')}
                </p>

                <div className="flex flex-wrap gap-3 pt-1">
                  <button 
                    onClick={() => {
                      document.getElementById('catalog-anchor')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="bg-[#E51E25] hover:bg-white hover:text-stone-900 text-white text-xs font-bold uppercase px-5 py-3 rounded transition-all flex items-center gap-2"
                  >
                    <span>{t('browseEquipment')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => {
                      if (!currentUser) setShowAuthScreen(true);
                      else setActiveMainTab('support');
                    }}
                    className="bg-stone-800/90 border border-stone-700 text-stone-200 hover:bg-stone-700 text-xs font-bold uppercase px-5 py-3 rounded transition-all"
                  >
                    {t('calibrationSupport')}
                  </button>
                </div>
              </div>

              {/* Minimal geometric graphic */}
              <div className="hidden md:block md:col-span-4 relative">
                <div className="w-64 h-64 rounded-full border border-stone-800/80 flex items-center justify-center mx-auto opacity-75">
                  <div className="w-48 h-48 rounded-full border border-[#E51E25]/20 flex items-center justify-center animate-spin-slow">
                    <div className="w-32 h-32 rounded-full border border-stone-700/50 flex items-center justify-center">
                      <Wrench className="w-8 h-8 text-[#E51E25]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SPECIAL OFFERS SECTION */}
          <section className="relative overflow-hidden bg-[#F1EEE7] py-12 text-stone-900 sm:py-16">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#E51E25] via-[#C8A84E] to-[#E51E25]" />
            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
              {/* Section header */}
              <div className="relative mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-[#1C1C1A] to-[#2B2B28] px-6 py-7 text-center shadow-lg shadow-stone-900/10 sm:mb-10 sm:px-10 sm:py-9">
                <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border border-white/10" />
                <div className="pointer-events-none absolute -right-3 -top-9 h-32 w-32 rounded-full border border-[#E51E25]/35" />
                <div className="relative z-10">
                  <span className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E51E25] sm:text-xs">
                    <span className="h-px w-7 bg-[#E51E25]" />
                    {t('limitedTimeOffers')}
                    <span className="h-px w-7 bg-[#E51E25]" />
                  </span>
                  <h2 className="font-serif text-3xl font-medium tracking-wide text-white sm:text-4xl">
                    {t('exclusiveDeals')}
                  </h2>
                  <div className="mx-auto my-3 h-0.5 w-14 rounded-full bg-[#E51E25]" />
                  <p className="mx-auto max-w-xl text-sm leading-relaxed text-stone-300 sm:text-base">
                  Premium equipment at special prices. Limited availability.
                  </p>
                </div>
              </div>

              {offers.length > 0 ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                  {offers.map((offer, index) => (
                    <div
                      key={offer.id}
                      style={{ animationDelay: `${index * 110}ms` }}
                      className="group offer-card-enter offer-card-shine relative overflow-hidden rounded-xl border border-stone-700 bg-gradient-to-b from-[#2B2B28] to-[#1C1C1A] text-white shadow-[0_12px_32px_-20px_rgba(28,28,26,0.45)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#E51E25]/70 hover:shadow-[0_20px_38px_-20px_rgba(28,28,26,0.5)]"
                    >
                      {/* Card image */}
                      <div className="relative h-56 overflow-hidden bg-gradient-to-br from-stone-50 via-stone-100 to-stone-200 sm:h-60">
                        {offer.image ? (
                          <img 
                            src={offer.image} 
                            alt={offer.name} 
                            className="h-full w-full object-contain p-3 transition-transform duration-700 group-hover:scale-105" 
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200">
                            <span className="text-4xl text-stone-400">🏷️</span>
                          </div>
                        )}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-stone-950/35 via-transparent to-stone-950/5" />
                        <span className="absolute bottom-3 left-4 rounded-full border border-white/30 bg-stone-950/55 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-sm">{t('exclusiveDeals')}</span>
                        {/* Discount badge */}
                        {offer.discount_percentage && (
                          <div className="absolute right-3 top-3 rounded-full bg-[#E51E25] px-3 py-1.5 text-xs font-bold text-white shadow-lg shadow-[#E51E25]/20">
                            -{offer.discount_percentage}%
                          </div>
                        )}
                      </div>

                      {/* Card content */}
                      <div className="relative p-5 sm:p-6">
                        <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-7 h-28 w-28 rounded-full border border-white/[0.07]" />
                        <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-16 w-16 rounded-full border border-[#E51E25]/20" />
                        {offer.category && (
                          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#E51E25]">{offer.category}</p>
                        )}
                        
                        <h3 className="mb-3 min-h-[2.8rem] line-clamp-2 font-semibold leading-snug text-white">
                          {offer.name}
                        </h3>

                        {/* Price */}
                        <div className="mb-5 flex min-h-8 items-baseline gap-2 border-t border-white/10 pt-3">
                          {offer.price && (
                            <>
                              <span className="text-xl font-bold tracking-tight text-[#E51E25]">
                                {offer.discount_percentage
                                  ? `TND ${(parseFloat(offer.price.replace(/[^0-9.]/g, '')) * (1 - offer.discount_percentage / 100)).toFixed(2)}`
                                  : offer.price}
                              </span>
                              {offer.discount_percentage && (
                                <span className="text-sm text-stone-400 line-through">{offer.price}</span>
                              )}
                            </>
                          )}
                        </div>

                        {/* CTA Button */}
                        <button
                          onClick={async () => {
                            const productId = String(offer.product_id ?? offer.productId ?? '');
                            let product = catalogProducts.find(item => String(item.id) === productId);

                            if (!product) {
                              try {
                                const response = await fetch('/api/catalog');
                                const data = await response.json();
                                product = (data.products || []).find((item: Product) => String(item.id) === productId);
                                if (product) setCatalogProducts(data.products);
                              } catch (error) {
                                console.error('Failed to load offer product details:', error);
                              }
                            }

                            if (product) setSelectedProductForDetail(product);
                          }}
                          className="w-full rounded-lg bg-[#F1EEE7] py-3 text-xs font-bold uppercase tracking-[0.12em] text-stone-900 transition-all duration-200 hover:bg-[#E51E25] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51E25] focus-visible:ring-offset-2"
                        >
                          {t('viewDeal')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mx-auto flex max-w-3xl items-center gap-5 rounded-xl border border-stone-200 bg-white/80 px-6 py-6 shadow-sm sm:px-8">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E51E25]/[0.08] text-[#E51E25]">
                    <Zap className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif text-lg font-medium text-stone-900 sm:text-xl">
                      No exclusive offers right now
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-stone-500">
                      New special offers will appear here when they become available.
                    </p>
                  </div>
                  <span className="ml-auto hidden h-10 w-1 shrink-0 rounded-full bg-[#E51E25]/70 sm:block" />
                </div>
              )}
            </div>
          </section>

          {/* CATEGORY CARDS SECTION */}
          <section className="py-12 sm:py-16 bg-[#FAF9F5]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
              <div className="text-center mb-8 sm:mb-12">
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-stone-900 mb-2">{t('browseByCategory')}</h2>
                <p className="text-sm text-stone-500">{t('findPerfectEquipment')}</p>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-6">
                {categories.map((cat, index) => {
                  const categoryProducts = regularCatalogProducts.filter(p => p.category === cat);
                  const categoryImage = categoryImages[cat];
                  
                  return (
                    <button
                      key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setSelectedSubcategory('All');
                      setActiveMainTab('catalog');
                      document.getElementById('catalog-anchor')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                      className="group bg-white rounded-2xl border border-stone-200 p-4 sm:p-6 hover:shadow-lg hover:border-[#E51E25] transition-all text-left"
                    >
                      <div className="aspect-square bg-gradient-to-br from-stone-100 to-stone-200 rounded-xl mb-4 flex items-center justify-center overflow-hidden">
                        {categoryImage ? (
                          <img 
                            src={categoryImage} 
                            alt={cat}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="text-4xl">🔧</div>
                        )}
                      </div>
                      <h3 className="font-sans text-xs font-extrabold uppercase tracking-widest text-stone-900 group-hover:text-[#E51E25] transition-colors">{cat}</h3>
                      <p className="text-xs text-stone-500 mt-1">{categoryProducts.length} products</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* MAIN CATALOG & RFQ DOCK */}
          <div id="catalog-anchor" className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 sm:mt-12 pb-12 sm:pb-16">
            
            <main id="catalog-section" className="space-y-6 sm:space-y-8">

              
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 p-4 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-lg font-medium text-stone-900">{t('selectiveFiltering')}</h3>
                    <span className="block text-xs text-stone-400">{t('calibrationClasses')}</span>
                  </div>

                  <div className="relative w-full sm:w-auto">
                    <input 
                      type="text" 
                      placeholder={t('searchPlaceholder')}
                      className="bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#E51E25] pl-9 font-sans w-full sm:w-56"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      setSelectedCategory('All');
                      setSelectedSubcategory('All');
                      setActiveMainTab('catalog');
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${selectedCategory === 'All' ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'}`}
                  >
                    {t('allCatalog')}
                  </button>
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={(e) => {
                        e.preventDefault();
                        setSelectedCategory(cat);
                        setSelectedSubcategory('All');
                        setActiveMainTab('catalog');
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${selectedCategory === cat ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Subcategory filter - only show when a category is selected */}
                {selectedCategory !== 'All' && subcategories[selectedCategory] && subcategories[selectedCategory].length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100 mt-2">
                    <button
                      onClick={() => {
                        setSelectedSubcategory('All');
                        setActiveMainTab('catalog');
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${selectedSubcategory === 'All' ? 'bg-[#E51E25] text-white' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'}`}
                    >
                      All Subcategories
                    </button>
                    {subcategories[selectedCategory].map(sub => (
                      <button
                        key={sub}
                        onClick={() => {
                          setSelectedSubcategory(sub);
                          setActiveMainTab('catalog');
                        }}
                        className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${selectedSubcategory === sub ? 'bg-[#E51E25] text-white' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'}`}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-col gap-3 pt-2 border-t border-stone-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-stone-500 font-medium">Price Range (TND)</label>
                    <span className="text-xs font-semibold text-[#E51E25] bg-[#E51E25]/10 px-3 py-1 rounded-full">
                      {minPrice || '0'} TND — {maxPrice || '5000'} TND
                    </span>
                  </div>
                  <div className="relative h-12 flex items-center">
                    {/* Track background */}
                    <div className="absolute left-0 right-0 h-1.5 bg-stone-200 rounded-full"></div>
                    {/* Active track (red) */}
                    <div
                      className="absolute h-1.5 bg-[#E51E25] rounded-full"
                      style={{
                        left: `${((parseFloat(minPrice) || 0) / 5000) * 100}%`,
                        right: `${100 - ((parseFloat(maxPrice) || 5000) / 5000) * 100}%`
                      }}
                    ></div>
                    {/* Min range input */}
                    <input
                      type="range"
                      min="0"
                      max="5000"
                      step="10"
                      value={minPrice || '0'}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (parseFloat(val) <= parseFloat(maxPrice || '5000')) {
                          setMinPrice(val);
                        }
                      }}
                      className="absolute w-full h-1.5 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#E51E25] [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#E51E25] [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
                      style={{ zIndex: 3 }}
                    />
                    {/* Max range input */}
                    <input
                      type="range"
                      min="0"
                      max="5000"
                      step="10"
                      value={maxPrice || '5000'}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (parseFloat(val) >= parseFloat(minPrice || '0')) {
                          setMaxPrice(val);
                        }
                      }}
                      className="absolute w-full h-1.5 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#E51E25] [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#E51E25] [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
                      style={{ zIndex: 4 }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-stone-400 -mt-1">
                    <span>0 TND</span>
                    <span>5000 TND</span>
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={() => {
                        setMinPrice('');
                        setMaxPrice('');
                      }}
                      className="bg-stone-200 hover:bg-stone-300 text-stone-700 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              </div>

              {isLoadingProducts ? (
                <div className="text-center py-12">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#E51E25]"></div>
                  <p className="text-sm text-stone-500 mt-4">Loading products from database...</p>
                </div>
              ) : selectedCategory === 'All' ? (
                // Show products grouped by category when "All" is selected
                categories.map(cat => {
                  const categoryProducts = categoryProductsMap[cat] || [];
                  if (categoryProducts.length === 0) return null;

                  return (
                    <div key={cat} className="mb-6 sm:mb-8">
                      <h3 className="font-sans text-2xl sm:text-3xl font-extrabold uppercase tracking-[0.15em] text-stone-900 mb-5 sm:mb-6 flex items-center gap-3 border-b-2 border-stone-200 pb-3">
                        <span className="w-2 h-2 bg-[#E51E25] rounded-full"></span>
                        {cat}
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 sm:gap-6">
                        {categoryProducts.map((p) => (
                          <ProductCard
                            key={p.id}
                            product={p}
                            onViewDetails={handleViewDetails}
                            onBuyItem={handleBuyItem}
                            onAddToBasket={addToBasket}
                            onShowSpecs={handleShowSpecs}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 sm:gap-6">
                  {filteredProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      onViewDetails={handleViewDetails}
                      onBuyItem={handleBuyItem}
                      onAddToBasket={addToBasket}
                      onShowSpecs={handleShowSpecs}
                    />
                  ))}
                </div>
              )}

              {filteredProducts.length === 0 && !isLoadingProducts && (
                <div className="col-span-full text-center py-12 sm:py-16 bg-white rounded-2xl sm:rounded-3xl border border-dashed border-stone-200 text-stone-400 px-4">
                  <HelpCircle className="w-8 h-8 mx-auto" />
                  <p className="text-sm font-semibold mt-2">
                    {catalogProducts.length === 0 ? t('emptyCatalogTitle') : t('noInstruments')}
                  </p>
                  <p className="text-xs mt-1">
                    {catalogProducts.length === 0 ? t('emptyCatalogDesc') : t('adjustCategories')}
                  </p>
                </div>
              )}

            </main>

            {/* R. RFQ Basket Sidebar & Submissions Diary - full width below */}
            <aside className="mt-12 space-y-12">
              
              {/* RFQ BASKET STATION - REMOVED, now in modal */}

              {/* Quick Actions - REMOVED, now in dedicated page */}

            </aside>

          </div>
        </>
      )}

      {activeMainTab === 'support' && (
        <Suspense fallback={<div className="text-center py-12 text-stone-400">Loading...</div>}>
          <SupportTab
            contactInfo={{
              phone: '+216 23 410 815  &  26 410 815 ',
              email: 'contact@teh-equipments.com',
              address: 'Wed El Far, Cité La Coline, Hammamet 8050, Tunisie'
            }}
            currentUser={currentUser}
            onSubmitContact={(contact) => {
              const newMessage = {
                id: `msg-${Date.now()}`,
                ...contact,
                submittedAt: new Date().toISOString(),
                read: false
              };
              setContactMessages(prev => [...prev, newMessage]);
              console.log('Contact form submitted:', contact);
            }}
          />
        </Suspense>
      )}

      {activeMainTab === 'quick-actions' && (
        <QuickActionsPage onNavigate={setActiveMainTab} />
      )}

      {/* Render dynamic tab content */}
      {customTabs.some(t => t.id === activeMainTab) && (() => {
        const currentTabModel = customTabs.find(t => t.id === activeMainTab)!;
        return (
          <div className="max-w-7xl mx-auto px-6 mt-8 space-y-12 animate-fade-in pb-16 font-sans">
            <div className="bg-brand-charcoal text-white rounded-3xl p-8 md:p-12 shadow bg-gradient-to-r from-[#1C1C1A] through-[#2B2B28] to-[#1C1C1A] border-b-2 border-brand-orange/20">
              <span className="font-mono text-[9px] uppercase tracking-widest text-brand-orange font-bold block mb-1">ADMINISTRATOR DEFINED ROUTE</span>
              <h2 className="font-serif text-3xl font-light tracking-wide">{currentTabModel.title}</h2>
              <p className="text-stone-300 text-xs md:text-sm mt-3 leading-relaxed font-light max-w-xl">
                {currentTabModel.description}
              </p>
            </div>

            {/* Elements list under custom tab */}
            {currentTabModel.elements && currentTabModel.elements.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {currentTabModel.elements.map((elem) => (
                  <div key={elem.id} className="bg-white border rounded-3xl p-6 shadow-sm border-stone-200 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div>
                      <span className="font-mono text-[8px] text-[#E51E25] font-bold uppercase block tracking-wider mb-1">{t('partIndexComponent')}</span>
                      <h4 className="font-serif text-base font-semibold text-stone-850 leading-tight">{elem.name}</h4>
                      <p className="text-xs text-stone-500 font-light mt-2 leading-relaxed">{elem.description}</p>
                      
                      {elem.specs && Object.keys(elem.specs).length > 0 && (
                        <div className="mt-4 bg-[#FAF9F5] p-3 rounded-xl text-[10px] font-mono border border-stone-200 space-y-1">
                          {Object.entries(elem.specs).map(([k, v]) => (
                            <div key={k} className="flex justify-between border-b border-stone-200/30 pb-0.5">
                              <span className="text-stone-400 uppercase text-[9px]">{k}:</span>
                              <span className="text-stone-700 font-semibold">{v}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between">
                      <div>
                        {elem.price && elem.price !== 'Quotable only' ? (
                          <>
                            <span className="text-[9px] text-stone-400 uppercase font-mono block">{t('procurementRate')}</span>
                            <span className="text-base font-mono font-bold text-[#E51E25]">{elem.price}</span>
                          </>
                        ) : (
                          <span className="text-[10px] text-stone-500 font-mono italic">{t('rfqQuotable')}</span>
                        )}
                      </div>
                      
                      {elem.isPurchasable && elem.price !== 'Quotable only' && (
                        <button 
                          onClick={() => setCheckoutItem({ id: elem.id, name: elem.name, price: elem.price, type: 'custom-element' })}
                          className="bg-stone-900 hover:bg-[#E51E25] text-white text-[10px] font-semibold font-mono uppercase tracking-wider px-3.5 py-2.5 rounded shadow flex items-center gap-1.5 transition-colors border border-transparent"
                        >
                          <CreditCard className="w-3.5 h-3.5" /> {t('procureComponent')}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-stone-200 text-stone-400">
                <Layers className="w-8 h-8 mx-auto" />
                <p className="text-xs font-semibold mt-2">{t('noElementsConfigured')}</p>
                <p className="text-[10px] font-light mt-0.5">{t('toggleAdminMode')}</p>
              </div>
            )}
          </div>
        );
      })()}

      {activeMainTab === 'admin' && isAdminMode && (
        <Suspense fallback={<div className="text-center py-12 text-stone-400">Loading...</div>}>
          <AdminTab
            categories={categories}
            setCategories={setCategories}
            catalogProducts={catalogProducts}
            setCatalogProducts={setCatalogProducts}
            categoryImages={categoryImages}
            setCategoryImages={setCategoryImages}
            subcategories={subcategories}
            setSubcategories={setSubcategories}
            offers={offers}
            setOffers={setOffers}
            contactMessages={contactMessages}
            onToggleMessageRead={(id) => {
              setContactMessages(prev => prev.map(msg => msg.id === id ? { ...msg, read: !msg.read } : msg));
            }}
            onDeleteMessage={(id) => {
              if (window.confirm(t('deleteThisMessage'))) {
                setContactMessages(prev => prev.filter(msg => msg.id !== id));
              }
            }}
            quotes={quotesList}
            onDeleteQuote={async (id) => {
              if (window.confirm(t('deleteThisMessage'))) {
                try {
                  const res = await fetch(`/api/quotes/${id}`, {
                    method: 'DELETE'
                  });
                  if (res.ok) {
                    const data = await res.json();
                    setQuotesList(data.quotes);
                  } else {
                    // Fallback: remove locally if server fails
                    setQuotesList(prev => prev.filter(q => q.id !== id));
                  }
                } catch (e) {
                  console.error('Failed to delete quote from server:', e);
                  // Fallback: remove locally if server is unreachable
                  setQuotesList(prev => prev.filter(q => q.id !== id));
                }
              }
            }}
          />
        </Suspense>
      )}

      {(orderTrackingLoading || orderTrackingError || trackedOrder) && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl">
            <div className="mb-3 flex items-center gap-2">
              <Package className="h-5 w-5 text-[#E51E25]" />
              <h2 className="font-serif text-xl font-semibold text-stone-900">Order status</h2>
            </div>
            {orderTrackingLoading ? <p className="text-sm text-stone-500">Checking payment with Konnect…</p> : orderTrackingError ? <p role="alert" className="text-sm text-red-700">{orderTrackingError}</p> : (
              <div className="space-y-2 text-sm text-stone-600">
                <p>Order <span className="font-mono text-stone-900">{trackedOrder.id}</span></p>
                <p>Product: <span className="font-medium text-stone-900">{trackedOrder.details?.productName}</span></p>
                <p>Status: <span className="font-semibold text-[#E51E25]">{trackedOrder.status}</span></p>
                <p className="text-xs text-stone-500">We verify payment directly with Konnect; the status updates when payment settles.</p>
              </div>
            )}
            <button onClick={() => { setTrackedOrder(null); setOrderTrackingError(''); }} className="mt-5 w-full rounded-lg bg-stone-900 py-2.5 text-sm font-semibold text-white hover:bg-[#E51E25]">Close</button>
          </div>
        </div>
      )}

      {/* Product Detail Page */}
      {selectedProductForDetail && (
        <ProductDetail
          product={selectedProductForDetail}
          onClose={() => setSelectedProductForDetail(null)}
          onAddToRFQ={(product) => {
            addToBasket(product.id);
            setSelectedProductForDetail(null);
          }}
        />
      )}

      {/* 4. TECHNICAL DETAILS SPECIFICATIONS DRAWER (DOCK SLIDE) */}
      {activeProductDrawer && (
        <div className="fixed inset-y-0 right-0 w-full max-w-lg bg-white shadow-2xl z-50 border-l border-stone-200 overflow-y-auto flex flex-col justify-between font-sans">
          
          {/* Drawer top details */}
          <div className="p-6 md:p-8 space-y-6">
            <div className="flex justify-between items-start border-b border-stone-100 pb-5">
              <div>
                <span className="font-mono text-[#E51E25] text-xs font-semibold uppercase tracking-wider block">{activeProductDrawer.code}</span>
                <h3 className="font-serif text-2xl text-stone-900 mt-1 font-medium">{activeProductDrawer.name}</h3>
                <span className="inline-block bg-[#FAF9F5] text-[10px] text-stone-400 font-mono px-2 py-0.5 rounded mt-2">{activeProductDrawer.category}</span>
              </div>
              <button 
                onClick={() => setActiveProductDrawer(null)}
                className="text-stone-400 hover:text-stone-800 p-1 bg-stone-100/60 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-stone-500 leading-relaxed">{activeProductDrawer.longDescription || activeProductDrawer.description}</p>

            {Object.keys(activeProductDrawer.specs).length > 0 && (
            <div className="space-y-3">
              <h5 className="text-xs uppercase text-stone-400 font-semibold">
                {t('technicalSpecifications')}
              </h5>
              <div className="bg-stone-50 rounded-xl text-sm overflow-hidden border border-stone-200 divide-y divide-stone-200">
                {Object.entries(activeProductDrawer.specs).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 p-3">
                    <span className="text-stone-500 shrink-0">{k}</span>
                    <span className="text-stone-800 font-medium text-right">{v}</span>
                  </div>
                ))}
              </div>
            </div>
            )}

            {activeProductDrawer.applications.length > 0 && (
            <div className="space-y-2">
              <h5 className="text-xs uppercase text-stone-400 font-semibold">{t('productApplications')}</h5>
              <ul className="text-sm text-stone-600 list-disc list-inside space-y-1">
                {activeProductDrawer.applications.map((appl, idx) => (
                  <li key={idx}>{appl}</li>
                ))}
              </ul>
            </div>
            )}
          </div>

          {/* Drawer footer details */}
          <div className="p-6 bg-stone-50 border-t border-stone-200 flex justify-between items-center">
            <div>
              {activeProductDrawer.price ? (
                <>
                  <span className="text-[9px] text-[#E51E25] uppercase font-mono block font-bold">
                    {t('directBuyOptionLabel')}
                  </span>
                  <span className="text-lg font-mono font-bold text-stone-900">{activeProductDrawer.price}</span>
                </>
              ) : (
                <span className="text-sm text-stone-500 italic">{t('rfqRequired')}</span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {activeProductDrawer.price && (
                <button 
                  onClick={() => {
                    const drawerObj = activeProductDrawer;
                    setActiveProductDrawer(null);
                    setCheckoutItem({ id: drawerObj.id, name: drawerObj.name, code: drawerObj.code, price: drawerObj.price!, type: 'catalog' });
                  }}
                  className="bg-stone-900 hover:bg-[#E51E25] text-white text-xs font-bold px-3 py-2 rounded transition-colors flex items-center gap-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5" /> {t('buyDirectNow')}
                </button>
              )}
              <button 
                onClick={() => {
                  addToBasket(activeProductDrawer.id);
                  setActiveProductDrawer(null);
                }}
                className="bg-white hover:bg-stone-200 border border-stone-300 text-stone-700 text-xs font-bold px-4 py-2 rounded transition-all"
              >
                {t('addSpecToRfq')}
              </button>
            </div>
          </div>

        </div>
      )}

      {/* 5. PROCUREMENT DIRECT PAYMENT MODAL */}
      <CheckoutModal 
        item={checkoutItem}
        onClose={() => setCheckoutItem(null)}
        onSuccess={handleCheckoutSuccess}
      />

      {/* 6. RFQ BASKET MODAL */}
      <RfqBasketModal
        isOpen={showRfqModal}
        onClose={() => setShowRfqModal(false)}
        basket={basket}
        catalogProducts={catalogProducts}
        onUpdateQty={updateBasketQty}
        onSubmit={(data) => {
          setCompanyName(data.companyName);
          setEmail(data.email);
          setNotes(data.notes);
          setCustomEngineeringSupport(data.customEngineeringSupport);
          handleSubmitRFQ(new Event('submit') as any);
        }}
        submitting={submittingRfq}
        submitSuccess={submitSuccess}
      />

      {/* 6. Page footer details */}
      <footer className="bg-[#111110] border-t border-stone-900 pt-8 sm:pt-12 pb-6 sm:pb-8 text-stone-500 text-xs text-center mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left pb-8 border-b border-stone-900/60 w-full mb-4">
          <div className="space-y-1">
            <span className="block text-[#E51E25] font-semibold text-sm">Contact</span>
            <p className="normal-case text-stone-300 text-sm"><strong className="text-stone-100">+216 23 410 815 & 26 410 815</strong></p>
          </div>
          <div className="space-y-1">
            <span className="block text-[#E51E25] font-semibold text-sm">Email</span>
            <p className="normal-case text-stone-300 text-sm"><span className="text-stone-100">contact@teh-equipments.com</span></p>
          </div>
          <div className="space-y-1">
            <span className="block text-[#E51E25] font-semibold text-sm">Location</span>
            <p className="normal-case text-stone-300 text-sm">Wed El Far, Cité La Coline, Hammamet 8050, Tunisie</p>
          </div>
        </div>
        <p>&copy; {new Date().getFullYear()} TEH Professional Tools & Equipment.</p>
      </footer>

    </div>
  );
}