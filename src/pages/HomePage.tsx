import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { Footer } from "../components/Footer";
import { ProductCard } from "../components/ProductCard";
import { Truck, Shield, CreditCard, Star } from "lucide-react";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import type { Product } from "../types/product";  

// =======================
// TYPE DEFINITIONS
// =======================
interface Testimonial {
  id: string;
  name: string;
  text: string;
  rating: number;
}

// =======================
// CATEGORY DATA
// =======================
const categories = [
  {
    name: "Modern",
    image:
      "https://images.unsplash.com/photo-1755869950502-6c3bfa85c2d8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
  },
  {
    name: "Vintage",
    image:
      "https://images.unsplash.com/photo-1602669244516-c776473355fe?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
  },
  {
    name: "Luxury Wood",
    image:
      "https://images.unsplash.com/photo-1750557616137-4850b57bd4e9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
  },
  {
    name: "Minimalist",
    image:
      "https://images.unsplash.com/photo-1579762492048-1339b392e3d9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
  },
];

// =======================
// FEATURES SECTION
// =======================
const features = [
  {
    icon: <Truck className="w-8 h-8" />,
    title: "Fast Delivery",
    description: "Free shipping on orders over $50",
  },
  {
    icon: <Shield className="w-8 h-8" />,
    title: "Quality Guarantee",
    description: "Premium materials and craftsmanship",
  },
  {
    icon: <CreditCard className="w-8 h-8" />,
    title: "Secure Payment",
    description: "Multiple payment options available",
  },
];

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);

  // FETCH HOMEPAGE DATA
  useEffect(() => {
    fetchHomeData();
  }, []);

  const fetchHomeData = async () => {
    try {
      // Fetch Products
      const productsRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-52d68140/products`,
        { headers: { Authorization: `Bearer ${publicAnonKey}` } }
      );

      const productsData = await productsRes.json();
      setFeaturedProducts(productsData.products?.slice(0, 8) || []);

      // Fetch Testimonials
      const testimonialsRes = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-52d68140/testimonials`,
        { headers: { Authorization: `Bearer ${publicAnonKey}` } }
      );

      const testimonialsData = await testimonialsRes.json();
      setTestimonials(testimonialsData.testimonials?.slice(0, 3) || []);
    } catch (error) {
      console.error("Homepage fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative h-[600px] bg-gray-900">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url(https://imgs.search.brave.com/Er3ZCn-u5Gjl5NoBD2J8Evc0k_lHO0duz3raSvLKm3c/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9zdGF0/aWMudmVjdGVlenku/Y29tL3N5c3RlbS9y/ZXNvdXJjZXMvdGh1/bWJuYWlscy8wMDAv/Njc4LzA2Ni9zbWFs/bC9jaGFsay1ib2Fy/ZC1mcmFtZS1vbi13/b29kZW4td2FsbC5q/cGc)",
          }}
        >
          <div className="absolute inset-0 bg-black/40" />
        </div>

        <div className="relative h-full flex items-center justify-center px-4 text-center">
          <div className="max-w-3xl">
            <h1 className="text-5xl md:text-6xl font-semibold text-white mb-6">
              Frame Your Precious Memories
            </h1>
            <p className="text-xl text-white/90 mb-8">
              Discover premium photo frames in luxury, modern & vintage styles.
            </p>

            <Link
              to="/shop"
              className="bg-white text-gray-900 px-8 py-3 rounded-lg shadow hover:bg-gray-100 transition"
            >
              Shop Frames
            </Link>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-semibold text-center mb-12">
          Shop by Collection
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.name}
              to={`/shop?category=${cat.name}`}
              className="group relative aspect-square rounded-lg overflow-hidden shadow hover:shadow-xl transition"
            >
              <img
                src={cat.image}
                alt={cat.name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition flex items-center justify-center">
                <h3 className="text-2xl text-white">{cat.name}</h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="max-w-7xl mx-auto px-4 py-16 bg-white">
        <h2 className="text-3xl font-semibold text-center mb-12">
          Featured Frames
        </h2>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin h-12 w-12 border-b-2 border-gray-900 rounded-full" />
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <p className="text-center py-12 text-gray-500">
            No products available yet
          </p>
        )}
      </section>

      {/* WHY CHOOSE US */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-semibold text-center mb-12">
          Why Choose Us
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((item) => (
            <div key={item.title} className="text-center">
              <div className="w-16 h-16 mx-auto bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4">
                {item.icon}
              </div>
              <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
              <p className="text-gray-600">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      {testimonials.length > 0 && (
        <section className="bg-gray-100 py-16">
          <div className="max-w-7xl mx-auto px-4">
            <h2 className="text-3xl font-semibold text-center mb-12">
              What Our Customers Say
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {testimonials.map((t) => (
                <div
                  key={t.id}
                  className="bg-white p-6 rounded-lg shadow hover:shadow-md transition"
                >
                  <div className="flex mb-4">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-5 h-5 fill-yellow-400 text-yellow-400"
                      />
                    ))}
                  </div>

                  <p className="text-gray-700 mb-4">{t.text}</p>
                  <p className="text-gray-900 font-semibold">{t.name}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
}
