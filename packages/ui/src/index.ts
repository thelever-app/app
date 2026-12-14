/**
 * @thelever-app/ui
 *
 * Design system: the tokens of the TheLever design system as CSS custom properties,
 * imported with `@thelever-app/ui/tokens.css`. `tokens.json` is copied from the design system
 * artifact; `pnpm --filter @thelever-app/ui tokens` regenerates `tokens.css` from it.
 */
export { tokensCss, type DesignTokens } from './tokens-css.ts';
export {
  FACES,
  BEARDS,
  HAIRS,
  PLAYER_COLOR_HEX,
  avatarDataUri,
  avatarSvg,
  faceLayerDataUri,
  hairLayerDataUri,
  type Avatar,
  type Face,
  type Hair,
  type PlayerColor,
} from './faces.ts';
