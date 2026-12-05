import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { isOn, type Feature } from './config/features'

// Hash history: S3 + CloudFront have no SPA rewrites, so deep links must not hit the server.
declare module 'vue-router' {
  interface RouteMeta { feature?: Feature; module?: string }
}

const routes: RouteRecordRaw[] = [
  { path: '/', component: () => import('./pages/LandingPage.vue') },
  { path: '/demo', component: () => import('./pages/WizardPage.vue'), meta: { feature: 'demo', module: 'M1 + M2' } },
  { path: '/login', component: () => import('./pages/PlannedPage.vue'), meta: { feature: 'accounts', module: 'M4' } },
  { path: '/join/:token', component: () => import('./pages/PlannedPage.vue'), meta: { feature: 'signupLink', module: 'M5' } },
  {
    path: '/app',
    component: () => import('./components/AppShell.vue'),
    meta: { feature: 'accounts', module: 'M4' },
    children: [
      { path: '', component: () => import('./pages/PlannedPage.vue'), meta: { module: 'M4' } },
      { path: 'operations/new', component: () => import('./pages/WizardPage.vue'), meta: { module: 'M2' } },
      { path: 'rosters', component: () => import('./pages/PlannedPage.vue'), meta: { feature: 'rosterImport', module: 'M5' } },
      { path: 'rules', component: () => import('./pages/PlannedPage.vue'), meta: { feature: 'hardRules', module: 'M3a' } },
      { path: 'sop', component: () => import('./pages/PlannedPage.vue'), meta: { feature: 'sop', module: 'M6' } },
      { path: 'settings', component: () => import('./pages/PlannedPage.vue'), meta: { module: 'M4' } },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export const router = createRouter({ history: createWebHashHistory(), routes })

// A route (or any parent) whose module is switched off sends the visitor home.
router.beforeEach((to) => (to.matched.every((r) => isOn(r.meta.feature)) ? true : '/'))
