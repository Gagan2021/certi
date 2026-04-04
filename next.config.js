/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',

  // Remove trailing slashes for canonical URL consistency
  trailingSlash: false,

  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors.
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Warning: This allows production builds to successfully complete even if
    // your project has type errors.
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
    // Optimize images to reduce HTTP requests
    minimumCacheTTL: 60,
  },
  experimental: {
    // Enable modern React features
    reactCompiler: true,
    // Optimize specific package imports to reduce bundle size
    optimizePackageImports: [
      'lucide-react',
      'date-fns',
      'lodash',
      'clsx',
      'tailwind-merge',
      '@radix-ui/react-accordion',
      '@radix-ui/react-alert-dialog',
      '@radix-ui/react-avatar',
      '@radix-ui/react-checkbox',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-label',
      '@radix-ui/react-progress',
      '@radix-ui/react-radio-group',
      '@radix-ui/react-select',
      '@radix-ui/react-separator',
      '@radix-ui/react-slider',
      '@radix-ui/react-tabs',
      '@radix-ui/react-toast',
      '@radix-ui/react-slot',
      '@radix-ui/react-switch',
      '@radix-ui/react-tooltip',
      '@radix-ui/react-popover',
      '@radix-ui/react-scroll-area',
    ],
  },

  // Compiler optimizations for smaller bundles
  compiler: {
    // Remove console.log in production
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },

  // Production-only optimizations
  productionBrowserSourceMaps: false,

  // Webpack configuration for bundle optimization
  webpack: (config, { dev, isServer }) => {
    config.resolve.fallback = { ...config.resolve.fallback, fs: false };

    // Production optimizations only
    if (!dev && !isServer) {
      // Enable module concatenation (scope hoisting)
      config.optimization = {
        ...config.optimization,
        moduleIds: 'deterministic',
        // Better tree shaking
        usedExports: true,
        sideEffects: true,
        // Minimize
        minimize: true,

        // Aggressive chunk merging to reduce file count
        splitChunks: {
          chunks: 'all',
          minSize: 100000, // Merge disparate chunks smaller than 100KB
          maxSize: 2000000, // Allow huge chunks up to 2MB
          maxAsyncRequests: 10,
          maxInitialRequests: 10,
          cacheGroups: {
            default: false,
            vendors: false,
            // Combine all node_modules into a single 'vendor' chunk
            vendor: {
              name: 'vendor',
              test: /[\\/]node_modules[\\/]/,
              chunks: 'all',
              priority: 20,
              enforce: true,
            },
            // Combine shared application code
            common: {
              name: 'common',
              minChunks: 2,
              chunks: 'all',
              priority: 10,
              reuseExistingChunk: true,
              enforce: true,
            },
          },
        },
      };

      // Tree-shake unused exports
      config.optimization.providedExports = true;
      config.optimization.innerGraph = true;
    }

    return config;
  },

  // URL Canonicalization - Redirect www to non-www
  async redirects() {
    return [
      // Redirect www to non-www
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.certiprep.space',
          },
        ],
        destination: 'https://certiprep.space/:path*',
        permanent: true,
      },
    ];
  },

  // Security headers
  async headers() {
    const isDev = process.env.NODE_ENV !== 'production';

    return [
      {
        source: '/(.*)',
        headers: [
          // XSS Protection
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          // Prevent clickjacking
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          // Prevent MIME type sniffing
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          // Referrer policy
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          // Permissions policy
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          // Content Security Policy - Updated to allow GA and AdSense
          {
            key: 'Content-Security-Policy',
            value: isDev
              ? "default-src 'self' 'unsafe-inline' 'unsafe-eval'; img-src 'self' data: blob: https: http:; font-src 'self' https://fonts.gstatic.com data:; connect-src 'self' https:; frame-src 'self' https://accounts.google.com;"
              : "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://www.googletagmanager.com https://www.google-analytics.com https://pagead2.googlesyndication.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https: https://www.google-analytics.com https://www.googletagmanager.com; font-src 'self' https://fonts.gstatic.com data:; connect-src 'self' https://accounts.google.com https://api.openai.com https://api.anthropic.com https://www.google-analytics.com https://analytics.google.com; frame-src 'self' https://accounts.google.com https://googleads.g.doubleclick.net https://www.google.com; frame-ancestors 'none';",
          },
          // HSTS (only in production)
          ...(isDev ? [] : [{
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          }]),
        ],
      },
      {
        source: '/api/admin/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, max-age=0',
          },
        ],
      },
      // API-specific CORS (more restrictive)
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: isDev ? '*' : process.env.NEXTAUTH_URL || 'http://localhost:3000',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization',
          },
        ],
      },
    ];
  },
}

module.exports = nextConfig
