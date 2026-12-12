// Hand-written OpenAPI spec, served at /docs (UI) and /openapi.json (import into Postman).
// Keep it in step with the controllers when routes change.

const json = (schema: object) => ({ content: { 'application/json': { schema } } });
const obj = (properties: Record<string, object>, required: string[] = []) => ({
  type: 'object',
  properties,
  required,
});
const int = { type: 'integer' };
const str = { type: 'string' };
const idParam = (name = 'id') => ({ name, in: 'path', required: true, schema: int });
const query = (name: string, schema: object = str) => ({ name, in: 'query', schema });

const errors = {
  400: { description: 'Validation error' },
  401: { description: 'Missing or invalid token' },
  403: { description: 'Not allowed for this role' },
  404: { description: 'Not found' },
  409: { description: 'Conflict (duplicate, out of stock, invalid state)' },
};

interface Op {
  summary: string;
  tag: string;
  auth?: 'user' | 'admin'; // omit for public routes
  params?: object[];
  body?: object;
  ok?: string;
}

function op({ summary, tag, auth, params, body, ok = 'OK' }: Op) {
  return {
    summary: auth === 'admin' ? `${summary} (admin)` : summary,
    tags: [tag],
    ...(auth && { security: [{ bearerAuth: [] }] }),
    ...(params && { parameters: params }),
    ...(body && { requestBody: { required: true, ...json(body) } }),
    responses: { 200: { description: ok }, ...errors },
  };
}

const address = obj({ line1: str, city: str, state: str, country: str }, ['line1', 'city', 'state', 'country']);
const product = obj({ name: str, description: str, price: { ...int, description: 'Minor units (kobo/cents)' }, category_id: int });

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'E-commerce API',
    version: '0.1.0',
    description:
      'Flow: signup -> (admin) create category/product + set stock -> cart -> address -> checkout -> pay -> (admin) ship.\n\n' +
      'Admins: no signup route. Run `UPDATE users SET role=\'admin\' WHERE email=\'...\'`, then log in again.\n\n' +
      'Click **Authorize** and paste the token from signup/login.',
  },
  tags: ['Auth', 'Catalogue', 'Inventory', 'Cart', 'Addresses', 'Checkout', 'Orders', 'Payments', 'Notifications', 'Admin'].map((name) => ({ name })),
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths: {
    '/health': { get: op({ summary: 'Health check', tag: 'Auth' }) },

    '/auth/signup': {
      post: op({
        summary: 'Sign up (returns token)',
        tag: 'Auth',
        body: obj(
          {
            name: str,
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            notificationChannels: {
              type: 'array',
              items: { type: 'string', enum: ['mail', 'in-app', 'push'] },
              example: ['mail', 'in-app'],
              description: 'Only in-app notifications appear in GET /notifications',
            },
          },
          ['name', 'email', 'password'],
        ),
      }),
    },
    '/auth/login': {
      post: op({ summary: 'Log in (returns token)', tag: 'Auth', body: obj({ email: str, password: str }, ['email', 'password']) }),
    },

    '/categories': {
      get: op({ summary: 'List categories', tag: 'Catalogue' }),
      post: op({ summary: 'Create category', tag: 'Catalogue', auth: 'admin', body: obj({ name: str }, ['name']) }),
    },
    '/products': {
      get: op({ summary: 'List/search products', tag: 'Catalogue', params: [query('q'), query('category_id', int)] }),
      post: op({ summary: 'Create product', tag: 'Catalogue', auth: 'admin', body: { ...product, required: ['name', 'price', 'category_id'] } }),
    },
    '/products/{id}': {
      get: op({ summary: 'View product', tag: 'Catalogue', params: [idParam()] }),
      put: op({
        summary: 'Update product (set active=false to hide)',
        tag: 'Catalogue',
        auth: 'admin',
        params: [idParam()],
        body: { ...product, properties: { ...product.properties, active: { type: 'boolean' } } },
      }),
    },

    '/inventory/{productId}': {
      get: op({ summary: 'Get stock', tag: 'Inventory', auth: 'admin', params: [idParam('productId')] }),
      put: op({ summary: 'Set stock quantity', tag: 'Inventory', auth: 'admin', params: [idParam('productId')], body: obj({ quantity: int }, ['quantity']) }),
    },

    '/cart': { get: op({ summary: 'View cart (live prices)', tag: 'Cart', auth: 'user' }) },
    '/cart/items/{productId}': {
      put: op({ summary: 'Add or update item', tag: 'Cart', auth: 'user', params: [idParam('productId')], body: obj({ quantity: { ...int, minimum: 1 } }, ['quantity']) }),
      delete: op({ summary: 'Remove item', tag: 'Cart', auth: 'user', params: [idParam('productId')] }),
    },

    '/addresses': {
      get: op({ summary: 'List my addresses', tag: 'Addresses', auth: 'user' }),
      post: op({ summary: 'Save address', tag: 'Addresses', auth: 'user', body: address }),
    },
    '/addresses/{id}': { delete: op({ summary: 'Delete address', tag: 'Addresses', auth: 'user', params: [idParam()] }) },

    '/checkout': {
      post: op({
        summary: 'Turn cart into an order (reserves stock). Discount codes: SAVE10, SAVE20',
        tag: 'Checkout',
        auth: 'user',
        body: obj({ addressId: int, discountCode: str }, ['addressId']),
      }),
    },

    '/orders': { get: op({ summary: 'My order history', tag: 'Orders', auth: 'user' }) },
    '/orders/{id}': { get: op({ summary: 'View my order', tag: 'Orders', auth: 'user', params: [idParam()] }) },

    '/payments': {
      post: op({
        summary: 'Pay an order (mock providers). Reuse `reference` to retry safely',
        tag: 'Payments',
        auth: 'user',
        body: obj(
          {
            orderId: int,
            provider: { type: 'string', enum: ['paystack', 'flutterwave'], description: 'paystack: card, bank_transfer. flutterwave: card, ussd.' },
            method: str,
            reference: { type: 'string', minLength: 8, description: 'Unique per attempt; same value = same payment' },
            simulate: { type: 'string', enum: ['success', 'failure'], description: 'Mock only' },
          },
          ['orderId', 'provider', 'method', 'reference'],
        ),
      }),
    },

    '/notifications': { get: op({ summary: 'My in-app notifications', tag: 'Notifications', auth: 'user' }) },

    '/admin/orders': { get: op({ summary: 'All orders', tag: 'Admin', auth: 'admin' }) },
    '/admin/payments': { get: op({ summary: 'Payment history', tag: 'Admin', auth: 'admin' }) },
    '/admin/orders/{id}/ship': { post: op({ summary: 'Mark a Paid order as Shipped', tag: 'Admin', auth: 'admin', params: [idParam()] }) },
  },
};
