// src/pages/admin/AdminDashboard.tsx
import React, { useEffect, useState, useContext } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../../App";
import { projectId } from "../../utils/supabase/info";

import {
  Package,
  DollarSign,
  Users,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";

import AdminSidebar from "./AdminSidebar";

export default function AdminDashboard() {
  const { accessToken } = useContext(AuthContext);

  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    totalUsers: 0,
    totalProducts: 0,
    pendingDeliveries: 0,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-52d68140/stats`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      const data = await res.json();
      setStats(data);
    } catch (error) {
      console.error("Stats fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: "Total Orders",
      value: stats.totalOrders,
      icon: <Package className="w-8 h-8" />,
      color: "bg-blue-500",
    },
    {
      title: "Total Revenue",
      value: `$${stats.totalRevenue.toFixed(2)}`,
      icon: <DollarSign className="w-8 h-8" />,
      color: "bg-green-500",
    },
    {
      title: "Total Users",
      value: stats.totalUsers,
      icon: <Users className="w-8 h-8" />,
      color: "bg-purple-500",
    },
    {
      title: "Total Products",
      value: stats.totalProducts,
      icon: <ShoppingBag className="w-8 h-8" />,
      color: "bg-orange-500",
    },
    {
      title: "Pending Deliveries",
      value: stats.pendingDeliveries,
      icon: <TrendingUp className="w-8 h-8" />,
      color: "bg-red-500",
    },
  ];

  const quickLinks = [
    {
      title: "Manage Products",
      path: "/admin/products",
      description: "Add, edit, or delete products",
    },
    {
      title: "Manage Orders",
      path: "/admin/orders",
      description: "View and update order statuses",
    },
    {
      title: "Manage Users",
      path: "/admin/users",
      description: "All registered users",
    },
    {
      title: "Manage Gallery",
      path: "/admin/gallery",
      description: "Upload & manage photos",
    },
    {
      title: "Manage Testimonials",
      path: "/admin/testimonials",
      description: "Add & manage testimonials",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-100 flex">

      {/* Sidebar */}
      <AdminSidebar />

      {/* MAIN CONTENT WRAPPER */}
      <div className="ml-64 w-full p-8">

        <h1 className="text-3xl font-semibold text-gray-900 mb-8">
          Admin Dashboard
        </h1>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-12 w-12 border-b-2 border-gray-800 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* ============================ */}
            {/* STATS GRID */}
            {/* ============================ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-10">
              {statCards.map((stat, index) => (
                <div
                  key={index}
                  className="bg-white rounded-lg shadow p-6 hover:shadow-md transition"
                >
                  <div
                    className={`${stat.color} text-white w-12 h-12 rounded-lg flex items-center justify-center mb-4`}
                  >
                    {stat.icon}
                  </div>
                  <p className="text-gray-600">{stat.title}</p>
                  <p className="text-3xl font-semibold text-gray-900">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* ============================ */}
            {/* QUICK ACTION LINKS */}
            {/* ============================ */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-2xl text-gray-900 mb-6 font-semibold">
                Quick Actions
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {quickLinks.map((link, index) => (
                  <Link
                    key={index}
                    to={link.path}
                    className="border border-gray-200 rounded-lg p-4 hover:border-blue-500 hover:bg-blue-50 transition"
                  >
                    <h3 className="text-lg font-medium text-gray-800 mb-1">
                      {link.title}
                    </h3>
                    <p className="text-gray-600">{link.description}</p>
                  </Link>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
