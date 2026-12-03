<script setup lang="ts">
import languageAlternates from './scripts/language-alternates.json'

const route = useRoute()
const alternateByPath: Record<string, { de: string; en: string }> = languageAlternates

useHead(() => {
  const path = route.path.replace(/\/$/, '') || '/'
  const alternate = alternateByPath[path]
  if (!alternate) return {}

  const de = `https://evolatec.de${alternate.de}`
  return {
    link: [
      { rel: 'alternate', hreflang: 'pl', href: `https://evolatec.pl${path}` },
      { rel: 'alternate', hreflang: 'de', href: de },
      { rel: 'alternate', hreflang: 'en', href: `https://evolatec.de${alternate.en}` },
      { rel: 'alternate', hreflang: 'x-default', href: de },
    ],
  }
})
</script>

<template>
  <div class="bg-surface text-on-surface font-body-md overflow-x-clip">
    <NuxtLoadingIndicator />
    <TopNavBar />
    <main class="pt-20">
      <NuxtPage />
    </main>
    <Footer />
    <CookieBanner />
    <FloatingContact />
  </div>
</template>
