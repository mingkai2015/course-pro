/** Top bar modules ↔ /content/:code (Knowledge module codes) */
export const TOP_NAV = [
  { key: 'courses', label: 'Courses', to: '/' },
  { key: 'school', label: 'About the school', to: '/content/INSTITUTION_BRAND' },
  { key: 'faculty', label: 'Faculty', to: '/content/FACULTY' },
  { key: 'campus', label: 'Campuses', to: '/content/CAMPUS' },
  { key: 'service', label: 'Student services', to: '/content/HOME_SCHOOL_COMMS' },
  { key: 'edu', label: 'Pathways & resources', to: '/content/ONTARIO_EDU' },
] as const;

/** Active top-nav key for current path (matches TOP_NAV[].key) */
export function topNavActiveKey(pathname: string): string {
  if (pathname === '/' || /^\/courses\/\d+$/.test(pathname)) {
    return 'courses';
  }
  if (pathname.startsWith('/content/campus')) {
    return 'campus';
  }
  if (pathname.startsWith('/content/instructor')) {
    return 'faculty';
  }
  if (pathname.startsWith('/content/')) {
    const seg = pathname.slice('/content/'.length).split('/')[0];
    if (!seg || seg === 'page') return '';
    if (seg === 'CAMPUS') return 'campus';
    if (seg === 'FACULTY') return 'faculty';
    if (seg === 'INSTITUTION_BRAND') return 'school';
    if (seg === 'HOME_SCHOOL_COMMS') return 'service';
    if (seg === 'ONTARIO_EDU') return 'edu';
  }
  return '';
}
