export class InvalidAvatarError extends Error {
  constructor(face: string, hair: string, color: string) {
    super(`there is no avatar with the face ${face}, the hair ${hair} and the color ${color}`);
    this.name = 'InvalidAvatarError';
  }
}
