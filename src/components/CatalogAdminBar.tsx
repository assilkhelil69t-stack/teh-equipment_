import React, { useState } from 'react';
import { Layers, Plus, ImagePlus } from 'lucide-react';
import { Product } from '../data/products';
import { useLanguage } from '../LanguageContext';

interface CatalogAdminBarProps {
  categories: string[];
  setCategories: React.Dispatch<React.SetStateAction<string[]>>;
  setCatalogProducts: React.Dispatch<React.SetStateAction<Product[]>>;
}

export default function CatalogAdminBar({
  categories,
  setCategories,
  setCatalogProducts
}: CatalogAdminBarProps) {
  const { t } = useLanguage();
  const [newCat, setNewCat] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodCat, setProdCat] = useState(categories[0] || '');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodImage, setProdImage] = useState('');

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCat.trim();
    if (!clean || categories.includes(clean)) return;
    setCategories([...categories, clean]);
    if (!prodCat) setProdCat(clean);
    setNewCat('');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file?.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setProdImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const name = prodName.trim();
    if (!name || !prodCat) return;

    const formattedPrice = prodPrice.trim() ? `TND${parseFloat(prodPrice).toFixed(2)}` : undefined;
    const newProduct: Product = {
      id: `prod-${Date.now()}`,
      name,
      code: `TE-${Date.now().toString().slice(-6)}`,
      category: prodCat,
      subCategory: prodCat,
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

    setCatalogProducts(prev => [newProduct, ...prev]);
    setProdName('');
    setProdDesc('');
    setProdPrice('');
    setProdImage('');
  };

  return (
    <div className="bg-[#1C1C1A] text-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[#E51E25]/30 space-y-4">
      <div className="flex items-center gap-2">
        <Layers className="w-4 h-4 text-[#E51E25]" />
        <span className="text-sm font-semibold">{t('adminQuickAdd')}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Add category */}
        <form onSubmit={handleAddCategory} className="space-y-2">
          <label className="text-xs text-stone-400 block">{t('categoriesConfig')}</label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder={t('categoryNamePlaceholder')}
              value={newCat}
              onChange={e => setNewCat(e.target.value)}
              className="flex-1 bg-stone-800 border border-stone-600 rounded-lg px-3 py-2 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:border-[#E51E25]"
            />
            <button
              type="submit"
              className="bg-[#E51E25] hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-semibold shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Add product */}
        <form onSubmit={handleAddProduct} className="space-y-2">
          <label className="text-xs text-stone-400 block">{t('addNewEquipment')}</label>
          <input
            type="text"
            required
            placeholder={t('productNamePlaceholder')}
            value={prodName}
            onChange={e => setProdName(e.target.value)}
            className="w-full bg-stone-800 border border-stone-600 rounded-lg px-3 py-2 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:border-[#E51E25]"
          />
          <select
            required
            value={prodCat}
            onChange={e => setProdCat(e.target.value)}
            className="w-full bg-stone-800 border border-stone-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E51E25]"
          >
            <option value="">{t('selectCategory')}</option>
            {categories.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <textarea
            rows={2}
            placeholder={t('productDescPlaceholder')}
            value={prodDesc}
            onChange={e => setProdDesc(e.target.value)}
            className="w-full bg-stone-800 border border-stone-600 rounded-lg px-3 py-2 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:border-[#E51E25]"
          />
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="number"
              step="0.01"
              placeholder={t('formPrice')}
              value={prodPrice}
              onChange={e => setProdPrice(e.target.value)}
              className="flex-1 bg-stone-800 border border-stone-600 rounded-lg px-3 py-2 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:border-[#E51E25]"
            />
            <label className="flex items-center justify-center gap-2 bg-stone-800 border border-dashed border-stone-600 rounded-lg px-3 py-2 text-xs text-stone-400 cursor-pointer hover:border-[#E51E25] shrink-0">
              <ImagePlus className="w-4 h-4" />
              {prodImage ? '✓' : t('productImage')}
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </label>
            <button
              type="submit"
              disabled={categories.length === 0}
              className="bg-[#E51E25] hover:bg-red-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-semibold shrink-0"
            >
              {t('addInstrumentButton')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
