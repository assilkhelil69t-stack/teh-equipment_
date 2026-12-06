import React from 'react';
import { ArrowLeft, ShoppingCart, FileText, Shield, CheckCircle2, X } from 'lucide-react';
import { Product } from '../data/products';
import { useLanguage } from '../LanguageContext';

interface ProductDetailProps {
  product: Product;
  onClose: () => void;
  onAddToRFQ: (product: Product) => void;
}

export default function ProductDetail({ product, onClose, onAddToRFQ }: ProductDetailProps) {
  const { language, t } = useLanguage();

  const specs = typeof product.specs === 'string' ? JSON.parse(product.specs) : product.specs;
  const features = typeof product.features === 'string' ? JSON.parse(product.features) : product.features;
  const applications = typeof product.applications === 'string' ? JSON.parse(product.applications) : product.applications;
  const certifications = typeof product.certifications === 'string' ? JSON.parse(product.certifications) : product.certifications;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 overflow-y-auto">
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-stone-200 p-4 flex items-center justify-between z-10">
            <button
              onClick={onClose}
              className="flex items-center gap-2 text-stone-600 hover:text-stone-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">{t('backToCatalog')}</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-stone-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Product Image */}
              <div className="aspect-square bg-gradient-to-br from-stone-100 to-stone-200 rounded-2xl flex items-center justify-center overflow-hidden">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-6xl">🔧</div>
                )}
              </div>

              {/* Product Info */}
              <div className="space-y-6">
                <div>
                  <p className="text-sm text-stone-500 font-mono mb-1">{product.code}</p>
                  <h1 className="font-serif text-3xl font-bold text-stone-900 mb-2">{product.name}</h1>
                  <p className="text-stone-600">{product.description}</p>
                </div>

                {product.price && (
                  <div className="bg-[#FAF9F5] rounded-xl p-4">
                    <p className="text-sm text-stone-500 mb-1">Price</p>
                    <p className="text-3xl font-bold text-[#E51E25]">{product.price}</p>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={() => onAddToRFQ(product)}
                    className="flex-1 bg-[#E51E25] hover:bg-stone-900 text-white py-3 px-6 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    <FileText className="w-5 h-5" />
                    Add to RFQ
                  </button>
                </div>

                {/* Specifications */}
                {specs && Object.keys(specs).length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg font-semibold text-stone-900 flex items-center gap-2">
                      <Shield className="w-5 h-5 text-[#E51E25]" />
                      Specifications
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(specs).map(([key, value]) => (
                        <div key={key} className="bg-stone-50 rounded-lg p-3">
                          <p className="text-xs text-stone-500 uppercase tracking-wide">{key}</p>
                          <p className="text-sm font-medium text-stone-900">{String(value)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Features */}
                {features && features.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg font-semibold text-stone-900">Key Features</h3>
                    <div className="space-y-2">
                      {features.map((feature: string, index: number) => (
                        <div key={index} className="flex items-start gap-2">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <p className="text-sm text-stone-700">{feature}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Applications */}
                {applications && applications.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg font-semibold text-stone-900">Applications</h3>
                    <div className="flex flex-wrap gap-2">
                      {applications.map((app: string, index: number) => (
                        <span key={index} className="bg-stone-100 text-stone-700 px-3 py-1 rounded-full text-sm">
                          {app}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Certifications */}
                {certifications && certifications.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg font-semibold text-stone-900">Certifications</h3>
                    <div className="flex flex-wrap gap-2">
                      {certifications.map((cert: string, index: number) => (
                        <span key={index} className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-sm border border-emerald-200">
                          {cert}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Warranty */}
                {product.warranty && (
                  <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                    <p className="text-sm text-blue-900">
                      <span className="font-semibold">Warranty:</span> {product.warranty}
                    </p>
                  </div>
                )}

                {/* Long Description */}
                {product.longDescription && product.longDescription !== product.description && (
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg font-semibold text-stone-900">Description</h3>
                    <p className="text-sm text-stone-600 leading-relaxed">{product.longDescription}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
