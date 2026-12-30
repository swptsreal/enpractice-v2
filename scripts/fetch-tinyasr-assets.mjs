#!/usr/bin/env node
/**
 * Downloads the 6 official TinyASR WASM + model files required for on-device
 * EN + VI + auto language detection (`ai-chat`, `LexiPanel`, `custom-speaking`)
 * into `tmp/tinyasr-v1/` (git-ignored) and prints the Cloudflare R2 upload commands.
 *
 * Usage:
 *   node scripts/fetch-tinyasr-assets.mjs
 *   node scripts/fetch-tinyasr-assets.mjs --out tmp/tinyasr-v1 --bucket my-r2-bucket
 */

import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';

const ASSETS = [
    {
        file: 'tinyasr.wasm',
        url: 'https://raw.githubusercontent.com/dkaraush/tinyasr/main/web/tinyasr.wasm',
        contentType: 'application/wasm',
    },
    {
        file: 'tinyasr-relaxed.wasm',
        url: 'https://raw.githubusercontent.com/dkaraush/tinyasr/main/web/tinyasr-relaxed.wasm',
        contentType: 'application/wasm',
    },
    {
        file: 'silero_vad.onnx.gz',
        url: 'https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/silero_vad.onnx.gz',
        contentType: 'application/gzip',
    },
    {
        file: 'en-ru-uk.tzf.gz',
        url: 'https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/en-ru-uk.tzf.gz',
        contentType: 'application/gzip',
    },
    {
        file: 'vi.tzf.gz',
        url: 'https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/vi.tzf.gz',
        contentType: 'application/gzip',
    },
    {
        file: 'tinylid.bin.gz',
        url: 'https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/tinylid.bin.gz',
        contentType: 'application/gzip',
    },
];

function arg(flag, fallback) {
    const idx = process.argv.indexOf(flag);
    return idx >= 0 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
}

const outDir = resolve(process.cwd(), arg('--out', 'tmp/tinyasr-v1'));
const bucket = arg('--bucket', '<YOUR_R2_BUCKET>');
const prefix = arg('--prefix', 'asr/tinyasr/v1').replace(/^\/+|\/+$/g, '');

await mkdir(outDir, { recursive: true });

console.log(`Downloading ${ASSETS.length} TinyASR assets into ${outDir}...\n`);

let totalBytes = 0;
for (const asset of ASSETS) {
    const dest = join(outDir, asset.file);
    await mkdir(dirname(dest), { recursive: true });

    const res = await fetch(asset.url, { redirect: 'follow' });
    if (!res.ok || !res.body) {
        throw new Error(`Failed to fetch ${asset.url}: ${res.status} ${res.statusText}`);
    }

    const hash = createHash('sha256');
    const nodeStream = Readable.fromWeb(res.body);
    nodeStream.on('data', (chunk) => hash.update(chunk));
    await pipeline(nodeStream, createWriteStream(dest));

    const info = await stat(dest);
    totalBytes += info.size;
    console.log(
        `  ✓ ${asset.file.padEnd(24)} ${(info.size / 1_048_576).toFixed(2).padStart(6)} MiB  sha256:${hash.digest('hex').slice(0, 12)}`
    );
}

console.log(`\nDone — total ${(totalBytes / 1_048_576).toFixed(2)} MiB.`);
console.log('\nUpload to Cloudflare R2 (run with Wrangler or your R2 CLI):');
for (const asset of ASSETS) {
    console.log(
        `  npx wrangler r2 object put ${bucket}/${prefix}/${asset.file} --file "${join(outDir, asset.file)}" --content-type "${asset.contentType}" --cache-control "public, max-age=31536000, immutable"`
    );
}
console.log('\nThen set in .env:');
console.log(`  VITE_TINYASR_ENABLED=true`);
console.log(`  VITE_TINYASR_BASE_URL=https://<your-r2-public-domain>/${prefix}`);
