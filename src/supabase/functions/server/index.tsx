import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';

const app = new Hono();

app.use('*', cors());
app.use('*', logger(console.log));

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

// Auto-initialize default users on startup
async function initializeDefaultUsers() {
  try {
    const defaultUsers = [
      {
        email: 'admin@frameshop.com',
        password: 'Admin123!',
        name: 'Admin',
        role: 'admin',
      },
      {
        email: 'test@example.com',
        password: 'Test123!',
        name: 'Test User',
        role: 'user',
      },
    ];
    
    console.log('=== Initializing default users ===');
    
    for (const userData of defaultUsers) {
      try {
        // Check if user already exists
        const existingUsers = await kv.getByPrefix('user:');
        const userExists = existingUsers?.some((u: any) => u.email === userData.email);
        
        if (userExists) {
          console.log(`${userData.role} user already exists: ${userData.email}`);
          continue;
        }
        
        console.log(`Creating ${userData.role} user: ${userData.email}`);
        
        // Create user
        const { data, error } = await supabase.auth.admin.createUser({
          email: userData.email,
          password: userData.password,
          user_metadata: { name: userData.name, role: userData.role },
          email_confirm: true,
        });
        
        if (error) {
          console.log(`Error creating ${userData.role}:`, error.message);
          continue;
        }
        
        // Store in KV
        await kv.set(`user:${data.user.id}`, {
          id: data.user.id,
          email: userData.email,
          name: userData.name,
          role: userData.role,
          createdAt: new Date().toISOString(),
        });
        
        console.log(`✓ ${userData.role} created: ${userData.email} / ${userData.password}`);
      } catch (err) {
        console.log(`Failed to create ${userData.role}:`, err);
      }
    }
    
    console.log('=== Initialization complete ===');
  } catch (error) {
    console.log('Failed to initialize users:', error);
  }
}

// Initialize gallery storage bucket
async function initializeGalleryBucket() {
  try {
    const bucketName = 'make-52d68140-gallery';
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some(bucket => bucket.name === bucketName);
    
    if (!bucketExists) {
      console.log('Creating gallery bucket...');
      const { error } = await supabase.storage.createBucket(bucketName, {
        public: false,
        fileSizeLimit: 5242880, // 5MB
      });
      if (error) {
        console.log('Error creating gallery bucket:', error);
      } else {
        console.log('✓ Gallery bucket created');
      }
    } else {
      console.log('Gallery bucket already exists');
    }
  } catch (error) {
    console.log('Failed to initialize gallery bucket:', error);
  }
}

// Initialize on startup
initializeDefaultUsers();
initializeGalleryBucket();

// Helper function to verify auth
async function verifyAuth(request: Request) {
  const accessToken = request.headers.get('Authorization')?.split(' ')[1];
  if (!accessToken) return null;
  
  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  if (error || !user) return null;
  return user;
}

// Initialize default admin (call this endpoint to create default admin)
app.post('/make-server-52d68140/auth/init-admin', async (c) => {
  try {
    const defaultAdminEmail = 'admin@frameshop.com';
    const defaultAdminPassword = 'Admin123!';
    
    // Check if admin already exists
    const existingAdmin = await kv.getByPrefix('user:');
    const adminExists = existingAdmin?.some((u: any) => u.email === defaultAdminEmail);
    
    if (adminExists) {
      return c.json({ message: 'Admin user already exists', email: defaultAdminEmail });
    }
    
    // Create default admin user
    const { data, error } = await supabase.auth.admin.createUser({
      email: defaultAdminEmail,
      password: defaultAdminPassword,
      user_metadata: { name: 'Admin', role: 'admin' },
      email_confirm: true,
    });
    
    if (error) {
      console.log('Init admin error:', error);
      return c.json({ error: error.message }, 400);
    }
    
    // Store in KV
    await kv.set(`user:${data.user.id}`, {
      id: data.user.id,
      email: defaultAdminEmail,
      name: 'Admin',
      role: 'admin',
      createdAt: new Date().toISOString(),
    });
    
    return c.json({ 
      success: true, 
      message: 'Default admin created successfully',
      credentials: {
        email: defaultAdminEmail,
        password: defaultAdminPassword
      }
    });
  } catch (error) {
    console.log('Init admin error:', error);
    return c.json({ error: 'Failed to initialize admin' }, 500);
  }
});

