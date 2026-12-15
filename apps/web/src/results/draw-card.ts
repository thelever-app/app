import type { AvatarDto } from '@thelever-app/protocol';
import mascotCelebrating from '../assets/brand/mascot-celebrating.svg';
import { avatarUri } from '../avatar/avatar.tsx';
import { iconUrl, type IconName } from '../components/icon.tsx';
import type { CardContent } from './card-content.ts';
import {
  DESIGN_WIDTH,
  layoutCard,
  type Font,
  type Ink,
  type Measure,
  type Paint,
} from './card-layout.ts';

/** A vertical image for the stories of a phone: the card of the design, four times its size. */
export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;
const SCALE = CARD_WIDTH / DESIGN_WIDTH;
const STRIPES = 14;

interface Palette {
  readonly display: string;
  readonly text: string;
  /** The colour of a role or a token, as the page has it. */
  readonly color: (ink: Ink | 'bg') => string;
}

const COLORS: Readonly<Record<Ink | 'bg', readonly [token: string, fallback: string]>> = {
  bg: ['--color-bg', '#FBF6EC'],
  ink: ['--color-ink', '#17140F'],
  muted: ['--color-ink-muted', '#5E574B'],
  primary: ['--color-primary', '#FFD23F'],
  surface: ['--color-surface', '#F1E9D8'],
  border: ['--color-border', '#E2D8C3'],
};

/** The colours and fonts of the card, read from the tokens of the design, so the image matches the app. */
function paletteOf(): Palette {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    display: token('--font-display', "'Barlow Condensed', sans-serif"),
    text: token('--font-text', 'Barlow, sans-serif'),
    color: (ink) => {
      const [name, fallback] = COLORS[ink] ?? [ink, '#1358DE'];
      return token(name, fallback);
    },
  };
}

/** The avatars, the symbols and La Palanca the card draws, loaded before it draws anything. */
interface Images {
  readonly faces: ReadonlyMap<string, HTMLImageElement>;
  readonly icons: ReadonlyMap<IconName, HTMLImageElement>;
  readonly mascot: HTMLImageElement | undefined;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`the image ${src.slice(0, 32)} did not load`));
    image.src = src;
  });
}

/** Each avatar is drawn once, whole, in its colour. */
function keyOf({ face, hair, color }: AvatarDto): string {
  return `${face}|${hair}|${color}`;
}

async function imagesOf(paints: readonly Paint[]): Promise<Images> {
  const faces = new Map<string, HTMLImageElement>();
  const icons = new Map<IconName, HTMLImageElement>();
  let mascot: HTMLImageElement | undefined;
  const avatars = new Map(
    paints.flatMap((paint) =>
      paint.kind === 'avatar' ? [[keyOf(paint.avatar), paint.avatar]] : [],
    ),
  );
  const symbols = new Set(paints.flatMap((paint) => (paint.kind === 'icon' ? [paint.icon] : [])));
  await Promise.all([
    ...[...avatars].map(async ([key, avatar]) => {
      faces.set(key, await loadImage(avatarUri(avatar)));
    }),
    ...[...symbols].map(async (icon) => {
      icons.set(icon, await loadImage(iconUrl(icon)));
    }),
    loadImage(mascotCelebrating).then((image) => {
      mascot = image;
    }),
  ]);
  return { faces, icons, mascot };
}

/** A canvas only draws a web font once the page has it: the ones the card writes with, first. */
async function fontsFor(palette: Palette): Promise<void> {
  const fonts = (document as Partial<Document>).fonts;
  if (!fonts) return;
  await Promise.all(
    [
      `500 16px ${palette.text}`,
      `600 16px ${palette.text}`,
      `600 16px ${palette.display}`,
      `700 16px ${palette.display}`,
    ].map((font) => fonts.load(font).catch(() => [])),
  );
}

function fontOf({ family, weight, size }: Font, palette: Palette): string {
  return `${weight} ${size * SCALE}px ${family === 'display' ? palette.display : palette.text}`;
}

/** The spacing between letters, where the canvas can; where it cannot, the text is only narrower. */
function spaced(context: CanvasRenderingContext2D, font: Font): void {
  if ('letterSpacing' in context) context.letterSpacing = `${font.spacing * font.size * SCALE}px`;
}

/** How wide a line is on this canvas, in the units of the design. */
function measureOn(context: CanvasRenderingContext2D, palette: Palette): Measure {
  return (line, font) => {
    context.font = fontOf(font, palette);
    spaced(context, font);
    return context.measureText(line).width / SCALE;
  };
}

