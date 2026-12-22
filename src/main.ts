import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import './style.css'
import App from './App.vue'
import HomePage from './pages/HomePage.vue'
import DrillPage from './pages/DrillPage.vue'
import IdentifyPage from './pages/IdentifyPage.vue'
import { DRILLS } from './components/drills/index.ts'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomePage, meta: { fitsWideScreen: true } },
    ...DRILLS.map((drill) => ({ path: `/drills/${drill.id}`, component: DrillPage, props: { drill }, meta: { fitsScreen: true } })),
    { path: '/identify', component: IdentifyPage },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})

createApp(App).use(router).mount('#app')
