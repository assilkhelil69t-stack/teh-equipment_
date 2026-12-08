import React, { useState } from 'react';
import { Layers, Plus, Trash2, FolderEdit, Check, ImagePlus, Mail, Phone, CheckCircle2, X, ShoppingBag, Tag, MessageSquare, FileText, ArrowLeft, Package } from 'lucide-react';
import { Product } from '../data/products';
import { useLanguage } from '../LanguageContext';
import ProductImage from './ProductImage';

interface AdminTabProps {
  categories: string[];
  setCategories: React.Dispatch<React.SetStateAction<string[]>>;
  catalogProducts: Product[];
  setCatalogProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  categoryImages: { [key: string]: string };
  setCategoryImages: React.Dispatch<React.SetStateAction<{ [key: string]: string }>>;
  subcategories: { [category: string]: string[] };
  setSubcategories: React.Dispatch<React.SetStateAction<{ [category: string]: string[] }>>;
  offers: any[];
  setOffers: React.Dispatch<React.SetStateAction<any[]>>;
  contactMessages?: Array<{ id: string; name: string; email: string; subject: string; message: string; submittedAt: string; read: boolean; accountName?: string }>;
  onToggleMessageRead?: (id: string) => void;
  onDeleteMessage?: (id: string) => void;
  quotes?: any[];
  onDeleteQuote?: (id: string) => void;
  onUpdateQuoteStatus?: (id: string, status: string) => Promise<void>;
}

type AdminSection = 'categories' | 'category-detail' | 'products' | 'offers' | 'messages' | 'quotes';

