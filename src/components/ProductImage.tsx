import React from 'react';
import { Package } from 'lucide-react';
import ProductSvg from './ProductSvg';

interface ProductImageProps {
  id: string;
  image?: string;
  className?: string;
  color?: string;
}

const ProductImage = React.memo(function ProductImage({ id, image, className = 'w-10 h-10', color = '#E51E25' }: ProductImageProps) {
  if (image && (image.startsWith('data:') || image.startsWith('http') || image.startsWith('/'))) {
    return (
      <img
        src={image}
        alt=""
        className={`${className} object-cover`}
        loading="lazy"
      />
    );
  }

  const knownIds = ['teh-dd20', 'teh-id20', 'teh-cs1800', 'teh-js750', 'teh-ac50', 'teh-rh40'];
  if (knownIds.includes(id)) {
    return (
      <div className={`${className} flex items-center justify-center overflow-hidden`}>
        <ProductSvg id={id} className="w-full h-full" color={color} />
      </div>
    );
  }

  return (
    <div className={`${className} flex items-center justify-center bg-stone-100 text-stone-400 overflow-hidden`}>
      <Package className="w-3/4 h-3/4" />
    </div>
  );
});

export default ProductImage;
