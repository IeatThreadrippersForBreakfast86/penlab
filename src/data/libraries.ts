import type { CustomLink } from '../lib/types';

export interface LibraryDef {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  color: string;
  initials: string;
  css?: string[];
  js?: string[];
}

export const LIBRARIES: LibraryDef[] = [
  {
    id: 'react',
    name: 'React',
    description: 'Build interfaces from reusable components. Includes ReactDOM 18.',
    category: 'Framework',
    tags: ['ui', 'components', 'jsx', 'hooks'],
    color: '#2b8bc6',
    initials: 'Re',
    js: [
      'https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js',
      'https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js',
    ],
  },
  {
    id: 'vue',
    name: 'Vue',
    description: 'Progressive framework for reactive interfaces. Global build, v3.',
    category: 'Framework',
    tags: ['ui', 'components', 'reactivity', 'templates'],
    color: '#2f9e77',
    initials: 'Vu',
    js: ['https://cdn.jsdelivr.net/npm/vue@3.5.13/dist/vue.global.prod.js'],
  },
  {
    id: 'bootstrap',
    name: 'Bootstrap',
    description: 'Responsive CSS components and JavaScript plugins, v5.',
    category: 'UI kit',
    tags: ['css', 'components', 'grid', 'buttons', 'modal'],
    color: '#7651b5',
    initials: 'Bs',
    css: ['https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css'],
    js: ['https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js'],
  },
  {
    id: 'tailwind',
    name: 'Tailwind CSS',
    description: 'Utility-first CSS in your markup, loaded with the Play CDN.',
    category: 'Styling',
    tags: ['css', 'utility', 'classes', 'design'],
    color: '#1796b8',
    initials: 'Tw',
    js: ['https://cdn.tailwindcss.com/3.4.16'],
  },
  {
    id: 'jquery',
    name: 'jQuery',
    description: 'Classic DOM helper for selecting elements, events and effects.',
    category: 'Utility',
    tags: ['dom', 'events', 'ajax', 'selector'],
    color: '#245fa6',
    initials: 'jQ',
    js: ['https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js'],
  },
  {
    id: 'three',
    name: 'Three.js',
    description: 'Create 3D scenes with WebGL. Global THREE build, r160.',
    category: '3D & canvas',
    tags: ['3d', 'webgl', 'canvas', 'scene', 'animation'],
    color: '#4d5dce',
    initials: '3',
    js: ['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js'],
  },
  {
    id: 'gsap',
    name: 'GSAP',
    description: 'High-performance animation library for timelines and tweens.',
    category: 'Animation',
    tags: ['animate', 'tween', 'timeline', 'motion'],
    color: '#65a30d',
    initials: 'Gs',
    js: ['https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js'],
  },
  {
    id: 'd3',
    name: 'D3.js',
    description: 'Data-driven documents for charts, maps and visual stories.',
    category: 'Data',
    tags: ['svg', 'charts', 'visualization', 'data'],
    color: '#db7b24',
    initials: 'D3',
    js: ['https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js'],
  },
  {
    id: 'chartjs',
    name: 'Chart.js',
    description: 'Simple canvas charts with responsive defaults, v4.',
    category: 'Data',
    tags: ['charts', 'canvas', 'graphs', 'data'],
    color: '#d84b6a',
    initials: 'Ch',
    js: ['https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js'],
  },
  {
    id: 'lodash',
    name: 'Lodash',
    description: 'Utility functions for arrays, objects, numbers and strings.',
    category: 'Utility',
    tags: ['helpers', 'arrays', 'objects', 'functions'],
    color: '#4f669c',
    initials: 'Ld',
    js: ['https://cdn.jsdelivr.net/npm/lodash@4.17.21/lodash.min.js'],
  },
  {
    id: 'alpinejs',
    name: 'Alpine.js',
    description: 'Lightweight reactivity directly in HTML attributes.',
    category: 'Framework',
    tags: ['html', 'attributes', 'reactive', 'tiny'],
    color: '#4aa3b5',
    initials: 'Al',
    js: ['https://cdn.jsdelivr.net/npm/alpinejs@3.14.8/dist/cdn.min.js'],
  },
  {
    id: 'fontawesome',
    name: 'Font Awesome',
    description: 'Free icon set with solid, regular and brand icons, v6.',
    category: 'Icons',
    tags: ['icons', 'font', 'fa', 'symbols'],
    color: '#2780c9',
    initials: 'FA',
    css: [
      'https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.7.2/css/all.min.css',
    ],
  },
];

export function resolveLibraryAssets(
  libraryIds: string[],
  customLinks: CustomLink[],
): { cssUrls: string[]; jsUrls: string[] } {
  const cssUrls: string[] = [];
  const jsUrls: string[] = [];

  for (const library of LIBRARIES) {
    if (!libraryIds.includes(library.id)) continue;
    if (library.css) cssUrls.push(...library.css);
    if (library.js) jsUrls.push(...library.js);
  }

  for (const link of customLinks) {
    if (link.kind === 'css') cssUrls.push(link.url);
    else jsUrls.push(link.url);
  }

  return { cssUrls, jsUrls };
}
