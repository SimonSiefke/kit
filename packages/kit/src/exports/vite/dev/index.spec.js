import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { createServer } from 'vite';
import { sveltekit } from '../index.js';

const native_fetch = globalThis.fetch;
/** @type {string} */
let root;

beforeAll(() => {
	root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'kit-dev-')));
	fs.mkdirSync(path.join(root, 'src/routes'), { recursive: true });
	fs.writeFileSync(path.join(root, 'package.json'), '{ "type": "module" }');
	fs.writeFileSync(path.join(root, 'src/app.html'), '%sveltekit.head%%sveltekit.body%');
	fs.writeFileSync(path.join(root, 'src/routes/+page.svelte'), '');
});

afterAll(() => {
	globalThis.fetch = native_fetch;
	fs.rmSync(root, { recursive: true, force: true });
});

async function start_and_close() {
	const server = await createServer({
		configFile: false,
		root,
		logLevel: 'silent',
		plugins: [sveltekit()],
		server: { middlewareMode: true, ws: false }
	});
	await server.close();
}

test('wraps fetch once when the dev server is started again', async () => {
	await start_and_close();
	const wrapped_fetch = globalThis.fetch;
	expect(wrapped_fetch).not.toBe(native_fetch);
	expect(() => fetch('/relative')).toThrow('Cannot use relative URL');

	await start_and_close();
	expect(globalThis.fetch).toBe(wrapped_fetch);
});
