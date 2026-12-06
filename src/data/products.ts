export interface Product {
  id: string;
  name: string;
  code: string;
  category: string;
  subCategory: string;
  description: string;
  longDescription: string;
  image: string;
  specs: { [key: string]: string };
  features: string[];
  applications: string[];
  certifications: string[];
  warranty: string;
  price?: string;
}

/** Catalog starts empty — admin adds all items manually. */
export const PRODUCTS: Product[] = [];
