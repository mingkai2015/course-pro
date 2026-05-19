export default function access(initialState: { currentUser?: API.CurrentUser }) {
  return {
    isAdmin: initialState?.currentUser?.role === 'ADMIN',
  };
}
