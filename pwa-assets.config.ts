import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

/*
 * App icons from public/icon.svg (`npm run icons`).
 * Android (maskable) and iPhone icons get the app's dark background instead of the default white,
 * so no white ring appears when the phone crops the icon into a circle or rounded square.
 */
const darkFill = { fit: 'contain', background: '#0a0d14' } as const

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.1, resizeOptions: darkFill },
    apple: { ...minimal2023Preset.apple, padding: 0.1, resizeOptions: darkFill },
  },
  images: ['public/icon.svg'],
})
