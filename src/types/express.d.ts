// Extend Express Request interface to include user property
declare namespace Express {
  export interface Request {
    user?: {
      userId: string;
      email: string;
    };
  }
}
