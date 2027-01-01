import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { createApiRouter } from './api/routes';
import { PersistenceStore } from './database/store';
import { OpenMeteoService } from './services/weather';
import { StationSimulationEngine } from './simulation/engine';

async function bootstrap() {
  const port = Number(process.env.PORT ?? 3001);
  const store = new PersistenceStore();
  const storageInfo = await store.init();
  console.log(`[Sun Charge] Storage: ${storageInfo.detail}`);

  const savedConfig = store.loadConfig();
  const engine = new StationSimulationEngine(savedConfig);
  const weatherService = new OpenMeteoService();

  // Initial non-blocking weather fetch
  weatherService
    .fetchBengaluruWeather(
      savedConfig.latitude,
      savedConfig.longitude,
      savedConfig.timeZone,
      savedConfig.locationName
    )
    .then((weather) => {
      engine.setWeatherData(weather);
    })
    .catch(() => {
      // Handled gracefully inside weatherService
    });

  const app = express();
  app.use(cors());
  app.use(express.json());

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const broadcast = () => {
    const payload = JSON.stringify({ type: 'STATE_UPDATE', state: engine.getState() });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  };

  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({ type: 'STATE_UPDATE', state: engine.getState() }));
  });

  app.use('/api', createApiRouter(engine, store, weatherService, broadcast));

  // Serve built frontend in production
  const clientDist = path.resolve(process.cwd(), 'dist', 'client');
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDist, 'index.html'), (err) => {
      if (err) {
        res.status(404).send('Sun Charge API running. Run Vite dev server or npm run build.');
      }
    });
  });

  // 1-second simulation tick loop
  setInterval(() => {
    if (engine.getState().isRunning) {
      engine.step(1);
      broadcast();
    }
  }, 1000);

  server.listen(port, () => {
    console.log(`[Sun Charge] Backend & WebSocket server listening on http://localhost:${port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Sun Charge] Fatal startup error:', err);
  process.exit(1);
});
