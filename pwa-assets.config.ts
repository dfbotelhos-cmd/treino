import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

/*
 * App icons from public/vortex-logo.svg (`npm run icons`).
 * Android (maskable) and iPhone icons get the app's dark background instead of the default white,
 * so no white ring appears when the phone crops the icon into a circle or rounded square.
 *
 * The file names carry the logo's name: a new logo must get NEW file names (change ICON_PREFIX and the
 * names in vite.config.ts and index.html). Phones keep the picture of an icon URL they already know.
 */
const ICON_PREFIX = 'vortex'
const darkFill = { fit: 'contain', background: '#0a0d14' } as const

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.1, resizeOptions: darkFill },
    apple: { ...minimal2023Preset.apple, padding: 0.1, resizeOptions: darkFill },
    transparent: { ...minimal2023Preset.transparent, favicons: [[48, `${ICON_PREFIX}-favicon.ico`]] },
    assetName: (type, size) => {
      const name = { transparent: 'icon', maskable: 'maskable', apple: 'apple-touch-icon' }[type]
      return `${ICON_PREFIX}-${name}-${size.width}x${size.height}.png`
    },
  },
  images: ['public/vortex-logo.svg'],
})
