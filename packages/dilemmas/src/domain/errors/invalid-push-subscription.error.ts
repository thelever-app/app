export class InvalidPushSubscriptionError extends Error {
  constructor() {
    super('A push subscription needs an https endpoint and both of its keys');
    this.name = 'InvalidPushSubscriptionError';
  }
}
