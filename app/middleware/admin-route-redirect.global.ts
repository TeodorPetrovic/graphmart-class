const legacyAdminRoutes: Record<string, string> = {
  '/analytics': '/admin/analytics',
  '/fraud': '/admin/fraud',
  '/logistics': '/admin/logistics',
  '/model': '/admin/model',
  '/sync': '/admin/sync',
  '/present': '/admin/present',
}

export default defineNuxtRouteMiddleware((to) => {
  const adminDestination = legacyAdminRoutes[to.path]
  if (adminDestination) {
    return navigateTo({ path: adminDestination, query: to.query, hash: to.hash }, { redirectCode: 301, replace: true })
  }

  if (to.path === '/lab' || to.path.startsWith('/lab/')) {
    return navigateTo(to.fullPath.replace(/^\/lab/, '/admin/lab'), { redirectCode: 301, replace: true })
  }

  if (to.path === '/shop') {
    return navigateTo({ path: '/catalog', query: to.query, hash: to.hash }, { redirectCode: 301, replace: true })
  }

  if (to.path.startsWith('/shop/')) {
    return navigateTo(to.fullPath.replace(/^\/shop\//, '/products/'), { redirectCode: 301, replace: true })
  }
})
