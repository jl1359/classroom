// Extend Express.User to include our custom fields.
// This resolves the TypeScript conflict between Passport's req.user
// and our AuthRequest.user (AuthUser) interface.
declare namespace Express {
  interface User {
    id: string;
    email: string;
    role: string;
    name?: string;
    avatar?: string | null;
    googleId?: string | null;
  }
}
