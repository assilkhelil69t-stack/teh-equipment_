import React, { memo } from 'react';
import { CreditCard, ShoppingCart, Eye, Package } from 'lucide-react';
import { Product } from '../data/products';
import ProductImage from './ProductImage';
import { CheckoutItem } from '../types';
import { useLanguage } from '../LanguageContext';

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product) => void;
  onBuyItem: (item: CheckoutItem) => void;
  onAddToBasket: (id: string) => void;
  onShowSpecs: (product: Product) => void;
}

const ProductCard = memo(function ProductCard({ product, onViewDetails, onBuyItem, onAddToBasket, onShowSpecs }: ProductCardProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 group border border-stone-100 flex flex-col h-full">
      {/* Product image with gradient overlay */}
      <div className="relative aspect-square bg-gradient-to-br from-stone-50 via-stone-100 to-stone-200 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <div className="absolute inset-0 flex items-center justify-center">
          <ProductImage id={product.id} image={product.image} className="w-[95%] h-[95%] object-contain" color="#E51E25" />
        </div>
        {/* Category badge */}
        <div className="absolute top-4 left-4">
          <span className="bg-white/90 backdrop-blur-sm text-stone-700 text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-full shadow-md">
            {product.category}
          </span>
        </div>
        {/* Quick actions overlay */}
        <div className="absolute top-4 right-4 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-x-4 group-hover:translate-x-0">
          <button
            onClick={() => onShowSpecs(product)}
            className="bg-white/90 backdrop-blur-sm p-2.5 rounded-full shadow-lg hover:bg-[#E51E25] hover:text-white transition-all"
            title={t('specs')}
          >
            <Package className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Info section */}
      <div className="p-6 sm:p-8 space-y-5 flex flex-col flex-1">
        {/* Product name */}
        <div>
          <h3 className="font-sans text-xl sm:text-2xl font-bold text-stone-900 leading-snug line-clamp-2 min-h-[3.5rem]">
            {product.name}
          </h3>
        </div>

        {/* Price */}
        <div className="flex items-baseline gap-2">
          {product.price ? (
            <div className="flex items-baseline gap-1">
              <span className="text-3xl sm:text-4xl font-extrabold text-[#E51E25]">{product.price}</span>
              <span className="text-sm text-stone-500">TND</span>
            </div>
          ) : (
            <span className="text-base font-semibold text-stone-500 italic bg-stone-100 px-3 py-1 rounded-full">
              {t('rfqOnly')}
            </span>
          )}
        </div>

        {/* Action buttons */}
        <div className="space-y-3 mt-auto">
          <div className="flex gap-3">
            <button
              onClick={() => onViewDetails(product)}
              className="flex-1 bg-gradient-to-r from-[#E51E25] to-[#c41a20] hover:from-stone-900 hover:to-stone-800 text-white text-base sm:text-lg font-bold py-4 px-6 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              <Eye className="w-5 h-5" />
              {t('viewDetails')}
            </button>
            {product.price && (
              <button
                onClick={() => onBuyItem({ id: product.id, name: product.name, code: product.code, price: product.price!, type: 'catalog' })}
                className="bg-stone-900 hover:bg-[#E51E25] text-white text-base sm:text-lg font-bold py-4 px-5 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl"
                title={t('buy')}
              >
                <CreditCard className="w-5 h-5" />
              </button>
            )}
          </div>
          <button
            onClick={() => onAddToBasket(product.id)}
            className="w-full bg-stone-50 hover:bg-stone-100 text-stone-700 text-base sm:text-lg font-semibold py-3.5 px-6 rounded-xl border-2 border-stone-200 hover:border-[#E51E25] transition-all duration-300 flex items-center justify-center gap-2"
          >
            <ShoppingCart className="w-5 h-5" />
            {t('addToRfqBasket')}
          </button>
        </div>
      </div>
    </div>
  );
});

export default ProductCard;