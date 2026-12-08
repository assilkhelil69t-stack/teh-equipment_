import './database/load-env.js';
import express, { NextFunction, Request, RequestHandler, Response } from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomBytes, randomUUID, timingSafeEqual } from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import rateLimit from 'express-rate-limit';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { PRODUCTS } from './src/data/products.js'; // Use proper extension since we're in ESM
import { 
  getAllProducts, 
  getProductById, 
  getFilteredProducts, 
  createProduct, 
  updateProduct, 
  deleteProduct,
  getAllCategories,
  createCategory,
  updateCategory,
  updateCategoryImage,
  deleteCategory,
  createUser,
  getUserByEmail,
  getUserByPhone,
  getUserById,
  getAllUsers,
  verifyUserPassword,
  createOffer,
  getAllOffers,
  deleteOffer,
  getSubcategoriesByCategory,
  getAllSubcategories,
  createSubcategory,
  deleteSubcategory,
  getAllQuotes,
  createQuote,
  deleteQuote,
  createOrder,
  updateOrderPayment,
  updateOrderStatusByPaymentRef,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  hasDatabaseBeenImported,
  importDatabaseFromPath,
  initializeDatabase
} from './database/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProductionEnv = process.env.NODE_ENV === 'production';
const isProd = isProductionEnv || fs.existsSync(path.resolve(__dirname, 'dist'));
const sessionCookieName = 'teh_session';
const sessionDurationMs = 12 * 60 * 60 * 1000;
let sessionSecret = '';

function asyncRoute(
  handler: (req: Request, res: Response, next: NextFunction) => unknown,
): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function getSessionToken(req: Request): string | undefined {
  const cookies = req.headers.cookie?.split(';') ?? [];
  const sessionCookie = cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(`${sessionCookieName}=`));
  return sessionCookie ? sessionCookie.slice(sessionCookieName.length + 1) : undefined;
}

function setSessionCookie(res: Response, userId: number): void {
  const token = jwt.sign({ sub: String(userId) }, sessionSecret, { algorithm: 'HS256', expiresIn: '12h' });
  res.cookie(sessionCookieName, token, {
    httpOnly: true,
    secure: isProductionEnv,
    sameSite: 'lax',
    path: '/',
    maxAge: sessionDurationMs
  });
}

async function loadAuthenticatedUser(req: Request, res: Response): Promise<boolean> {
  const token = getSessionToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return false;
  }

  let claims: JwtPayload;
  try {
    const verified = jwt.verify(token, sessionSecret, { algorithms: ['HS256'] });
    if (typeof verified === 'string' || typeof verified.sub !== 'string') {
      res.status(401).json({ error: 'Invalid session' });
      return false;
    }
    claims = verified;
  } catch {
    res.clearCookie(sessionCookieName, { httpOnly: true, secure: isProductionEnv, sameSite: 'lax', path: '/' });
    res.status(401).json({ error: 'Session expired or invalid' });
    return false;
  }

  const user = await getUserById(Number(claims.sub));
  if (!user) {
    res.clearCookie(sessionCookieName, { httpOnly: true, secure: isProductionEnv, sameSite: 'lax', path: '/' });
    res.status(401).json({ error: 'Session user no longer exists' });
    return false;
  }

  res.locals.authenticatedUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role
  };
  return true;
}

const requireAuthenticatedUser = asyncRoute(async (req, res, next) => {
  if (await loadAuthenticatedUser(req, res)) {
    next();
  }
});

const requireAdmin = asyncRoute(async (req, res, next) => {
  if (!await loadAuthenticatedUser(req, res)) {
    return;
  }
  if (res.locals.authenticatedUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required' });
    return;
  }
  next();
});

const requireDatabaseImportToken = asyncRoute(async (req, res, next) => {
  const expected = process.env.DATABASE_IMPORT_TOKEN;
  const authorization = req.header('authorization') ?? '';
  const supplied = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  const expectedBytes = Buffer.from(expected ?? '');
  const suppliedBytes = Buffer.from(supplied);

  if (!expected || expected.length < 32 || expectedBytes.length !== suppliedBytes.length || !timingSafeEqual(expectedBytes, suppliedBytes)) {
    res.status(expected ? 401 : 404).json({ error: 'Database import is unavailable or unauthorized' });
    return;
  }
  if (await hasDatabaseBeenImported()) {
    res.status(410).json({ error: 'Database migration has already been completed' });
    return;
  }
  next();
});

