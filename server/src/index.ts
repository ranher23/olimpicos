import os from 'node:os';
import { createDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 4000);
const WEB_PORT = Number(process.env.WEB_PORT || 5173);
const db = createDatabase();
seedDatabase(db);

const app = createApp(db);

function getLanIps(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const list of Object.values(nets)) {
    if (!list) continue;
    for (const net of list) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🏅 Olímpicos API activo en puerto ${PORT}`);
  console.log(`💻 En esta computadora:  http://localhost:${WEB_PORT}`);
  const ips = getLanIps();
  if (ips.length > 0) {
    console.log(`📱 En celulares / tablets del mismo Wi-Fi:`);
    for (const ip of ips) {
      console.log(`   → http://${ip}:${WEB_PORT}`);
    }
  }
  console.log('');
});
