// На Vercel (Services) скомпилированный код лежит в корне функции,
// а зависимости — в подпапке backend/node_modules, и Node их не находит.
// Добавляем эту папку в поиск модулей. Импортировать первой строкой в main.ts.
import { existsSync } from 'node:fs';
import { Module } from 'node:module';
import { join } from 'node:path';

const nested = join(__dirname, 'backend', 'node_modules');

if (existsSync(nested)) {
  process.env.NODE_PATH = nested;
  (Module as unknown as { _initPaths(): void })._initPaths();
}
