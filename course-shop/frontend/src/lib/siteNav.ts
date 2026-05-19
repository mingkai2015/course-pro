/** 顶栏「模块」与 /content/:code 的对应（与 Knowledge 模块 code 一致） */
export const TOP_NAV = [
  { key: 'courses', label: '课程', to: '/' },
  { key: 'school', label: '关于学校', to: '/content/INSTITUTION_BRAND' },
  { key: 'faculty', label: '师资团队', to: '/content/FACULTY' },
  { key: 'campus', label: '校区分布', to: '/content/CAMPUS' },
  { key: 'service', label: '学员服务', to: '/content/HOME_SCHOOL_COMMS' },
  { key: 'edu', label: '升学与资源', to: '/content/ONTARIO_EDU' },
] as const;

/** 当前顶栏应高亮的 key（与 TOP_NAV[].key 一致） */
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