/**
 * Draws the card on the whole canvas: the stripes of the track on top, what it says between the
 * safe zones of a story and, at its foot, the invitation with «thelever.app» and La Palanca. The
 * fonts load first, to measure with them, and the images next, so it resolves once all is drawn.
 * A card the player no longer wants by then, as when they hide their vote meanwhile, is not drawn.
 */
export async function drawCard(
  context: CanvasRenderingContext2D,
  content: CardContent,
  myVote: string,
  stillWanted: () => boolean = () => true,
): Promise<void> {
  const palette = paletteOf();
  await fontsFor(palette);
  const { paints } = layoutCard(content, myVote, measureOn(context, palette));
  const images = await imagesOf(paints);
  if (!stillWanted()) return;

  context.save();
  context.fillStyle = palette.color('bg');
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  stripes(context, palette);
  context.textBaseline = 'middle';
  for (const paint of paints) paintOne(context, paint, palette, images);
  context.restore();
}

/** The yellow and ink stripes of a level crossing along the top, as `135deg` draws them. */
function stripes(context: CanvasRenderingContext2D, palette: Palette): void {
  const height = STRIPES * SCALE;
  const period = 20 * Math.SQRT2 * SCALE;
  context.fillStyle = palette.color('ink');
  context.fillRect(0, 0, CARD_WIDTH, height);
  context.fillStyle = palette.color('primary');
  for (let x = -height; x < CARD_WIDTH + height; x += period) {
    context.beginPath();
    context.moveTo(x + height, 0);
    context.lineTo(x + height + period / 2, 0);
    context.lineTo(x + period / 2, height);
    context.lineTo(x, height);
    context.closePath();
    context.fill();
  }
}

function paintOne(
  context: CanvasRenderingContext2D,
  paint: Paint,
  palette: Palette,
  images: Images,
): void {
  const at = (value: number) => value * SCALE;
  switch (paint.kind) {
    case 'text': {
      context.font = fontOf(paint.font, palette);
      spaced(context, paint.font);
      context.fillStyle = palette.color(paint.color);
      context.textAlign = paint.align;
      context.fillText(paint.text, at(paint.x), at(paint.top + paint.lineHeight / 2));
      context.textAlign = 'left';
      return;
    }
    case 'box': {
      context.fillStyle = palette.color(paint.color);
      context.beginPath();
      context.roundRect(
        at(paint.x),
        at(paint.top),
        at(paint.width),
        at(paint.height),
        at(paint.radius),
      );
      context.fill();
      return;
    }
    case 'bar': {
      const radius = at(paint.height) / 2;
      const track = () => {
        context.beginPath();
        context.roundRect(at(paint.x), at(paint.top), at(paint.width), at(paint.height), radius);
      };
      context.fillStyle = palette.color('border');
      track();
      context.fill();
      context.save();
      track();
      context.clip();
      context.fillStyle = palette.color(paint.color);
      context.fillRect(
        at(paint.x),
        at(paint.top),
        (at(paint.width) * paint.percent) / 100,
        at(paint.height),
      );
      context.restore();
      return;
    }
    case 'avatar': {
      // The ring is inside the size of the avatar, so it takes no more room than the layout gives it.
      const ring = at(paint.ring);
      const x = at(paint.x) + ring;
      const y = at(paint.top) + ring;
      const size = at(paint.size) - ring * 2;
      if (ring > 0) {
        context.fillStyle = palette.color('ink');
        context.beginPath();
        context.arc(x + size / 2, y + size / 2, size / 2 + ring, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = palette.color(`--color-player-${paint.avatar.color}`);
      context.beginPath();
      context.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
      context.fill();
      const face = images.faces.get(keyOf(paint.avatar));
      if (!face) return;
      // The body reaches the edges of the drawing: the circle cuts it, as in the app.
      context.save();
      context.clip();
      context.drawImage(face, x, y, size, size);
      context.restore();
      return;
    }
    case 'icon': {
      const icon = images.icons.get(paint.icon);
      if (!icon) return;
      const size = Math.round(at(paint.size));
      context.drawImage(tinted(icon, size, palette.color(paint.color)), at(paint.x), at(paint.top));
      return;
    }
    case 'mascot': {
      if (!images.mascot) return;
      context.drawImage(images.mascot, at(paint.x), at(paint.top), at(paint.size), at(paint.size));
      return;
    }
  }
}

/** A symbol of the app in one colour: the SVG is black, so it is painted over within its shape. */
function tinted(image: HTMLImageElement, size: number, color: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.drawImage(image, 0, 0, size, size);
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = color;
  context.fillRect(0, 0, size, size);
  return canvas;
}

export { tokenOf } from './card-layout.ts';
