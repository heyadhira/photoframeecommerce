import { createContext, useState, useContext, useEffect, ReactNode } from "react";
import { AuthContext } from "../App";
import { projectId } from "../utils/supabase/info";

type CartContextType = {
  cartCount: number;
  fetchCartCount: () => Promise<void>;
};

export const CartContext = createContext<CartContextType>({
  cartCount: 0,
  fetchCartCount: async () => {},
});

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, accessToken } = useContext(AuthContext);
  const [cartCount, setCartCount] = useState<number>(0);

  useEffect(() => {
    if (user && accessToken) {
      fetchCartCount();
    }
  }, [user, accessToken]);

  const fetchCartCount = async () => {
    if (!accessToken) return;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-52d68140/cart/count`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      const data = await response.json();

      if (response.ok) {
        setCartCount(data.count);
      } else {
        console.error("Cart count fetch failed", data);
      }
    } catch (err) {
      console.error("Cart count fetch error:", err);
    }
  };

  return (
    <CartContext.Provider value={{ cartCount, fetchCartCount }}>
      {children}
    </CartContext.Provider>
  );
}