// Auth Routes
app.post('/make-server-52d68140/auth/signup', async (c) => {
  try {
    const { email, password, name } = await c.req.json();
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role: 'user' },
      email_confirm: true, // Auto-confirm since email server not configured
    });
    
    if (error) {
      console.log('Signup error:', error);
      return c.json({ error: error.message }, 400);
    }
    
    // Store user profile
    await kv.set(`user:${data.user.id}`, {
      id: data.user.id,
      email,
      name,
      role: 'user',
      createdAt: new Date().toISOString(),
    });
    
    return c.json({ success: true, user: data.user });
  } catch (error) {
    console.log('Signup error:', error);
    return c.json({ error: 'Signup failed' }, 500);
  }
});

app.post('/make-server-52d68140/auth/admin-signup', async (c) => {
  try {
    const { email, password, name, adminKey } = await c.req.json();
    
    // Simple admin key check (in production, use better validation)
    if (adminKey !== 'ADMIN_SECRET_2024') {
      return c.json({ error: 'Invalid admin key' }, 403);
    }
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role: 'admin' },
      email_confirm: true,
    });
    
    if (error) {
      console.log('Admin signup error:', error);
      return c.json({ error: error.message }, 400);
    }
    
    await kv.set(`user:${data.user.id}`, {
      id: data.user.id,
      email,
      name,
      role: 'admin',
      createdAt: new Date().toISOString(),
    });
    
    return c.json({ success: true, user: data.user });
  } catch (error) {
    console.log('Admin signup error:', error);
    return c.json({ error: 'Admin signup failed' }, 500);
  }
});

app.get('/make-server-52d68140/auth/user', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    // Try to get profile from KV store first
    let profile = await kv.get(`user:${user.id}`);
    
    // If not in KV, create from user metadata
    if (!profile) {
      console.log('Profile not found in KV, creating from user metadata:', user.user_metadata);
      profile = {
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name || user.email?.split('@')[0] || 'User',
        role: user.user_metadata?.role || 'user',
        createdAt: new Date().toISOString(),
      };
      
      // Save to KV for next time
      await kv.set(`user:${user.id}`, profile);
    }
    
    return c.json({ user: profile });
  } catch (error) {
    console.log('Get user error:', error);
    return c.json({ error: 'Failed to get user' }, 500);
  }
});

// Products Routes
app.get('/make-server-52d68140/products', async (c) => {
  try {
    const products = await kv.getByPrefix('product:');
    return c.json({ products: products || [] });
  } catch (error) {
    console.log('Get products error:', error);
    return c.json({ error: 'Failed to fetch products' }, 500);
  }
});

app.get('/make-server-52d68140/products/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const product = await kv.get(`product:${id}`);
    
    if (!product) {
      return c.json({ error: 'Product not found' }, 404);
    }
    
    return c.json({ product });
  } catch (error) {
    console.log('Get product error:', error);
    return c.json({ error: 'Failed to fetch product' }, 500);
  }
});

app.post('/make-server-52d68140/products', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const userProfile = await kv.get(`user:${user.id}`);
    if (!userProfile || userProfile.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403);
    }
    
    const productData = await c.req.json();
    const productId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const product = {
      id: productId,
      ...productData,
      createdAt: new Date().toISOString(),
    };
    
    await kv.set(`product:${productId}`, product);
    
    return c.json({ success: true, product });
  } catch (error) {
    console.log('Create product error:', error);
    return c.json({ error: 'Failed to create product' }, 500);
  }
});

app.put('/make-server-52d68140/products/:id', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const userProfile = await kv.get(`user:${user.id}`);
    if (!userProfile || userProfile.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403);
    }
    
    const id = c.req.param('id');
    const updates = await c.req.json();
    
    const existing = await kv.get(`product:${id}`);
    if (!existing) {
      return c.json({ error: 'Product not found' }, 404);
    }
    
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    await kv.set(`product:${id}`, updated);
    
    return c.json({ success: true, product: updated });
  } catch (error) {
    console.log('Update product error:', error);
    return c.json({ error: 'Failed to update product' }, 500);
  }
});

app.delete('/make-server-52d68140/products/:id', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const userProfile = await kv.get(`user:${user.id}`);
    if (!userProfile || userProfile.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403);
    }
    
    const id = c.req.param('id');
    await kv.del(`product:${id}`);
    
    return c.json({ success: true });
  } catch (error) {
    console.log('Delete product error:', error);
    return c.json({ error: 'Failed to delete product' }, 500);
  }
});

// Cart Routes
app.get('/make-server-52d68140/cart', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const cart = await kv.get(`cart:${user.id}`) || { items: [] };
    return c.json({ cart });
  } catch (error) {
    console.log('Get cart error:', error);
    return c.json({ error: 'Failed to fetch cart' }, 500);
  }
});

