/**
 * @thelever-app/avatar
 *
 * The avatar of a person, which the Game and the Dilemmas contexts share: a face, a hair and a
 * colour, each from its closed list.
 */
export {
  AvatarVO,
  AVATAR_FACES,
  AVATAR_HAIRS,
  PLAYER_COLORS,
  type AvatarFace,
  type AvatarHair,
  type PlayerColor,
} from './avatar.vo.ts';
export { InvalidAvatarError } from './invalid-avatar.error.ts';
