import 'dotenv/config';
import { createApp } from './app.js';

const port = Number(process.env.PORT || 8080);
const app = await createApp({ serveStatic: process.env.NODE_ENV === 'production' });

app.listen(port, () => {
  console.log(`Sentinel API listening on http://localhost:${port}`);
});
