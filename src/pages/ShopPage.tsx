import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ProductCard } from '../components/ProductCard';
import { Filter, X } from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

const colorOptions = ['White', 'Black', 'Wood', 'Gold', 'Silver', 'Brown'];
const sizeOptions = ['4x6', '5x7', '6x8', '8x10', '10x12', '11x14', '16x20'];
const materialOptions = ['Wood', 'Metal', 'Plastic', 'Glass'];
const categoryOptions = ['Modern', 'Vintage', 'Traditional', 'Luxury Wood', 'Minimalist'];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    colors: [] as string[],
    sizes: [] as string[],
    materials: [] as string[],
    categories: [] as string[],
    priceMin: 0,
    priceMax: 1000,
    sortBy: 'popular',
  });

  useEffect(() => {
    fetchProducts();
    
    // Set category from URL if exists
    const category = searchParams.get('category');
    if (category) {
      setFilters(prev => ({ ...prev, categories: [category] }));
    }
  }, []);

  useEffect(() => {
    applyFilters();
  }, [products, filters]);

  const fetchProducts = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-52d68140/products`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );
      const data = await response.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error('Fetch products error:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let result = [...products];

    // Filter by colors
    if (filters.colors.length > 0) {
      result = result.filter(p =>
        p.colors?.some(c => filters.colors.includes(c))
      );
    }

    // Filter by sizes
    if (filters.sizes.length > 0) {
      result = result.filter(p =>
        p.sizes?.some(s => filters.sizes.includes(s))
      );
    }

    // Filter by materials
    if (filters.materials.length > 0) {
      result = result.filter(p =>
        filters.materials.includes(p.material)
      );
    }

    // Filter by categories
    if (filters.categories.length > 0) {
      result = result.filter(p =>
        filters.categories.includes(p.category)
      );
    }

    // Filter by price
    result = result.filter(p =>
      p.price >= filters.priceMin && p.price <= filters.priceMax
    );

    // Sort
    switch (filters.sortBy) {
      case 'price-low':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      default:
        break;
    }

    setFilteredProducts(result);
  };

  const toggleFilter = (filterType: string, value: string) => {
    setFilters(prev => {
      const currentValues = prev[filterType] as string[];
      const newValues = currentValues.includes(value)
        ? currentValues.filter(v => v !== value)
        : [...currentValues, value];
      return { ...prev, [filterType]: newValues };
    });
  };

  const clearFilters = () => {
    setFilters({
      colors: [],
      sizes: [],
      materials: [],
      categories: [],
      priceMin: 0,
      priceMax: 1000,
      sortBy: 'popular',
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl text-gray-900">Shop All Frames</h1>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="lg:hidden flex items-center gap-2 bg-white px-4 py-2 rounded-lg border border-gray-300"
          >
            <Filter className="w-5 h-5" />
            Filters
          </button>
        </div>

        <div className="flex gap-8">
          {/* Filters Sidebar */}
          <div
            className={`${
              showFilters ? 'block' : 'hidden'
            } lg:block fixed lg:static inset-0 lg:inset-auto z-40 lg:z-auto bg-gray-50 lg:bg-transparent`}
          >
            <div className="lg:w-64 bg-white rounded-lg shadow-sm p-6 h-screen lg:h-auto overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl text-gray-900">Filters</h2>
                <button
                  onClick={() => setShowFilters(false)}
                  className="lg:hidden"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Categories */}
              <div className="mb-6">
                <h3 className="text-gray-900 mb-3">Category</h3>
                {categoryOptions.map(category => (
                  <label key={category} className="flex items-center mb-2">
                    <input
                      type="checkbox"
                      checked={filters.categories.includes(category)}
                      onChange={() => toggleFilter('categories', category)}
                      className="mr-2"
                    />
                    <span className="text-gray-700">{category}</span>
                  </label>
                ))}
              </div>

              {/* Colors */}
              <div className="mb-6">
                <h3 className="text-gray-900 mb-3">Color</h3>
                <div className="flex flex-wrap gap-2">
                  {colorOptions.map(color => (
                    <button
                      key={color}
                      onClick={() => toggleFilter('colors', color)}
                      className={`px-3 py-1 rounded-full border ${
                        filters.colors.includes(color)
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-gray-700 border-gray-300'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sizes */}
              <div className="mb-6">
                <h3 className="text-gray-900 mb-3">Size</h3>
                <div className="flex flex-wrap gap-2">
                  {sizeOptions.map(size => (
                    <button
                      key={size}
                      onClick={() => toggleFilter('sizes', size)}
                      className={`px-3 py-1 rounded-full border ${
                        filters.sizes.includes(size)
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-gray-700 border-gray-300'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Material */}
              <div className="mb-6">
                <h3 className="text-gray-900 mb-3">Material</h3>
                {materialOptions.map(material => (
                  <label key={material} className="flex items-center mb-2">
                    <input
                      type="checkbox"
                      checked={filters.materials.includes(material)}
                      onChange={() => toggleFilter('materials', material)}
                      className="mr-2"
                    />
                    <span className="text-gray-700">{material}</span>
                  </label>
                ))}
              </div>

              {/* Price Range */}
              <div className="mb-6">
                <h3 className="text-gray-900 mb-3">Price Range</h3>
                <div className="space-y-2">
                  <input
                    type="range"
                    min="0"
                    max="1000"
                    value={filters.priceMax}
                    onChange={(e) =>
                      setFilters(prev => ({ ...prev, priceMax: Number(e.target.value) }))
                    }
                    className="w-full"
                  />
                  <div className="flex items-center justify-between text-gray-600">
                    <span>${filters.priceMin}</span>
                    <span>${filters.priceMax}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={clearFilters}
                className="w-full bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300"
              >
                Clear Filters
              </button>
            </div>
          </div>

          {/* Products Grid */}
          <div className="flex-1">
            {/* Sort */}
            <div className="flex items-center justify-between mb-6">
              <p className="text-gray-600">
                {filteredProducts.length} products found
              </p>
              <select
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters(prev => ({ ...prev, sortBy: e.target.value }))
                }
                className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="popular">Most Popular</option>
                <option value="newest">Newest</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-500">No products match your filters</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
