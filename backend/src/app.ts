import express, { Express } from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { config } from './config';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler } from './middleware/errorHandler';

import authRoutes from './routes/authRoutes';
import supplierRoutes from './routes/supplierRoutes';
import purchaseOrderRoutes from './routes/purchaseOrderRoutes';
import goodsReceiptRoutes from './routes/goodsReceiptRoutes';
import inventoryRoutes from './routes/inventoryRoutes';
import bomRoutes from './routes/bomRoutes';
import productionRoutes from './routes/productionRoutes';
import qualityRoutes from './routes/qualityRoutes';
import dispatchRoutes from './routes/dispatchRoutes';
import integrationRoutes from './routes/integrationRoutes';
import incidentRoutes from './routes/incidentRoutes';

import swaggerDoc from './docs/swagger.json';

const app: Express = express();

const corsOrigin = config.corsOrigin === '*'
  ? true
  : config.corsOrigin.split(',').map((origin) => origin.trim());

app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json());
app.use(requestLogger);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'supplysphere-backend',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime())
  });
});

// Swagger/OpenAPI API documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));

// Core API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/suppliers', supplierRoutes);
app.use('/api/v1/purchase-orders', purchaseOrderRoutes);
app.use('/api/v1/goods-receipts', goodsReceiptRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/boms', bomRoutes);
app.use('/api/v1/work-orders', productionRoutes);
app.use('/api/v1/quality', qualityRoutes);
app.use('/api/v1/dispatches', dispatchRoutes);
app.use('/api/v1/integrations', integrationRoutes);
app.use('/api/v1/incidents', incidentRoutes);

// Centralized error handling
app.use(errorHandler);

export default app;