// Lazy initialization of GoogleGenAI
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined in the environment. Please add it inside the Settings > Secrets section.');
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiInstance;
}

async function validateTurnstileToken(token: unknown, remoteIp?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || typeof token !== 'string' || token.length === 0 || token.length > 2048) return false;
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, response: token, ...(remoteIp ? { remoteip: remoteIp } : {}) }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) return false;
  const result = await response.json() as { success?: boolean };
  return result.success === true;
}

async function startServer() {
  await initializeDatabase();
  const configuredSessionSecret = process.env.SESSION_SECRET;
  if (isProductionEnv && (!configuredSessionSecret || configuredSessionSecret.length < 32)) {
    throw new Error('SESSION_SECRET must be set to a random value of at least 32 characters in production.');
  }
  sessionSecret = configuredSessionSecret || randomBytes(32).toString('hex');

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));
  app.get('/api/public-config', (_req: Request, res: Response) => {
    res.json({ turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || '' });
  });

  app.post('/api/payments/konnect/checkout', requireAuthenticatedUser, rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }), asyncRoute(async (req, res) => {
    const apiKey = process.env.KONNECT_API_KEY;
    const walletId = process.env.KONNECT_WALLET_ID;
    if (!apiKey || !walletId) {
      res.status(503).json({ error: 'Konnect is not configured. Set KONNECT_API_KEY and KONNECT_WALLET_ID.' });
      return;
    }
    const { productId, shippingAddress, phone } = req.body;
    if (typeof productId !== 'string' || !shippingAddress || !phone) {
      res.status(400).json({ error: 'Product, shipping address, and phone are required.' });
      return;
    }
    const product = await getProductById(productId);
    if (!product?.price) {
      res.status(400).json({ error: 'This product is not available for online payment.' });
      return;
    }
    const numericPrice = Number(String(product.price).replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      res.status(400).json({ error: 'The product price is invalid.' });
      return;
    }
    const amount = Math.round(numericPrice * 1000);
    const userId = Number(res.locals.authenticatedUser.id);
    const orderId = randomUUID();
    if (!await createOrder({ id: orderId, userId, productId, amount, details: { productName: product.name, productCode: product.code, shippingAddress, phone } })) {
      res.status(500).json({ error: 'Could not create order.' });
      return;
    }
    const appUrl = (process.env.APP_URL || '').replace(/\/$/, '');
    if (!appUrl || !/^https:\/\//i.test(appUrl) && isProductionEnv) {
      res.status(503).json({ error: 'Set APP_URL to the public HTTPS site URL.' });
      return;
    }
    const apiBase = process.env.KONNECT_ENV === 'production' ? 'https://api.konnect.network/api/v2' : 'https://api.sandbox.konnect.network/api/v2';
    const paymentResponse = await fetch(`${apiBase}/payments/init-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
      body: JSON.stringify({
        receiverWalletId: walletId,
        token: 'TND',
        amount,
        type: 'immediate',
        description: `TEH order ${orderId}: ${product.name}`,
        acceptedPaymentMethods: ['wallet', 'bank_card', 'e-DINAR'],
        checkoutForm: true,
        addPaymentFeesToAmount: true,
        phoneNumber: String(phone),
        email: res.locals.authenticatedUser.email || undefined,
        orderId,
        webhook: `${appUrl}/api/payments/konnect/webhook`,
        successUrl: `${appUrl}/?payment_order=${orderId}`,
        failUrl: `${appUrl}/?payment_order=${orderId}&payment=failed`,
        theme: 'light',
      }),
      signal: AbortSignal.timeout(15000),
    });
    const payment = await paymentResponse.json() as { payUrl?: string; paymentRef?: string; error?: string };
    if (!paymentResponse.ok || !payment.payUrl || !payment.paymentRef) {
      res.status(502).json({ error: 'Konnect could not start checkout. Try again later.' });
      return;
    }
    await updateOrderPayment(orderId, payment.paymentRef);
    res.json({ orderId, payUrl: payment.payUrl });
  }));

  app.get('/api/payments/konnect/webhook', asyncRoute(async (req, res) => {
    const paymentRef = String(req.query.payment_ref || '');
    const apiKey = process.env.KONNECT_API_KEY;
    if (!paymentRef || !apiKey) { res.status(400).send('Invalid payment reference'); return; }
    const apiBase = process.env.KONNECT_ENV === 'production' ? 'https://api.konnect.network/api/v2' : 'https://api.sandbox.konnect.network/api/v2';
    const verify = await fetch(`${apiBase}/payments/${encodeURIComponent(paymentRef)}`, { headers: { 'x-api-key': apiKey }, signal: AbortSignal.timeout(10000) });
    if (!verify.ok) { res.status(502).send('Could not verify payment'); return; }
    const result = await verify.json() as { payment?: { status?: string; reachedAmount?: number; amount?: number; token?: string } };
    const payment = result.payment;
    if (!payment) { res.status(404).send('Payment not found'); return; }
    const status = payment.status === 'completed' && payment.token === 'TND' && Number(payment.reachedAmount) >= Number(payment.amount) ? 'paid' : payment.status === 'pending' ? 'payment_pending' : 'payment_failed';
    await updateOrderStatusByPaymentRef(paymentRef, status);
    res.status(200).send('OK');
  }));

  app.get('/api/orders/:id', requireAuthenticatedUser, asyncRoute(async (req, res) => {
    const order = await getOrderById(req.params.id, Number(res.locals.authenticatedUser.id));
    if (!order) { res.status(404).json({ error: 'Order not found' }); return; }
    const apiKey = process.env.KONNECT_API_KEY;
    if (order.payment_ref && apiKey) {
      const apiBase = process.env.KONNECT_ENV === 'production' ? 'https://api.konnect.network/api/v2' : 'https://api.sandbox.konnect.network/api/v2';
      const verify = await fetch(`${apiBase}/payments/${encodeURIComponent(order.payment_ref)}`, { headers: { 'x-api-key': apiKey }, signal: AbortSignal.timeout(10000) });
      if (verify.ok) {
        const result = await verify.json() as { payment?: { status?: string; reachedAmount?: number; amount?: number; token?: string } };
        const payment = result.payment;
        if (payment) {
          const status = payment.status === 'completed' && payment.token === 'TND' && Number(payment.reachedAmount) >= Number(payment.amount) ? 'paid' : payment.status === 'pending' ? 'payment_pending' : 'payment_failed';
          await updateOrderStatusByPaymentRef(order.payment_ref, status);
          order.status = status;
        }
      }
    }
    res.json({ order });
  }));

  // === API ENDPOINTS ===

  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post(
    '/api/admin/import-database',
    requireDatabaseImportToken,
    express.raw({ type: 'application/vnd.sqlite3', limit: '100mb' }),
    asyncRoute(async (req: Request, res: Response) => {
      if (!Buffer.isBuffer(req.body)) {
        res.status(400).json({ error: 'Expected a SQLite database backup' });
        return;
      }

      const tempPath = path.join(os.tmpdir(), `teh-import-${randomBytes(12).toString('hex')}.db`);
      try {
        fs.writeFileSync(tempPath, req.body, { flag: 'wx' });
        const counts = await importDatabaseFromPath(tempPath);
        res.json({ success: true, imported: counts });
      } catch (error) {
        console.error('Database import failed:', error);
        res.status(500).json({ error: 'Database import failed; verify the backup and server logs.' });
      } finally {
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      }
    })
  );

  // 1. Get entire catalog
  app.get('/api/catalog', asyncRoute(async (req, res) => {
    const products = await getAllProducts();
    res.json({ products });
  }));

  // 1.1 Get filtered catalog with price range and category
  app.get('/api/catalog/filter', asyncRoute(async (req, res) => {
    const { category, minPrice, maxPrice, search } = req.query;
    
    const minPriceNum = minPrice ? parseFloat(minPrice as string) : undefined;
    const maxPriceNum = maxPrice ? parseFloat(maxPrice as string) : undefined;
    
    const products = await getFilteredProducts(
      category as string,
      minPriceNum,
      maxPriceNum,
      search as string
    );
    
    res.json({ products });
  }));

  // 1.2 Get all categories
  app.get('/api/categories', asyncRoute(async (req, res) => {
    const categories = await getAllCategories();
    res.json({ categories });
  }));

  // 1.3 Create category
  app.post('/api/categories', requireAdmin, asyncRoute(async (req, res) => {
    const { name, image } = req.body;
    if (!name) {
      res.status(400).json({ error: 'Category name is required' });
      return;
    }
    
    const success = await createCategory(name, image);
    if (success) {
      res.json({ success: true, categories: await getAllCategories() });
    } else {
      res.status(400).json({ error: 'Failed to create category' });
    }
  }));

  // 1.4 Update category
  app.put('/api/categories/:oldName', requireAdmin, asyncRoute(async (req, res) => {
    const { oldName } = req.params;
    const { newName, image } = req.body;
    
    if (!newName) {
      res.status(400).json({ error: 'New category name is required' });
      return;
    }
    
    const success = await updateCategory(oldName, newName, image);
    if (success) {
      res.json({ success: true, categories: await getAllCategories() });
    } else {
      res.status(400).json({ error: 'Failed to update category' });
    }
  }));

  // 1.4.1 Update category image only
  app.patch('/api/categories/:name/image', requireAdmin, asyncRoute(async (req, res) => {
    const { name } = req.params;
    const { image } = req.body;
    
    if (!image) {
      res.status(400).json({ error: 'Image is required' });
      return;
    }
    
    const success = await updateCategoryImage(name, image);
    if (success) {
      res.json({ success: true, categories: await getAllCategories() });
    } else {
      res.status(400).json({ error: 'Failed to update category image' });
    }
  }));

  // 1.5 Delete category
  app.delete('/api/categories/:name', requireAdmin, asyncRoute(async (req, res) => {
    const { name } = req.params;
    
    const success = await deleteCategory(name);
    if (success) {
      res.json({ success: true, categories: await getAllCategories() });
    } else {
      res.status(400).json({ error: 'Failed to delete category' });
    }
  }));

  // 1.6 User registration
  app.post('/api/users/register', rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }), asyncRoute(async (req, res) => {
    const { name, email, phone, password, captchaToken } = req.body;
    if (!process.env.TURNSTILE_SECRET_KEY) {
      res.status(503).json({ error: 'CAPTCHA verification is not configured.' });
      return;
    }
    if (!await validateTurnstileToken(captchaToken, req.ip)) {
      res.status(400).json({ error: 'CAPTCHA verification failed. Please retry.' });
      return;
    }

    if (!name || typeof password !== 'string' || (!email && !phone)) {
      res.status(400).json({ error: 'Name, password, and either email or phone are required' });
      return;
    }

    // Check if email already exists
    if (email) {
      const existingUser = await getUserByEmail(email);
      if (existingUser) {
        res.status(400).json({ error: 'Email already registered' });
        return;
      }
    }

    // Check if phone already exists
    if (phone) {
      const existingUser = await getUserByPhone(phone);
      if (existingUser) {
        res.status(400).json({ error: 'Phone number already registered' });
        return;
      }
    }

    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long' });
      return;
    }

    const success = await createUser(name, email, phone, password);
    if (success) {
      res.json({ success: true });
    } else {
      res.status(400).json({ error: 'Failed to create user' });
    }
  }));

  // 1.7 User login
  app.post('/api/users/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }), asyncRoute(async (req, res) => {
    const { email, phone, password, captchaToken } = req.body;
    if (!process.env.TURNSTILE_SECRET_KEY) {
      res.status(503).json({ error: 'CAPTCHA verification is not configured.' });
      return;
    }
    if (!await validateTurnstileToken(captchaToken, req.ip)) {
      res.status(400).json({ error: 'CAPTCHA verification failed. Please retry.' });
      return;
    }

    if (typeof password !== 'string' || (!email && !phone)) {
      res.status(400).json({ error: 'Password and either email or phone are required' });
      return;
    }

    let user;
    if (email) {
      user = await getUserByEmail(email);
    } else if (phone) {
      user = await getUserByPhone(phone);
    }

    if (!user || !verifyUserPassword(password, user.password)) {
      res.status(401).json({ error: 'Invalid email/phone or password' });
      return;
    }

    setSessionCookie(res, user.id);

    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  }));

  app.get('/api/users/session', requireAuthenticatedUser, (req: Request, res: Response) => {
    res.json({ user: res.locals.authenticatedUser });
  });

  app.post('/api/users/logout', (req: Request, res: Response) => {
    res.clearCookie(sessionCookieName, { httpOnly: true, secure: isProductionEnv, sameSite: 'lax', path: '/' });
    res.json({ success: true });
  });

  // 1.8 Get all users (admin only)
  app.get('/api/users', requireAdmin, asyncRoute(async (req, res) => {
    const users = await getAllUsers();
    res.json({ users });
  }));

  // 1.9 Get all offers
  app.get('/api/offers', asyncRoute(async (req, res) => {
    const offers = await getAllOffers();
    res.json({ offers });
  }));

  // 1.10 Create offer
  app.post('/api/offers', requireAdmin, asyncRoute(async (req, res) => {
    const { productId, discountPercentage, image, validUntil } = req.body;
    
    if (!productId || !discountPercentage) {
      res.status(400).json({ error: 'Product ID and discount percentage are required' });
      return;
    }
    
    const success = await createOffer(productId, discountPercentage, image, validUntil);
    if (success) {
      res.json({ success: true, offers: await getAllOffers() });
    } else {
      res.status(400).json({ error: 'Failed to create offer' });
    }
  }));

  // 1.11 Delete offer
  app.delete('/api/offers/:id', requireAdmin, asyncRoute(async (req, res) => {
    const { id } = req.params;
    
    const success = await deleteOffer(parseInt(id));
    if (success) {
      res.json({ success: true, offers: await getAllOffers() });
    } else {
      res.status(400).json({ error: 'Failed to delete offer' });
    }
  }));

  // 1.12 Get subcategories by category
  app.get('/api/subcategories/:categoryName', asyncRoute(async (req, res) => {
    const { categoryName } = req.params;
    const subcategories = await getSubcategoriesByCategory(categoryName);
    res.json({ subcategories });
  }));

  // 1.13 Get all subcategories
  app.get('/api/subcategories', asyncRoute(async (req, res) => {
    const subcategories = await getAllSubcategories();
    res.json({ subcategories });
  }));

  // 1.14 Create subcategory
  app.post('/api/subcategories', requireAdmin, asyncRoute(async (req, res) => {
    const { name, categoryName } = req.body;
    
    if (!name || !categoryName) {
      res.status(400).json({ error: 'Name and category name are required' });
      return;
    }
    
    const success = await createSubcategory(name, categoryName);
    if (success) {
      res.json({ success: true, subcategories: await getAllSubcategories() });
    } else {
      res.status(400).json({ error: 'Failed to create subcategory' });
    }
  }));

  // 1.15 Delete subcategory
  app.delete('/api/subcategories/:id', requireAdmin, asyncRoute(async (req, res) => {
    const { id } = req.params;
    
    const success = await deleteSubcategory(parseInt(id));
    if (success) {
      res.json({ success: true, subcategories: await getAllSubcategories() });
    } else {
      res.status(400).json({ error: 'Failed to delete subcategory' });
    }
  }));

  // 1.6 Create product
  app.post('/api/products', requireAdmin, asyncRoute(async (req, res) => {
    const product = req.body;
    
    const success = await createProduct(product);
    if (success) {
      res.json({ success: true, products: await getAllProducts() });
    } else {
      res.status(400).json({ error: 'Failed to create product' });
    }
  }));

  // 1.7 Update product
  app.put('/api/products/:id', requireAdmin, asyncRoute(async (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    
    const success = await updateProduct(id, updates);
    if (success) {
      res.json({ success: true, products: await getAllProducts() });
    } else {
      res.status(400).json({ error: 'Failed to update product' });
    }
  }));

  // 1.8 Delete product
  app.delete('/api/products/:id', requireAdmin, asyncRoute(async (req, res) => {
    const { id } = req.params;
    
    const success = await deleteProduct(id);
    if (success) {
      res.json({ success: true, products: await getAllProducts() });
    } else {
      res.status(400).json({ error: 'Failed to delete product' });
    }
  }));

  // 2. Submit RFQ (creates a new interactive RFQ status card)
  app.post('/api/quote/submit', rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }), asyncRoute(async (req, res) => {
    try {
      const { companyName, contactPerson, email, phone, projectType, timeline, notes, items, customEngineeringSupport } = req.body;

      if (!companyName || !email || !items || !items.length) {
         res.status(400).json({ error: "Missing required fields (companyName, email, and selected items with quantities)." });
         return;
      }

      // Map incoming line items
      const enrichedItems = await Promise.all(items.map(async (userItem: any) => {
        const found = await getProductById(userItem.productId);
        return {
          productId: userItem.productId,
          quantity: userItem.quantity || 1,
          productName: found ? found.name : "Specialized TEH Component",
          productCode: found ? found.code : "TE-SPECIAL-X"
        };
      }));

      // Generate realistic price estimates
      let totalQty = enrichedItems.reduce((acc: number, it: any) => acc + it.quantity, 0);
      let calculatedLow = totalQty * 180 + (customEngineeringSupport ? 250 : 0);
      let calculatedHigh = calculatedLow * 1.35;

      const newQuote = {
        id: `RFQ-${Math.floor(1000 + Math.random() * 9000)}`,
        companyName,
        contactPerson: contactPerson || "Inquirer",
        email,
        phone: phone || "Not Provided",
        projectType: projectType || "General Construction & Assembly",
        timeline: timeline || "1-2 Weeks",
        notes: notes || "",
        items: enrichedItems,
        status: "Received & Assigned to Specialist",
        submittedAt: new Date().toISOString(),
        customEngineeringSupport: !!customEngineeringSupport,
        estimatedPricingRange: `£${calculatedLow.toFixed(2)} - £${calculatedHigh.toFixed(2)}`,
        specialistNotes: `Automated estimate parsed. Specialist assigned at ${new Date().toLocaleTimeString()}. We are checking stock configuration.`
      };

      // Save to database
      const saved = await createQuote(newQuote);
      if (saved) {
        res.status(201).json({ success: true, quote: newQuote });
      } else {
        res.status(500).json({ error: 'Failed to save quote to database' });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }));

  // 3. Get all active B2B RFQs
  app.get('/api/quotes', requireAdmin, asyncRoute(async (req, res) => {
    const quotes = await getAllQuotes();
    res.json({ quotes });
  }));

  // 3.1 Delete a quote by ID
  app.delete('/api/quotes/:id', requireAdmin, asyncRoute(async (req, res) => {
    const { id } = req.params;
    
    const success = await deleteQuote(id);
    if (success) {
      const quotes = await getAllQuotes();
      res.json({ success: true, quotes });
    } else {
      res.status(404).json({ error: 'Quote not found' });
    }
  }));

  // 4. Gemini Matchmaker (Analyzes project description, matching it against available products, outputting details in JSON)
  app.post('/api/gemini/matchmaker', rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }), asyncRoute(async (req, res) => {
    try {
      const { projectDescription, industry } = req.body;
      if (!projectDescription) {
         res.status(400).json({ error: "Please provide a project description for the Gemini matchmaker to analyze." });
         return;
      }

      const client = getGeminiClient();

      const systemInstruction = `You are a high-end senior B2B application engineer at TEH Professional Tools & Equipments.
Your job is to read a project description from a client, analyze their implicit high-performance requirements, match them against our catalog of products, and recommend the best technical outfitting.

Here is the exact catalog of TEH Products at your disposal:
${JSON.stringify(await getAllProducts(), null, 2)}

You must return a highly structured, valid JSON object following this JSON Schema:
{
  "projectAnalysis": "High-level professional assessment of the client's material and technical hurdles based on their industry context.",
  "recommendedEquipment": [
    {
      "productId": "Matched product ID (must be one of: teh-dd20, teh-id20, teh-cs1800, teh-js750, teh-ac50, teh-rh40)",
      "recommendedQuantity": 2,
      "engineeringJustification": "Specific reason why this model matches their project description. Reference specifications like torque, dB noise, or impact energy.",
      "criticalSetupAdvice": "Specific professional setup advice for using this equipment safely and effectively in their specified environment."
    }
  ],
  "optionalAccessories": [
    {
      "name": "Classy accessory recommend (e.g. 5.0Ah Carbon-Lined Batteries, Fine Hardwood Splinter-Guard blade, Air water-separator attachment)",
      "utility": "Why it elevates safety or surface quality."
    }
  ],
  "estimatedImplementationTimeline": "Expected outfitting, installation, or shipping timeline advice.",
  "specialistSignOff": "A short elegant signature statement wishing them success on behalf of the TEH Technical Design Team."
}

Do not include any greeting or conversational filler before or after the JSON. Return ONLY the raw valid JSON string. No markdown code blocks.`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Client Industry: ${industry || 'General Craftsmanship'}\nClient Project Statement: "${projectDescription}"`,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.8
        }
      });

      const responseText = response.text || "{}";
      const parsedMatch = JSON.parse(responseText.trim());

      res.json({ success: true, recommendation: parsedMatch });
    } catch (err: any) {
      console.error("Gemini Matchmaker error:", err);
      res.status(500).json({ error: err.message || "An unexpected error occurred during the technical evaluation." });
    }
  }));

  // === PROD VS DEV HANDLERS ===
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa', // Let Vite handle serving index.html automatically
    });
    // Mount Vite dev server middlewares
    app.use(vite.middlewares);
  } else {
    // Serve production static assets
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = parseInt(process.env.PORT || '3000', 10);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TEH Server started at http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Server startup failed:', error);
  process.exitCode = 1;
});