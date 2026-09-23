const routes = [];

export function registerRoute(pattern, handler) {
  const paramNames = [];
  const regexPattern = pattern
    .replace(/:([a-zA-Z0-9_]+)/g, (_, paramName) => {
      paramNames.push(paramName);
      return '([^/]+)';
    })
    .replace(/\//g, '\\/');

  const regex = new RegExp(`^${regexPattern}$`);
  routes.push({ pattern, regex, paramNames, handler });
}

export function registerCatchAll(handler) {
  routes.push({ pattern: '*', regex: /.*/, paramNames: [], handler, isCatchAll: true });
}

export function navigate(url, replace = false) {
  if (replace) {
    window.history.replaceState({}, '', url);
  } else {
    window.history.pushState({}, '', url);
  }
  handleRoute();
}

export function handleRoute() {
  const pathname = window.location.pathname || '/';
  const searchParams = new URLSearchParams(window.location.search);

  const normalizedPath = pathname.length > 1 && pathname.endsWith('/')
    ? pathname.slice(0, -1)
    : pathname;

  let matched = null;

  for (const route of routes) {
    if (route.isCatchAll) continue;
    const match = normalizedPath.match(route.regex);
    if (match) {
      const params = {};
      route.paramNames.forEach((name, index) => {
        params[name] = decodeURIComponent(match[index + 1]);
      });
      matched = { route, params };
      break;
    }
  }

  if (!matched) {
    const catchAllRoute = routes.find((r) => r.isCatchAll);
    if (catchAllRoute) {
      matched = { route: catchAllRoute, params: {} };
    }
  }

  window.scrollTo(0, 0);

  if (matched && matched.route.handler) {
    matched.route.handler({
      path: normalizedPath,
      params: matched.params,
      searchParams,
    });
  }

  window.dispatchEvent(new CustomEvent('flyeasy:route-changed', {
    detail: { pathname: normalizedPath, searchParams }
  }));
}

export function initRouter() {
  window.addEventListener('popstate', handleRoute);

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href) return;

    if (
      link.target === '_blank' ||
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      href.startsWith('javascript:') ||
      href.startsWith('#')
    ) {
      return;
    }

    const url = new URL(href, window.location.origin);
    if (url.origin === window.location.origin) {
      e.preventDefault();
      navigate(url.pathname + url.search + url.hash);
    }
  });

  handleRoute();
}
