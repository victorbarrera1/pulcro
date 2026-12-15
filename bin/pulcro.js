#!/usr/bin/env node
import { ejecutar } from '../src/cli.js';

// Si la salida se corta (por ejemplo con `| head`), terminamos sin ruido.
process.stdout.on('error', (error) => {
  if (error.code === 'EPIPE') process.exit(process.exitCode ?? 0);
  throw error;
});

process.exitCode = ejecutar(process.argv.slice(2));
