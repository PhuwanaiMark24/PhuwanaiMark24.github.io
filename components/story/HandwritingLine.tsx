import { forwardRef } from "react";
import Image from "next/image";

type HandwritingLineProps = {
  src: string;
  width: number;
  height: number;
  text: string;
  className?: string;
  style?: React.CSSProperties;
};

// One line of the Owner's handwriting: a transparent picture of the ink. The
// scene puts it on the page (`className` and `style` say where and how it is
// turned) and GSAP wipes it open from left to right through the ref, by moving
// the picture's `clip-path`. The words are real text for a screen reader
// (`sr-only`); the picture itself is hidden from it (`aria-hidden`). With no
// `clip-path` set the whole line shows, which is the still state.
const HandwritingLine = forwardRef<HTMLDivElement, HandwritingLineProps>(
  function HandwritingLine({ src, width, height, text, className = "", style }, ref) {
    return (
      <div ref={ref} data-hand-line className={className} style={style}>
        <p className="sr-only">{text}</p>
        <Image
          src={src}
          alt=""
          width={width}
          height={height}
          aria-hidden="true"
          loading="lazy"
          className="h-auto w-full"
        />
      </div>
    );
  },
);

export default HandwritingLine;