export default function AdminTab({
  categories,
  setCategories,
  catalogProducts,
  setCatalogProducts,
  categoryImages,
  setCategoryImages,
  subcategories,
  setSubcategories,
  offers,
  setOffers,
  contactMessages = [],
  onToggleMessageRead,
  onDeleteMessage,
  quotes = [],
  onDeleteQuote,
  onUpdateQuoteStatus
}: AdminTabProps) {
  const { language, t } = useLanguage();

  const [activeSection, setActiveSection] = useState<AdminSection>('categories');
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>('');

  // Category form states
  const [newCat, setNewCat] = useState('');
  const [newCatImage, setNewCatImage] = useState('');
  const [editCatIdx, setEditCatIdx] = useState<number | null>(null);
  const [editCatText, setEditCatText] = useState('');
  const [editCatImage, setEditCatImage] = useState('');
  
  // Subcategory states
  const [newSubcat, setNewSubcat] = useState('');
  const [newSubcatCategory, setNewSubcatCategory] = useState('');
  
  // Offer states
  const [newOfferProduct, setNewOfferProduct] = useState('');
  const [newOfferDiscount, setNewOfferDiscount] = useState('20');

  // Product form states
  const [prodName, setProdName] = useState('');
  const [prodCat, setProdCat] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodImage, setProdImage] = useState('');

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCat.trim();
    if (!clean) return;
    if (categories.includes(clean)) {
      alert(t('categoryExists'));
      return;
    }
    
    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: clean, image: newCatImage || null })
      });
      
      if (response.ok) {
        const data = await response.json();
        const categoryNames = data.categories.map((cat: any) => cat.name);
        setCategories(categoryNames);
        
        const imagesMap: { [key: string]: string } = {};
        data.categories.forEach((cat: any) => {
          if (cat.image) {
            imagesMap[cat.name] = cat.image;
          }
        });
        setCategoryImages(imagesMap);
        
        if (!prodCat) setProdCat(clean);
        setNewCat('');
        setNewCatImage('');
      } else {
        alert('Failed to create category');
      }
    } catch (error) {
      console.error('Error creating category:', error);
      alert('Failed to create category');
    }
  };

  const handleUpdateCategory = async (index: number) => {
    const originalName = categories[index];
    const newName = editCatText.trim();
    if (!newName) return;
    if (categories.includes(newName) && newName !== originalName) {
      alert(t('categoryNameTaken'));
      return;
    }
    
    try {
      const response = await fetch(`/api/categories/${originalName}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newName, image: editCatImage || categoryImages[originalName] || null })
      });
      
      if (response.ok) {
        const data = await response.json();
        const categoryNames = data.categories.map((cat: any) => cat.name);
        setCategories(categoryNames);
        
        const imagesMap: { [key: string]: string } = {};
        data.categories.forEach((cat: any) => {
          if (cat.image) {
            imagesMap[cat.name] = cat.image;
          }
        });
        setCategoryImages(imagesMap);
        
        setCatalogProducts(prev =>
          prev.map(p => (p.category === originalName ? { ...p, category: newName } : p))
        );
        setEditCatIdx(null);
        setEditCatText('');
        setEditCatImage('');
      } else {
        alert('Failed to update category');
      }
    } catch (error) {
      console.error('Error updating category:', error);
      alert('Failed to update category');
    }
  };

  const handleDeleteCategory = async (catName: string) => {
    if (!window.confirm(t('confirmDeleteCategory').replace('{name}', catName))) return;
    
    const prevCategories = [...categories];
    const prevProducts = [...catalogProducts];
    
    setCategories(categories.filter(c => c !== catName));
    setCatalogProducts(prev =>
      prev.map(p =>
        p.category === catName ? { ...p, category: t('divers') } : p
      )
    );
    
    try {
      const response = await fetch(`/api/categories/${catName}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        setCategories(prevCategories);
        setCatalogProducts(prevProducts);
        alert('Failed to delete category');
      }
    } catch (error) {
      setCategories(prevCategories);
      setCatalogProducts(prevProducts);
      alert('Failed to delete category');
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert(t('imageOnly'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setProdImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleCategoryImageUpload = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert(t('imageOnly'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setter(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleAddSubcategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSubcat.trim();
    if (!clean) return;
    if (!newSubcatCategory) {
      alert('Please select a category');
      return;
    }
    
    const existingSubcats = subcategories[newSubcatCategory] || [];
    if (existingSubcats.includes(clean)) {
      alert('Subcategory already exists');
      return;
    }
    
    try {
      const response = await fetch('/api/subcategories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: clean, categoryName: newSubcatCategory })
      });
      
      if (response.ok) {
        const data = await response.json();
        const subcategoriesMap: { [category: string]: string[] } = {};
        data.subcategories.forEach((sub: any) => {
          if (!subcategoriesMap[sub.category_name]) {
            subcategoriesMap[sub.category_name] = [];
          }
          subcategoriesMap[sub.category_name].push(sub.name);
        });
        setSubcategories(subcategoriesMap);
        setNewSubcat('');
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Failed to add subcategory');
      }
    } catch (error) {
      console.error('Error adding subcategory:', error);
      alert('Failed to add subcategory');
    }
  };

  const handleDeleteSubcategory = async (categoryName: string, subcatName: string) => {
    if (!window.confirm(`Delete subcategory "${subcatName}"?`)) return;
    
    try {
      const allSubcats = await fetch('/api/subcategories').then(r => r.json());
      const subcatToDelete = allSubcats.subcategories.find((s: any) => s.category_name === categoryName && s.name === subcatName);
      
      if (subcatToDelete) {
        const response = await fetch(`/api/subcategories/${subcatToDelete.id}`, {
          method: 'DELETE'
        });
        
        if (response.ok) {
          const data = await response.json();
          const subcategoriesMap: { [category: string]: string[] } = {};
          data.subcategories.forEach((sub: any) => {
            if (!subcategoriesMap[sub.category_name]) {
              subcategoriesMap[sub.category_name] = [];
            }
            subcategoriesMap[sub.category_name].push(sub.name);
          });
          setSubcategories(subcategoriesMap);
        } else {
          alert('Failed to delete subcategory');
        }
      }
    } catch (error) {
      console.error('Error deleting subcategory:', error);
      alert('Failed to delete subcategory');
    }
  };

  const handleAddOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOfferProduct) {
      alert('Please select a product');
      return;
    }
    if (offers.some(offer => String(offer.product_id ?? offer.productId) === String(newOfferProduct))) {
      alert('This product already has an active offer. Remove the existing offer first.');
      return;
    }
    const discount = Number(newOfferDiscount);
    if (!Number.isInteger(discount) || discount < 1 || discount > 99) {
      alert('Discount must be a whole number between 1 and 99.');
      return;
    }
    
    try {
      const response = await fetch('/api/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          productId: newOfferProduct, 
          discountPercentage: discount 
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        setOffers(data.offers);
        setNewOfferProduct('');
        setNewOfferDiscount('20');
      } else {
        alert('Failed to add offer');
      }
    } catch (error) {
      console.error('Error adding offer:', error);
      alert('Failed to add offer');
    }
  };

  const handleDeleteOffer = async (offerId: number) => {
    if (!window.confirm('Delete this offer?')) return;
    
    try {
      const response = await fetch(`/api/offers/${offerId}`, {
        method: 'DELETE'
      });
      
      if (response.ok) {
        const data = await response.json();
        setOffers(data.offers);
      } else {
        alert('Failed to delete offer');
      }
    } catch (error) {
      console.error('Error deleting offer:', error);
      alert('Failed to delete offer');
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = prodName.trim();
    if (!name) return;
    if (!prodCat) return;

    const formattedPrice = prodPrice.trim() ? `TND${parseFloat(prodPrice).toFixed(2)}` : undefined;
    const newProduct: Product = {
      id: `prod-${Date.now()}`,
      name,
      code: `TE-${Date.now().toString().slice(-6)}`,
      category: prodCat,
      subCategory: '',
      description: prodDesc.trim() || name,
      longDescription: prodDesc.trim() || name,
      image: prodImage,
      price: formattedPrice,
      specs: {},
      features: [],
      applications: [],
      certifications: [],
      warranty: ''
    };

    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProduct)
      });

      if (response.ok) {
        setProdName('');
        setProdDesc('');
        setProdPrice('');
        setProdImage('');
      } else {
        console.log('API returned error');
      }
    } catch (error) {
      console.log('API call failed:', error);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm(t('confirmDeleteProduct'))) return;
    
    const prevProducts = [...catalogProducts];
    setCatalogProducts(prev => prev.filter(p => p.id !== id));
    
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        setCatalogProducts(prevProducts);
        alert('Failed to delete product');
      }
    } catch (error) {
      setCatalogProducts(prevProducts);
      alert('Failed to delete product');
    }
  };

  const handleUpdatePrice = (prodId: string, priceText: string) => {
    let finalPrice: string | undefined;
    if (priceText.trim()) {
      const cleanNum = parseFloat(priceText.replace(/[^0-9.]/g, ''));
      if (!isNaN(cleanNum)) finalPrice = `TND${cleanNum.toFixed(2)}`;
    }
    setCatalogProducts(prev => prev.map(p => (p.id === prodId ? { ...p, price: finalPrice } : p)));
  };

  const openCategoryDetail = (catName: string) => {
    setSelectedCategoryName(catName);
    setActiveSection('category-detail');
  };

  const sidebarItems: { id: AdminSection; label: string; icon: React.ReactNode }[] = [
    { id: 'categories', label: 'Categories', icon: <Layers className="w-4 h-4" /> },
    { id: 'products', label: 'Products', icon: <Package className="w-4 h-4" /> },
    { id: 'offers', label: 'Offers', icon: <Tag className="w-4 h-4" /> },
    { id: 'messages', label: 'Messages', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'quotes', label: 'Quotes', icon: <FileText className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 sm:mt-8 animate-fade-in pb-16">
      {/* Header */}
      <div className="bg-[#1C1C1A] text-white rounded-2xl sm:rounded-3xl p-6 sm:p-10 border-b-2 border-[#E51E25]/30 mb-6">
        <h2 className="font-serif text-2xl sm:text-3xl font-light">{t('adminPortalTitle')}</h2>
        <p className="text-stone-300 text-sm mt-2 max-w-xl">{t('adminPortalDesc')}</p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar Navigation */}
        <div className="w-48 shrink-0 hidden md:block">
          <div className="bg-white rounded-2xl border border-stone-200 p-2 shadow-sm sticky top-24">
            {sidebarItems.map(item => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all mb-0.5 ${
                  activeSection === item.id
                    ? 'bg-[#E51E25] text-white'
                    : 'text-stone-600 hover:bg-stone-50'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Tab Navigation */}
        <div className="md:hidden w-full mb-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-1.5 shadow-sm flex gap-1 overflow-x-auto">
            {sidebarItems.map(item => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  activeSection === item.id
                    ? 'bg-[#E51E25] text-white'
                    : 'text-stone-600 hover:bg-stone-50'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* ==================== CATEGORIES SECTION ==================== */}
          {activeSection === 'categories' && (
            <div className="space-y-6">
              {/* Add Category Form */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 p-5 sm:p-8 shadow-sm space-y-5">
                <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                  <Layers className="w-5 h-5 text-[#E51E25]" />
                  <h3 className="font-serif text-lg text-stone-900">{t('categoriesConfig')}</h3>
                </div>

                <form onSubmit={handleAddCategory} className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      required
                      placeholder={t('categoryNamePlaceholder')}
                      value={newCat}
                      onChange={e => setNewCat(e.target.value)}
                      className="flex-1 bg-stone-50 text-sm border border-stone-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#E51E25]"
                    />
                    <button
                      type="submit"
                      className="bg-stone-900 hover:bg-[#E51E25] text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-1"
                    >
                      <Plus className="w-4 h-4" /> {t('addNewCategory')}
                    </button>
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer bg-stone-50 border border-dashed border-stone-300 rounded-lg p-3 hover:border-[#E51E25] transition-colors">
                    {newCatImage ? (
                      <img src={newCatImage} alt="" className="w-12 h-12 object-cover rounded-lg" />
                    ) : (
                      <div className="w-12 h-12 bg-stone-100 rounded-lg flex items-center justify-center text-stone-400">
                        <ImagePlus className="w-5 h-5" />
                      </div>
                    )}
                    <span className="text-sm text-stone-500">Category Image (optional)</span>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleCategoryImageUpload(e, setNewCatImage)} />
                  </label>
                </form>
              </div>

              {/* Category Cards Grid */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 p-5 sm:p-8 shadow-sm">
                <h3 className="font-serif text-lg text-stone-900 mb-5">All Categories</h3>
                {categories.length === 0 ? (
                  <p className="text-sm text-stone-400 italic">{t('noCategoriesYet')}</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categories.map((cat, idx) => {
                      const catProducts = catalogProducts.filter(p => p.category === cat);
                      const catSubcategories = subcategories[cat] || [];
                      
                      return (
                        <div key={cat} className="bg-stone-50 rounded-xl border border-stone-200 overflow-hidden hover:shadow-md transition-shadow group">
                          {/* Clickable card that navigates to category detail */}
                          <button
                            onClick={() => openCategoryDetail(cat)}
                            className="w-full text-left"
                          >
                            <div className="h-32 bg-gradient-to-br from-stone-200 to-stone-300 flex items-center justify-center overflow-hidden">
                              {categoryImages[cat] ? (
                                <img src={categoryImages[cat]} alt={cat} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                              ) : (
                                <Layers className="w-10 h-10 text-stone-400" />
                              )}
                            </div>
                            <div className="p-4">
                              <h4 className="font-serif font-semibold text-stone-900 group-hover:text-[#E51E25] transition-colors">{cat}</h4>
                              <div className="flex items-center gap-3 mt-1 text-xs text-stone-500">
                                <span>{catProducts.length} products</span>
                                {catSubcategories.length > 0 && (
                                  <span>{catSubcategories.length} subcategories</span>
                                )}
                              </div>
                            </div>
                          </button>
                          {/* Actions */}
                          <div className="px-4 pb-4 flex items-center gap-2 border-t border-stone-200 pt-3">
                            <button
                              onClick={() => {
                                setEditCatIdx(idx);
                                setEditCatText(cat);
                                setEditCatImage('');
                              }}
                              className="text-xs text-stone-500 hover:text-[#E51E25] flex items-center gap-1 px-2 py-1 rounded hover:bg-white transition-all"
                            >
                              <FolderEdit className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteCategory(cat)}
                              className="text-xs text-stone-500 hover:text-red-600 flex items-center gap-1 px-2 py-1 rounded hover:bg-white transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Subcategory Management */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 p-5 sm:p-8 shadow-sm">
                <h3 className="font-serif text-lg text-stone-900 mb-4">Subcategories</h3>
                <form onSubmit={handleAddSubcategory} className="space-y-2 mb-4">
                  <select
                    value={newSubcatCategory}
                    onChange={e => setNewSubcatCategory(e.target.value)}
                    className="w-full bg-stone-50 text-sm border border-stone-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#E51E25]"
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Subcategory name"
                      value={newSubcat}
                      onChange={e => setNewSubcat(e.target.value)}
                      className="flex-1 bg-stone-50 text-sm border border-stone-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#E51E25]"
                    />
                    <button
                      type="submit"
                      className="bg-[#E51E25] hover:bg-stone-900 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                    >
                      Add
                    </button>
                  </div>
                </form>
                
                <div className="space-y-3">
                  {Object.keys(subcategories).length > 0 ? (
                    Object.entries(subcategories).map(([categoryName, subcats]) => (
                      <div key={categoryName} className="bg-stone-50 rounded-lg p-3">
                        <p className="text-xs font-semibold text-stone-900 mb-2">{categoryName}</p>
                        {subcats.length > 0 ? (
                          <div className="space-y-1">
                            {subcats.map(sub => (
                              <div key={sub} className="flex items-center justify-between p-2 bg-white rounded border border-stone-200">
                                <span className="text-xs text-stone-700">{sub}</span>
                                <button
                                  onClick={() => handleDeleteSubcategory(categoryName, sub)}
                                  className="text-stone-400 hover:text-red-600 p-1"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-stone-400 italic">No subcategories yet</p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-stone-400 italic">No subcategories created yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== CATEGORY DETAIL SECTION ==================== */}
          {activeSection === 'category-detail' && selectedCategoryName && (
            <div className="space-y-6">
              <button
                onClick={() => setActiveSection('categories')}
                className="flex items-center gap-2 text-sm text-stone-500 hover:text-[#E51E25] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Categories
              </button>

              <div className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 p-5 sm:p-8 shadow-sm">
                <div className="flex items-center gap-4 mb-6">
                  {categoryImages[selectedCategoryName] && (
                    <img src={categoryImages[selectedCategoryName]} alt={selectedCategoryName} className="w-16 h-16 object-cover rounded-xl" />
                  )}
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-stone-900">{selectedCategoryName}</h2>
                    <p className="text-sm text-stone-500">
                      {catalogProducts.filter(p => p.category === selectedCategoryName).length} products
                      {(subcategories[selectedCategoryName] || []).length > 0 && ` · ${subcategories[selectedCategoryName].length} subcategories`}
                    </p>
                  </div>
                </div>

                {/* Subcategories for this category */}
                {subcategories[selectedCategoryName] && subcategories[selectedCategoryName].length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-sm font-semibold text-stone-700 mb-2">Subcategories</h3>
                    <div className="flex flex-wrap gap-2">
                      {subcategories[selectedCategoryName].map(sub => (
                        <span key={sub} className="bg-stone-100 text-stone-700 text-xs px-3 py-1 rounded-full border border-stone-200">
                          {sub}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Products in this category */}
                <h3 className="font-serif text-lg text-stone-900 mb-4">Products</h3>
                {catalogProducts.filter(p => p.category === selectedCategoryName).length === 0 ? (
                  <p className="text-sm text-stone-400 italic">No products in this category yet.</p>
                ) : (
                  <div className="overflow-x-auto border border-stone-200 rounded-xl">
                    <table className="w-full text-left text-sm min-w-[500px]">
                      <thead>
                        <tr className="bg-stone-50 text-xs text-stone-500 uppercase border-b border-stone-200">
                          <th className="p-3">{t('productImage')}</th>
                          <th className="p-3">{t('formEquipmentName')}</th>
                          <th className="p-3">{t('formPrice')}</th>
                          <th className="p-3 text-right">{t('actions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {catalogProducts
                          .filter(p => p.category === selectedCategoryName)
                          .map(p => (
                            <tr key={p.id} className="hover:bg-stone-50/50">
                              <td className="p-3">
                                <ProductImage id={p.id} image={p.image} className="w-10 h-10" />
                              </td>
                              <td className="p-3 font-medium text-stone-800">{p.name}</td>
                              <td className="p-3">
                                <input
                                  type="text"
                                  placeholder="RFQ"
                                  defaultValue={p.price ? p.price.replace(/[^0-9.]/g, '') : ''}
                                  onBlur={e => handleUpdatePrice(p.id, e.target.value)}
                                  className="w-24 bg-stone-50 border border-stone-300 rounded px-2 py-1 text-right text-sm focus:outline-none focus:border-[#E51E25]"
                                />
                              </td>
                              <td className="p-3 text-right">
                                <button
                                  onClick={() => handleDeleteProduct(p.id)}
                                  className="text-stone-400 hover:text-red-600 p-1"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== PRODUCTS SECTION ==================== */}
          {activeSection === 'products' && (
            <div className="space-y-6">
              {/* Add Product */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 p-5 sm:p-8 shadow-sm space-y-5">
                <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                  <Plus className="w-5 h-5 text-[#E51E25]" />
                  <h3 className="font-serif text-lg text-stone-900">{t('addNewEquipment')}</h3>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-stone-500 font-medium block mb-1">{t('formEquipmentName')} *</label>
                    <input
                      type="text"
                      required
                      placeholder={t('productNamePlaceholder')}
                      value={prodName}
                      onChange={e => setProdName(e.target.value)}
                      className="w-full bg-stone-50 text-sm border border-stone-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#E51E25]"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-stone-500 font-medium block mb-1">{t('formSubCategory')} *</label>
                    <select
                      required
                      value={prodCat}
                      onChange={e => setProdCat(e.target.value)}
                      className="w-full bg-stone-50 text-sm border border-stone-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#E51E25]"
                    >
                      <option value="">{t('selectCategory')}</option>
                      {categories.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-stone-500 font-medium block mb-1">{t('formDescription')}</label>
                    <textarea
                      rows={2}
                      placeholder={t('productDescPlaceholder')}
                      value={prodDesc}
                      onChange={e => setProdDesc(e.target.value)}
                      className="w-full bg-stone-50 text-sm border border-stone-300 rounded-lg p-3 focus:outline-none focus:ring-1 focus:ring-[#E51E25]"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-stone-500 font-medium block mb-1">{t('formPrice')}</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="149.00"
                      value={prodPrice}
                      onChange={e => setProdPrice(e.target.value)}
                      className="w-full bg-stone-50 text-sm border border-stone-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#E51E25]"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-stone-500 font-medium block mb-1">{t('productImage')}</label>
                    <label className="flex items-center gap-3 cursor-pointer bg-stone-50 border border-dashed border-stone-300 rounded-lg p-4 hover:border-[#E51E25] transition-colors">
                      {prodImage ? (
                        <img src={prodImage} alt="" className="w-16 h-16 object-cover rounded-lg" />
                      ) : (
                        <div className="w-16 h-16 bg-stone-100 rounded-lg flex items-center justify-center text-stone-400">
                          <ImagePlus className="w-6 h-6" />
                        </div>
                      )}
                      <span className="text-sm text-stone-500">{t('clickToUploadImage')}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      handleAddProduct(e as any);
                    }}
                    className="w-full bg-stone-900 hover:bg-[#E51E25] text-white py-3 rounded-lg text-sm font-semibold transition-colors"
                  >
                    {t('addInstrumentButton')}
                  </button>
                </div>
              </div>

              {/* Product list */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 p-5 sm:p-8 shadow-sm space-y-4">
                <h3 className="font-serif text-lg text-stone-900">{t('catalogMastery')}</h3>
                {catalogProducts.length === 0 ? (
                  <p className="text-sm text-stone-400 italic">{t('noProductsYet')}</p>
                ) : (
                  <div className="overflow-x-auto border border-stone-200 rounded-xl">
                    <table className="w-full text-left text-sm min-w-[500px]">
                      <thead>
                        <tr className="bg-stone-50 text-xs text-stone-500 uppercase border-b border-stone-200">
                          <th className="p-3">{t('productImage')}</th>
                          <th className="p-3">{t('formEquipmentName')}</th>
                          <th className="p-3">{t('formSubCategory')}</th>
                          <th className="p-3">{t('formPrice')}</th>
                          <th className="p-3 text-right">{t('actions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {catalogProducts.map(p => (
                          <tr key={p.id} className="hover:bg-stone-50/50">
                            <td className="p-3">
                              <ProductImage id={p.id} image={p.image} className="w-10 h-10" />
                            </td>
                            <td className="p-3 font-medium text-stone-800">{p.name}</td>
                            <td className="p-3 text-stone-500">{p.category}</td>
                            <td className="p-3">
                              <input
                                type="text"
                                placeholder="RFQ"
                                defaultValue={p.price ? p.price.replace(/[^0-9.]/g, '') : ''}
                                onBlur={e => handleUpdatePrice(p.id, e.target.value)}
                                className="w-24 bg-stone-50 border border-stone-300 rounded px-2 py-1 text-right text-sm focus:outline-none focus:border-[#E51E25]"
                              />
                            </td>
                            <td className="p-3 text-right">
                              <button
                                onClick={() => handleDeleteProduct(p.id)}
                                className="text-stone-400 hover:text-red-600 p-1"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== OFFERS SECTION ==================== */}
          {activeSection === 'offers' && (
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 p-5 sm:p-8 shadow-sm space-y-5">
              <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                <Tag className="w-5 h-5 text-[#E51E25]" />
                <h3 className="font-serif text-lg text-stone-900">Offers Management</h3>
              </div>

              <form onSubmit={handleAddOffer} className="space-y-4">
                <div>
                  <label className="text-xs text-stone-500 font-medium block mb-1">Select Product</label>
                  <select
                    value={newOfferProduct}
                    onChange={e => setNewOfferProduct(e.target.value)}
                    className="w-full bg-stone-50 text-sm border border-stone-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#E51E25]"
                  >
                    <option value="">Select a product</option>
                    {catalogProducts.map(prod => (
                      <option key={prod.id} value={prod.id}>{prod.name} - {prod.price}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-stone-500 font-medium block mb-1">Discount Percentage (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={newOfferDiscount}
                    onChange={e => setNewOfferDiscount(e.target.value)}
                    className="w-full bg-stone-50 text-sm border border-stone-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#E51E25]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!newOfferProduct}
                  className="w-full bg-[#E51E25] hover:bg-stone-900 disabled:opacity-50 text-white py-3 rounded-lg text-sm font-semibold transition-colors"
                >
                  Create Offer
                </button>
              </form>

              <div className="border-t border-stone-200 pt-4">
                <h4 className="font-serif text-sm font-medium text-stone-900 mb-3">Active Offers</h4>
                {offers.length === 0 ? (
                  <p className="text-sm text-stone-400 italic">No active offers</p>
                ) : (
                  <div className="space-y-2">
                    {offers.map(offer => (
                      <div key={offer.id} className="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-100">
                        <div className="flex items-center gap-3">
                          {offer.image && (
                            <img src={offer.image} alt="" className="w-10 h-10 object-cover rounded-lg" />
                          )}
                          <div>
                            <p className="text-sm font-medium text-stone-800">{offer.name}</p>
                            <p className="text-xs text-[#E51E25] font-semibold">{offer.discount_percentage}% OFF</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteOffer(offer.id)}
                          className="text-stone-400 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== MESSAGES SECTION ==================== */}
          {activeSection === 'messages' && (
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 p-5 sm:p-8 shadow-sm space-y-5">
              <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                <Mail className="w-5 h-5 text-[#E51E25]" />
                <h3 className="font-serif text-lg text-stone-900">{t('contactMessages')}</h3>
              </div>

              {contactMessages.length === 0 ? (
                <p className="text-sm text-stone-400 italic">{t('noContactMessages')}</p>
              ) : (
                <div className="space-y-3">
                  {contactMessages.map((msg) => (
                    <div key={msg.id} className={`rounded-xl p-4 border space-y-2 ${msg.read ? 'bg-stone-100 border-stone-200' : 'bg-white border-[#E51E25]/30 shadow-sm'}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-sm text-stone-900">{msg.name}</span>
                            <span className="text-xs text-stone-500">{msg.email}</span>
                            {msg.accountName && (
                              <span className="bg-stone-200 text-stone-700 text-[9px] font-mono font-bold px-2 py-0.5 rounded">
                                {t('account')}{msg.accountName}
                              </span>
                            )}
                            {!msg.read && (
                              <span className="bg-[#E51E25] text-white text-[9px] font-mono font-bold px-2 py-0.5 rounded">
                                {t('new')}
                              </span>
                            )}
                          </div>
                          <p className="font-medium text-sm text-[#E51E25]">{msg.subject}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onToggleMessageRead && onToggleMessageRead(msg.id)}
                            className={`p-1.5 rounded-lg transition-colors ${msg.read ? 'bg-stone-200 text-stone-600 hover:bg-stone-300' : 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'}`}
                            title={msg.read ? t('markAsUnread') : t('markAsRead')}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeleteMessage && onDeleteMessage(msg.id)}
                            className="p-1.5 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
                            title={t('delete')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-start justify-between gap-4">
                        <p className="text-sm text-stone-700 leading-relaxed flex-1">{msg.message}</p>
                        <span className="text-[10px] text-stone-400 whitespace-nowrap">
                          {new Date(msg.submittedAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== QUOTES (Demandes de devis) SECTION ==================== */}
          {activeSection === 'quotes' && (
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 p-5 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-[#E51E25]/10 rounded-xl">
                    <FileText className="w-5 h-5 text-[#E51E25]" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg text-stone-900">{t('clientRfqInquiries')}</h3>
                    <p className="text-xs text-stone-400 mt-0.5">{quotes.length} demande(s) de devis</p>
                  </div>
                </div>
              </div>

              {quotes.length === 0 ? (
                <div className="text-center py-16 bg-stone-50 rounded-2xl border border-dashed border-stone-200">
                  <FileText className="w-10 h-10 text-stone-300 mx-auto" />
                  <p className="text-sm text-stone-400 mt-3 font-medium">{t('noQuotableLog')}</p>
                  <p className="text-xs text-stone-300 mt-1">Les demandes apparaîtront ici après soumission</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {quotes.map((quote) => (
                    <div key={quote.id} className="group border border-stone-200 rounded-xl p-5 bg-white hover:border-[#E51E25]/20 hover:shadow-md transition-all card-lift">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="text-base font-semibold text-stone-900 truncate">{quote.companyName}</h4>
                            <span className="text-[10px] font-mono text-stone-400 bg-stone-100 px-2 py-0.5 rounded-full">{quote.id}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                            <span className="flex items-center gap-1">
                              <span className="w-1 h-1 bg-[#E51E25] rounded-full"></span>
                              {quote.contactPerson}
                            </span>
                            <span className="text-stone-300">|</span>
                            <span>{quote.email}</span>
                            {quote.phone && quote.phone !== 'Not Provided' && (
                              <>
                                <span className="text-stone-300">|</span>
                                <span>{quote.phone}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {onUpdateQuoteStatus ? (
                            <select
                              aria-label={`Update RFQ ${quote.id} status`}
                              value={quote.status}
                              onChange={event => void onUpdateQuoteStatus(quote.id, event.target.value)}
                              className="max-w-48 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-stone-700"
                            >
                              {['Received', 'Under review', 'Proposal sent', 'Approved', 'In progress', 'Fulfilled', 'Declined'].map(status => <option key={status} value={status}>{status}</option>)}
                            </select>
                          ) : <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full tracking-wide ${
                            quote.status === 'Dispatched (Courier Tracked)' 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : quote.status === 'Formal Proposal Sent'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {quote.status}
                          </span>
                          }
                          {onDeleteQuote && (
                            <button
                              onClick={() => {
                                if (window.confirm(t('deleteThisMessage'))) {
                                  onDeleteQuote(quote.id);
                                }
                              }}
                              className="opacity-0 group-hover:opacity-100 text-stone-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-all"
                              title="Supprimer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Items */}
                      {quote.items && quote.items.length > 0 && (
                        <div className="mt-4 bg-stone-50 rounded-xl p-4 border border-stone-100">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-2">Articles demandés</p>
                          <div className="space-y-2">
                            {quote.items.map((item: any, idx: number) => (
                              <div key={idx} className="flex items-center justify-between text-sm">
                                <div className="flex-1 min-w-0">
                                  <span className="text-stone-700 truncate block">{item.productName}</span>
                                  <span className="text-[10px] text-stone-400 font-mono">{item.productCode}</span>
                                </div>
                                <span className="font-semibold text-stone-900 ml-4 shrink-0">x{item.quantity}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Footer */}
                      <div className="mt-4 pt-4 border-t border-stone-100 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <p className="text-xs text-stone-500">
                            <span className="text-stone-400">📅</span> {new Date(quote.submittedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </p>
                          {quote.projectType && (
                            <span className="text-[10px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">{quote.projectType}</span>
                          )}
                        </div>
                        {quote.estimatedPricingRange && (
                          <p className="text-sm font-bold text-[#E51E25]">
                            {quote.estimatedPricingRange.replace(/£/g, '').trim()} TND
                          </p>
                        )}
                      </div>

                      {/* Notes */}
                      {quote.notes && (
                        <div className="mt-3 pt-3 border-t border-stone-50">
                          <p className="text-xs text-stone-500 leading-relaxed">
                            <span className="font-medium text-stone-600">Notes :</span> {quote.notes}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}