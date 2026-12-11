import { defineConfig } from 'vitepress'

const repo = 'https://github.com/cuadros-code/job-fit'
const site = 'https://cuadros-code.github.io/job-fit/'

export default defineConfig({
  title: 'JobFit',
  description:
    'Find remote jobs and rank them by how well they fit your resume, with optional Claude or ChatGPT scoring. Runs locally.',
  lang: 'en-US',
  base: '/job-fit/',
  cleanUrls: true,
  // localhost:4747 is where the app runs on the reader's computer, not a page of this site.
  ignoreDeadLinks: 'localhostLinks',
  lastUpdated: true,
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/job-fit/logo.svg' }],
    ['meta', { name: 'theme-color', content: '#2563EB' }],
    ['meta', { property: 'og:title', content: 'JobFit — find remote jobs that fit you' }],
    ['meta', { property: 'og:description', content: 'Search four job boards at once and rank every listing against your resume. Runs on your computer.' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:url', content: site }],
    ['meta', { property: 'og:image', content: `${site}og-image.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:alt', content: 'JobFit: find remote jobs that fit you' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: `${site}og-image.png` }],
  ],
  themeConfig: {
    logo: '/logo.svg',
    nav: [
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '/guide/' },
      { text: 'Reference', link: '/reference/settings', activeMatch: '/reference/' },
      { text: 'Download', link: `${repo}/archive/refs/heads/main.zip` },
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Getting started', link: '/guide/getting-started' },
          { text: 'Connect AI (optional)', link: '/guide/connect-ai' },
          { text: 'How scoring works', link: '/guide/scoring' },
          { text: 'Your data and privacy', link: '/guide/privacy' },
          { text: 'Troubleshooting', link: '/guide/troubleshooting' },
        ],
      },
      {
        text: 'Reference',
        items: [{ text: 'Settings', link: '/reference/settings' }],
      },
    ],
    socialLinks: [{ icon: 'github', link: repo }],
    search: { provider: 'local' },
    editLink: {
      pattern: `${repo}/edit/main/docs/:path`,
      text: 'Edit this page on GitHub',
    },
    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2026 Kevin Cuadros',
    },
  },
})