app.post('/make-server-52d68140/cart', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const { productId, quantity, size, color } = await c.req.json();
    
    const cart = await kv.get(`cart:${user.id}`) || { items: [] };
    const existingIndex = cart.items.findIndex(
      (item: any) => item.productId === productId && item.size === size && item.color === color
    );
    
    if (existingIndex >= 0) {
      cart.items[existingIndex].quantity += quantity;
    } else {
      cart.items.push({ productId, quantity, size, color });
    }
    
    await kv.set(`cart:${user.id}`, cart);
    
    return c.json({ success: true, cart });
  } catch (error) {
    console.log('Add to cart error:', error);
    return c.json({ error: 'Failed to add to cart' }, 500);
  }
});

app.delete('/make-server-52d68140/cart/:productId', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const productId = c.req.param('productId');
    const cart = await kv.get(`cart:${user.id}`) || { items: [] };
    
    cart.items = cart.items.filter((item: any) => item.productId !== productId);
    
    await kv.set(`cart:${user.id}`, cart);
    
    return c.json({ success: true, cart });
  } catch (error) {
    console.log('Remove from cart error:', error);
    return c.json({ error: 'Failed to remove from cart' }, 500);
  }
});

// Wishlist Routes
app.get('/make-server-52d68140/wishlist', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const wishlist = await kv.get(`wishlist:${user.id}`) || { items: [] };
    return c.json({ wishlist });
  } catch (error) {
    console.log('Get wishlist error:', error);
    return c.json({ error: 'Failed to fetch wishlist' }, 500);
  }
});

app.post('/make-server-52d68140/wishlist', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const { productId } = await c.req.json();
    
    const wishlist = await kv.get(`wishlist:${user.id}`) || { items: [] };
    
    if (!wishlist.items.includes(productId)) {
      wishlist.items.push(productId);
    }
    
    await kv.set(`wishlist:${user.id}`, wishlist);
    
    return c.json({ success: true, wishlist });
  } catch (error) {
    console.log('Add to wishlist error:', error);
    return c.json({ error: 'Failed to add to wishlist' }, 500);
  }
});

// Orders Routes
app.post('/make-server-52d68140/orders', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const orderData = await c.req.json();
    const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    
    const order = {
      id: orderId,
      userId: user.id,
      ...orderData,
      status: 'pending',
      paymentStatus: 'pending',
      createdAt: new Date().toISOString(),
    };
    
    await kv.set(`order:${orderId}`, order);
    
    // Clear cart
    await kv.set(`cart:${user.id}`, { items: [] });
    
    return c.json({ success: true, order });
  } catch (error) {
    console.log('Create order error:', error);
    return c.json({ error: 'Failed to create order' }, 500);
  }
});

app.get('/make-server-52d68140/orders', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const allOrders = await kv.getByPrefix('order:');
    const userProfile = await kv.get(`user:${user.id}`);
    
    let orders;
    if (userProfile?.role === 'admin') {
      orders = allOrders;
    } else {
      orders = allOrders.filter((order: any) => order.userId === user.id);
    }
    
    return c.json({ orders: orders || [] });
  } catch (error) {
    console.log('Get orders error:', error);
    return c.json({ error: 'Failed to fetch orders' }, 500);
  }
});

app.put('/make-server-52d68140/orders/:id', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const userProfile = await kv.get(`user:${user.id}`);
    if (!userProfile || userProfile.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403);
    }
    
    const id = c.req.param('id');
    const updates = await c.req.json();
    
    const existing = await kv.get(`order:${id}`);
    if (!existing) {
      return c.json({ error: 'Order not found' }, 404);
    }
    
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    await kv.set(`order:${id}`, updated);
    
    return c.json({ success: true, order: updated });
  } catch (error) {
    console.log('Update order error:', error);
    return c.json({ error: 'Failed to update order' }, 500);
  }
});

// Testimonials Routes
app.get('/make-server-52d68140/testimonials', async (c) => {
  try {
    const testimonials = await kv.getByPrefix('testimonial:');
    return c.json({ testimonials: testimonials || [] });
  } catch (error) {
    console.log('Get testimonials error:', error);
    return c.json({ error: 'Failed to fetch testimonials' }, 500);
  }
});

app.post('/make-server-52d68140/testimonials', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const userProfile = await kv.get(`user:${user.id}`);
    if (!userProfile || userProfile.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403);
    }
    
    const testimonialData = await c.req.json();
    const testimonialId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const testimonial = {
      id: testimonialId,
      ...testimonialData,
      createdAt: new Date().toISOString(),
    };
    
    await kv.set(`testimonial:${testimonialId}`, testimonial);
    
    return c.json({ success: true, testimonial });
  } catch (error) {
    console.log('Create testimonial error:', error);
    return c.json({ error: 'Failed to create testimonial' }, 500);
  }
});

