import { createApp } from '../server/app.js';

const app = await createApp({ apiAtRoot: true });

export default app;
