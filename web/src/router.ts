import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { isSignedIn } from './lib/auth'
import { isOn, type Feature } from './config/features'

// Hash history: S3 + CloudFront have no SPA rewrites, so deep links must not hit the server.
declare module 'vue-router' {
  interface RouteMeta { feature?: Feature; module?: string }
}

const routes: RouteRecordRaw[] = [
  { path: '/', component: () => import('./pages/LandingPage.vue') },
  { path: '/demo', component: () => import('./pages/WizardPage.vue'), meta: { feature: 'demo', module: 'M1 + M2' } },
  { path: '/f/:token', component: () => import('./pages/FieldPage.vue'), meta: { module: 'Mission Day' } }, // team-leader link, no sign-in
  { path: '/login', component: () => import('./pages/LoginPage.vue'), meta: { feature: 'accounts', module: 'M4' } },
  {
    path: '/app',
    component: () => import('./components/AppShell.vue'),
    meta: { feature: 'accounts', module: 'M4' },
    children: [
      { path: '', component: () => import('./pages/DashboardPage.vue'), meta: { module: 'M4' } },
      { path: 'operations', component: () => import('./pages/OperationsPage.vue'), meta: { module: 'M4' } },
      { path: 'operations/new', component: () => import('./pages/WizardPage.vue'), meta: { module: 'M2' } },
      { path: 'operations/:id', component: () => import('./pages/WizardPage.vue'), meta: { module: 'M2' } },
      { path: 'operations/:id/mission', component: () => import('./pages/MissionPage.vue'), meta: { module: 'Mission Day' } },
      { path: 'rosters', component: () => import('./pages/SavedPage.vue'), props: { kind: 'roster' }, meta: { module: 'M4' } },
      { path: 'rules', component: () => import('./pages/SavedPage.vue'), props: { kind: 'rules' }, meta: { module: 'M4' } },
      { path: 'sop', component: () => import('./pages/SopPage.vue'), meta: { feature: 'sop', module: 'M6' } },
      { path: 'settings', component: () => import('./pages/SettingsPage.vue'), meta: { module: 'M4' } },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export const router = createRouter({ history: createWebHashHistory(), routes })

// A route (or any parent) whose module is switched off sends the visitor home; /app needs a signed-in user.
router.beforeEach(async (to) => {
  if (!to.matched.every((r) => isOn(r.meta.feature))) return '/'
  if (to.path.startsWith('/app') && !(await isSignedIn())) return '/login'
  return true
})
