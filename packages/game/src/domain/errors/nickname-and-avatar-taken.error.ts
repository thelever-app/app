export class NicknameAndAvatarTakenError extends Error {
  constructor(nickname: string, face: string, hair: string, color: string) {
    super(`someone called ${nickname} already has the avatar ${face} ${hair} ${color}`);
    this.name = 'NicknameAndAvatarTakenError';
  }
}
