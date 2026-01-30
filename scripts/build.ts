import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const mode = process.argv[2] as 'dev' | 'release' | 'watch';

function copyStaticAssets(): void {
    // Copy files
    ['package.json', 'README.md', 'README.zh-CN.md'].forEach((file) => {
        fs.copyFileSync(file, path.join('dist', file));
    });

    // Copy directories
    ['bin', 'docs'].forEach((dir) => {
        fs.cpSync(dir, path.join('dist', dir), { recursive: true });
    });

    // Copy language-server
    fs.cpSync(
        path.join('node_modules', '@github', 'copilot-language-server', 'dist'),
        path.join('dist', 'language-server'),
        { recursive: true }
    );

    // Clean up language-server
    fs.rmSync(path.join('dist', 'language-server', 'api'), { recursive: true });

    // Remove .map files
    fs.readdirSync(path.join('dist', 'language-server')).forEach((file) => {
        if (file.endsWith('.map')) {
            fs.rmSync(path.join('dist', 'language-server', file));
        }
    });

    // Rename language-server.js to language-server.cjs
    fs.renameSync(
        path.join('dist', 'language-server', 'language-server.js'),
        path.join('dist', 'language-server', 'language-server.cjs')
    );
}

function runRollup(watch: boolean = false): void {
    const cmd = watch
        ? 'rollup --config rollup.config.ts --configPlugin @rollup/plugin-typescript --watch'
        : 'rollup --config rollup.config.ts --configPlugin @rollup/plugin-typescript';
    execSync(cmd, { stdio: 'inherit' });
}

// Main logic
switch (mode) {
    case 'dev': {
        fs.rmSync('dist', { recursive: true, force: true });
        runRollup(false);
        copyStaticAssets();
        break;
    }
    case 'release': {
        fs.rmSync('dist', { recursive: true, force: true });
        execSync('npm run test-types', { stdio: 'inherit' });
        execSync('npm test', { stdio: 'inherit' });
        runRollup(false);
        execSync('prettier --log-level=silent --print-width 80 --write "dist/**/*" --ignore-path !dist/');
        copyStaticAssets();
        break;
    }
    case 'watch': {
        fs.rmSync('dist', { recursive: true, force: true });
        fs.mkdirSync('dist', { recursive: true });
        copyStaticAssets();
        runRollup(true);
        break;
    }
    default:
        console.error(`Unknown mode: ${mode}`);
        process.exit(1);
}
