import type { Plugin } from 'vite';

const SITE_URL_PLACEHOLDER = '%SITE_URL%';

const normalizeSiteUrl = (value: string): string => {
    const trimmed = value.trim().replace(/\/+$/, '');

    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const resolveSiteUrl = (explicitSiteUrl?: string): string => {
    const configuredSiteUrl = explicitSiteUrl?.trim() || process.env.VITE_SITE_URL?.trim();

    if (configuredSiteUrl) {
        return normalizeSiteUrl(configuredSiteUrl);
    }

    const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

    if (vercelHost) {
        return normalizeSiteUrl(vercelHost);
    }

    return 'http://localhost:3000';
};

const createRobotsTxt = (siteUrl: string): string =>
    [
        'User-agent: *',
        'Allow: /',
        'Disallow: /todos',
        '',
        `Sitemap: ${siteUrl}/sitemap.xml`,
        '',
    ].join('\n');

const createSitemapXml = (siteUrl: string): string =>
    [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '    <url>',
        `        <loc>${siteUrl}/</loc>`,
        '        <changefreq>weekly</changefreq>',
        '        <priority>1.0</priority>',
        '    </url>',
        '    <url>',
        `        <loc>${siteUrl}/privacy</loc>`,
        '        <changefreq>monthly</changefreq>',
        '        <priority>0.3</priority>',
        '    </url>',
        '    <url>',
        `        <loc>${siteUrl}/consent</loc>`,
        '        <changefreq>monthly</changefreq>',
        '        <priority>0.3</priority>',
        '    </url>',
        '</urlset>',
        '',
    ].join('\n');

export const seoPlugin = (explicitSiteUrl?: string): Plugin => {
    const siteUrl = resolveSiteUrl(explicitSiteUrl);

    return {
        name: 'flowday-seo',
        transformIndexHtml: html => html.split(SITE_URL_PLACEHOLDER).join(siteUrl),
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                const pathname = req.url?.split('?')[0];

                if (pathname === '/robots.txt') {
                    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
                    res.end(createRobotsTxt(siteUrl));
                    return;
                }

                if (pathname === '/sitemap.xml') {
                    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
                    res.end(createSitemapXml(siteUrl));
                    return;
                }

                next();
            });
        },
        generateBundle() {
            this.emitFile({
                type: 'asset',
                fileName: 'robots.txt',
                source: createRobotsTxt(siteUrl),
            });
            this.emitFile({
                type: 'asset',
                fileName: 'sitemap.xml',
                source: createSitemapXml(siteUrl),
            });
        },
    };
};
