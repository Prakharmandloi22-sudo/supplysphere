import dotenv from 'dotenv';
dotenv.config();

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  jwtSecret: process.env.JWT_SECRET || 'supplysphere-super-secure-jwt-secret-key-32chars!',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://supplysphere_user:supplysphere_password@localhost:5432/supplysphere_db',
  pythonServiceUrl: process.env.PYTHON_SERVICE_URL || 'http://localhost:8000',
  planningServiceApiKey: process.env.PLANNING_SERVICE_API_KEY || 'supply-sphere-internal-planning-key-2026',
  shippingWebhookSecret: process.env.SHIPPING_WEBHOOK_SECRET || 'ship-webhook-secret-verified-1234'
};
