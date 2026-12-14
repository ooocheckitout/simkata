<script setup lang="ts">
import { useAuth } from './composables/useAuth.ts'

const { user, authReady, signIn, signOut } = useAuth()
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <header class="flex min-h-20 flex-wrap items-center justify-between gap-4 px-10 py-4">
      <RouterLink to="/" class="font-display text-[22px] font-semibold tracking-tight hover:text-accent" aria-label="simkata, all drills">simkata</RouterLink>
      <div v-if="authReady" class="flex items-center gap-3 text-sm">
        <template v-if="user">
          <img v-if="user.photoURL" :src="user.photoURL" alt="" referrerpolicy="no-referrer" class="size-7 rounded-full" />
          <span class="hidden sm:inline">{{ user.displayName }}</span>
          <button class="text-soft hover:text-accent" @click="signOut">Sign out</button>
        </template>
        <button v-else class="rounded-full border border-line px-3.5 py-2 hover:text-accent" @click="signIn">Sign in with Google</button>
      </div>
    </header>
    <RouterView />
  </div>
</template>
