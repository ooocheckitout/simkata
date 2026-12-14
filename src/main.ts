import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import './style.css'
import App from './App.vue'
import HomePage from './pages/HomePage.vue'
import DrillPage from './pages/DrillPage.vue'
import IdentifyPage from './pages/IdentifyPage.vue'
import { drillById } from './components/drills/index.ts'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomePage },
    {
      path: '/drills/:id',
      component: DrillPage,
      props: true,
      beforeEnter: (to) => drillById(String(to.params.id)) !== undefined || '/',
    },
    { path: '/identify', component: IdentifyPage },
    { path: '/drills/lock-to-lock-5', redirect: '/drills/lock-to-lock' },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})

createApp(App).use(router).mount('#app')
