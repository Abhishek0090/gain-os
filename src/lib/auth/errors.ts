/** Thrown by assertUserId() in Server Actions and Route Handlers when there is no session. */
export class UnauthorizedError extends Error {
  constructor() {
    super("Not authenticated");
    this.name = "UnauthorizedError";
  }
}
