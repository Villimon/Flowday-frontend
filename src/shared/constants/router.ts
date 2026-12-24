export enum AppRoutes {
  MAIN = 'main',
  TODOS = 'todos',
  PRIVACY = 'privacy',
  CONSENT = 'consent',
  NOT_FOUND = 'not_found',
}

export const getRouteMain = () => '/';
export const getRouteTodos = () => '/todos';
export const getRoutePrivacy = () => '/privacy';
export const getRouteConsent = () => '/consent';

export const AppRouteByPathPattern: Record<string, AppRoutes> = {
  [getRouteMain()]: AppRoutes.MAIN,
  [getRouteTodos()]: AppRoutes.TODOS,
  [getRoutePrivacy()]: AppRoutes.PRIVACY,
  [getRouteConsent()]: AppRoutes.CONSENT,
};
