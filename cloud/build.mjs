
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.chdir(
    fileURLToPath(new URL('.', import.meta.url))
);

fs.mkdirSync('public', { recursive: true });

fs.cpSync('../fonts', 'public/fonts', {
    recursive: true
});

const assets = [
    'about.html',
    'contact.html',
    'profile.js',
    'script.js',
    'style.css',
    'inbox.js',
    'dashboard.js',
    'dashboard.css',
    'accounts.js','backup.js',
    'nacl-fast.min.js',
    'secure.js',
    'sync.js',
    'index.html'
];

const versionedAssets = new Set(
    assets.filter(name =>
        name.endsWith('.js') ||
        name.endsWith('.css')
    )
);

for (const name of assets) {

    const original =
        name === 'sync.js'
            ? fs.readFileSync(name, 'utf8')
            : name === 'contact.html'
                ? execFileSync(
                    'git',
                    ['show', 'HEAD:contact.html'],
                    { encoding: 'utf8' }
                )
                : fs.readFileSync(
                    '../' + name,
                    'utf8'
                );

    let s = original
        .replace(/^\uFEFF/, '')
        .replace(
            /<link [^>]*https:\/\/[^>]*>/g,
            ''
        );

    if (name === 'inbox.js') {
        const reconciliationRules = fs
            .readFileSync('reconcile.mjs', 'utf8')
            .replace(/^export\s+/gm, '');

        s = '(function () {\n'
            + reconciliationRules
            + '\nwindow.BPReconciliation = Object.freeze({'
            + 'compareEvents, reconcileEvent, suggestCategory'
            + '});\n})();\n'
            + s;
    }

    if (name === 'secure.js') {

        const rules = fs
            .readFileSync('alerts.mjs', 'utf8')
            .replaceAll(
                'export function',
                'function'
            );

        const parser = fs
            .readFileSync('parser.mjs', 'utf8')
            .replaceAll(
                'export function',
                'function'
            );

        s =
            rules +
            '\nconst alertRules=' +
            JSON.stringify(rules) +
            ';\n' +
            'const parserRules=' +
            JSON.stringify(parser) +
            ';\n' +
            s.replace(
                '/*LIBRARY*/null',
                () => JSON.stringify(
                    fs.readFileSync(
                        '../nacl-fast.min.js',
                        'utf8'
                    )
                )
            );
    }

    if (name === 'index.html') {

        s = s.replace(
            '</body>',
            '<script src="sync.js"></script></body>'
        );

        s = s.replace(
            /"([^"]+\.(?:js|css))"/g,
            (original, asset) => {

                if (!versionedAssets.has(asset)) {
                    return original;
                }

                const version = createHash('sha256')
                    .update(
                        fs.readFileSync(
                            'public/' + asset
                        )
                    )
                    .digest('hex')
                    .slice(0, 12);

                return (
                    '"' +
                    asset +
                    '?v=' +
                    version +
                    '"'
                );
            }
        );
    }

    if (name.endsWith('.html')) {

        s = s.replace(
            /<script>([\s\S]*?)<\/script>/g,
            (_, js) => {

                fs.writeFileSync(
                    'public/' + name + '.js',
                    js
                );

                return (
                    '<script src="/' +
                    name +
                    '.js"></script>'
                );
            }
        );
    }

    if (name === 'index.html') {

        s = s.replace(
            '</head>',
            `<meta name="apple-mobile-web-app-capable" content="yes">
<link rel="manifest" href="/app.webmanifest"></head>`
        );

        s = s.replace(
            '</body>',
            '<script src="lock.js"></script></body>'
        );
    }

    fs.writeFileSync(
        'public/' + name,
        s.replace(
            'Check the PHP host',
            'Check the connection'
        )
    );

    console.log('Built:', name);
}

fs.writeFileSync(
    'public/app.webmanifest',
    JSON.stringify({
        name: "Budget Planner",
        short_name: "Budget",
        display: "standalone",
        start_url: "/",
        theme_color: "#0f1117",
        background_color: "#0f1117"
    })
);

fs.writeFileSync('public/lock.js', `
let hiddenAt = 0;

document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        hiddenAt = Date.now();
        document.body.style.visibility = "hidden";
    } else if (
        getSession() &&
        hiddenAt &&
        Date.now() - hiddenAt > 60000
    ) {
        logout();
    } else {
        document.body.style.visibility = "";
    }
});

window.addEventListener("pageshow", e => {
    if (e.persisted) location.reload();
});
`);

console.log(
    "\\nBudget Planner build completed successfully."
);


