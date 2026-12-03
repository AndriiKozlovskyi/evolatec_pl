<template>
  <StoryblokComponent v-if="story" :blok="article" />
</template>

<script setup lang="ts">
const route = useRoute()
const api = useStoryblokApi()
const slug = computed(() => route.path.replace(/^\//, '').replace(/\/$/, ''))
const version = computed(() => route.query._storyblok ? 'draft' : 'published')

const { data: story, error } = await useAsyncData(
  computed(() => `story:${version.value}:${slug.value}`),
  async () => {
    const { data } = await api.get(`cdn/stories/${slug.value}`, { version: version.value })
    if (data.story?.content?.component !== 'article') {
      throw createError({ statusCode: 404 })
    }
    return data.story
  },
)

if (error.value) {
  throw createError({ statusCode: error.value.statusCode === 404 ? 404 : 502, fatal: true })
}

const article = computed(() => ({
  ...story.value?.content,
  _publishedAt: story.value?.first_published_at,
  _modifiedAt: story.value?.published_at,
}))
</script>