// Gallery Routes
app.get('/make-server-52d68140/gallery', async (c) => {
  try {
    const galleryItems = await kv.getByPrefix('gallery:');
    
    // Generate fresh signed URLs for all images
    const bucketName = 'make-52d68140-gallery';
    const itemsWithUrls = await Promise.all(
      (galleryItems || []).map(async (item: any) => {
        if (item.storagePath) {
          try {
            const { data } = await supabase.storage
              .from(bucketName)
              .createSignedUrl(item.storagePath, 3600); // 1 hour expiry
            
            return {
              ...item,
              image: data?.signedUrl || item.image,
            };
          } catch (err) {
            console.log('Error generating signed URL:', err);
            return item;
          }
        }
        return item;
      })
    );
    
    return c.json({ galleryItems: itemsWithUrls });
  } catch (error) {
    console.log('Get gallery error:', error);
    return c.json({ error: 'Failed to fetch gallery' }, 500);
  }
});

app.post('/make-server-52d68140/gallery/upload', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const userProfile = await kv.get(`user:${user.id}`);
    if (!userProfile || userProfile.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403);
    }
    
    const body = await c.req.json();
    const { title, description, category, year, image, fileName } = body;
    
    if (!title || !category || !year || !image || !fileName) {
      return c.json({ error: 'Missing required fields' }, 400);
    }
    
    // Extract base64 data
    const base64Data = image.split(',')[1];
    const buffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
    
    // Generate unique file name
    const timestamp = Date.now();
    const ext = fileName.split('.').pop();
    const storagePath = `${timestamp}-${Math.random().toString(36).substring(7)}.${ext}`;
    
    // Upload to Supabase Storage
    const bucketName = 'make-52d68140-gallery';
    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(storagePath, buffer, {
        contentType: `image/${ext}`,
        upsert: false,
      });
    
    if (uploadError) {
      console.log('Upload error:', uploadError);
      return c.json({ error: 'Failed to upload image' }, 500);
    }
    
    // Generate signed URL
    const { data: urlData } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(storagePath, 3600);
    
    // Create gallery item
    const galleryId = `gallery:${timestamp}-${Math.random().toString(36).substring(7)}`;
    const galleryItem = {
      id: galleryId,
      title,
      description,
      category,
      year,
      image: urlData?.signedUrl || '',
      storagePath,
      createdAt: new Date().toISOString(),
    };
    
    await kv.set(galleryId, galleryItem);
    
    return c.json({ success: true, item: galleryItem });
  } catch (error) {
    console.log('Gallery upload error:', error);
    return c.json({ error: 'Failed to upload photo' }, 500);
  }
});

app.delete('/make-server-52d68140/gallery/:id', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const userProfile = await kv.get(`user:${user.id}`);
    if (!userProfile || userProfile.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403);
    }
    
    const id = c.req.param('id');
    const galleryItem = await kv.get(id);
    
    if (!galleryItem) {
      return c.json({ error: 'Gallery item not found' }, 404);
    }
    
    // Delete from storage if exists
    if (galleryItem.storagePath) {
      const bucketName = 'make-52d68140-gallery';
      await supabase.storage.from(bucketName).remove([galleryItem.storagePath]);
    }
    
    // Delete from KV
    await kv.del(id);
    
    return c.json({ success: true });
  } catch (error) {
    console.log('Delete gallery error:', error);
    return c.json({ error: 'Failed to delete photo' }, 500);
  }
});

// Stats Route for Admin
app.get('/make-server-52d68140/stats', async (c) => {
  try {
    const user = await verifyAuth(c.req.raw);
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    
    const userProfile = await kv.get(`user:${user.id}`);
    if (!userProfile || userProfile.role !== 'admin') {
      return c.json({ error: 'Admin access required' }, 403);
    }
    
    const orders = await kv.getByPrefix('order:');
    const products = await kv.getByPrefix('product:');
    const users = await kv.getByPrefix('user:');
    
    const totalRevenue = orders.reduce((sum: number, order: any) => sum + (order.total || 0), 0);
    const pendingOrders = orders.filter((order: any) => order.status === 'pending').length;
    
    return c.json({
      totalOrders: orders.length,
      totalRevenue,
      totalUsers: users.length,
      totalProducts: products.length,
      pendingDeliveries: pendingOrders,
    });
  } catch (error) {
    console.log('Get stats error:', error);
    return c.json({ error: 'Failed to fetch stats' }, 500);
  }
});

Deno.serve(app.fetch);
