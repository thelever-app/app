import loading from './loading.module.css';

interface BoneProps {
  /** How much of the row it takes: «100%», «60%»… */
  readonly width?: string;
  /** Its height in pixels: a line of text a little shorter than its line. */
  readonly height?: number;
  /** A whole piece, with the corners of a card, instead of a line of text. */
  readonly block?: boolean;
}

/** The shape of a line or a piece that is loading, in the place it will take. */
export function Bone({ width = '100%', height, block = false }: BoneProps) {
  return (
    <span
      aria-hidden="true"
      className={block ? loading.block : loading.bone}
      style={{ width, height }}
    />
  );
}
