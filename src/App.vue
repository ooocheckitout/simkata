<script setup lang="ts">
import { useRoute } from 'vue-router'
import { useAuth } from './composables/useAuth.ts'
import { logConnections } from './composables/logConnections.ts'
import WheelStatus from './components/WheelStatus.vue'
import ArrowLeftIcon from './components/icons/ArrowLeftIcon.vue'

const { user, authReady, signIn, signOut } = useAuth()
const route = useRoute()
logConnections()
</script>

<template>
  <div class="flex flex-col" :class="[route.meta.fitsScreen ? 'h-[calc(100dvh/var(--zoom))]' : 'min-h-[calc(100dvh/var(--zoom))]', route.meta.fitsWideScreen && 'fit:h-[calc(100dvh/var(--zoom))]']">
    <header class="relative flex min-h-20 shrink-0 flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-10 short:min-h-14 short:py-2">
      <div id="header-center" class="absolute left-1/2 hidden -translate-x-1/2 lg:block"></div>
      <div class="flex items-center gap-3 sm:gap-6">
        <RouterLink to="/" class="font-display text-[22px] font-semibold tracking-tight hover:text-accent" aria-label="simkata, all drills">sim<span class="text-accent">kata</span></RouterLink>
        <RouterLink
          v-if="route.path !== '/'"
          to="/"
          class="flex items-center gap-2 rounded-full border border-line py-2 pr-3 pl-3 text-sm text-soft hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-accent sm:pr-3.5"
          aria-label="Drills"
        >
          <ArrowLeftIcon class="size-4" />
          <span class="hidden sm:inline">Drills</span>
        </RouterLink>
        <div id="header-actions"></div>
      </div>
      <div v-if="authReady" class="flex items-center gap-3 text-sm">
        <template v-if="user">
          <img v-if="user.photoURL" :src="user.photoURL" alt="" referrerpolicy="no-referrer" class="size-7 rounded-full" />
          <span class="hidden sm:inline">{{ user.displayName }}</span>
          <button class="text-soft hover:text-accent" @click="signOut">Sign out</button>
        </template>
        <button v-else class="rounded-full border border-line px-3.5 py-2 hover:text-accent" @click="signIn">Sign in<span class="hidden sm:inline"> with Google</span></button>
      </div>
    </header>
    <RouterView />
    <WheelStatus />
  </div>
</template>
