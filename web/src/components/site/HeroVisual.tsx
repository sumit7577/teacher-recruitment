import {
  AcademicCapIcon,
  CalendarIcon,
  CheckIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import Image from "next/image";

import hero from "../../../public/images/hero-classroom.jpg";

/**
 * The hero's picture: a photograph in an arch, two cards floating over it that
 * show what the office actually does (documents checked, a demo class fixed),
 * and a slowly turning seal.
 *
 * The floating cards are an illustration of the app, not data — so they carry
 * neutral sample wording and are hidden from assistive tech; the photograph has
 * the alt text. The seal names the year only when the panel has set one.
 *
 * The photo is bundled (static import) rather than hot-linked, so it goes
 * through next/image's resizing and never depends on a third-party CDN.
 */
export default function HeroVisual({ since }: { since: number | null }) {
  const ring = (since ? `Placing teachers · since ${since} · ` : "Placing teachers · documents verified · ").toUpperCase();

  return (
    <div className="s-hero-visual">
      <div aria-hidden className="s-arch-ghost" />
      <div aria-hidden className="s-dots" />
      <div className="s-arch">
        <Image
          src={hero}
          alt="A teacher with her class"
          fill
          preload
          sizes="(min-width: 1024px) 470px, (min-width: 520px) 470px, 90vw"
          placeholder="blur"
        />
      </div>

      <div aria-hidden className="s-seal">
        <div className="s-seal-bg" />
        <svg className="s-seal-ring" viewBox="0 0 120 120" focusable="false">
          <defs>
            <path id="s-seal-circle" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
          </defs>
          <text>
            <textPath href="#s-seal-circle" textLength="284" lengthAdjust="spacing">
              {ring}
            </textPath>
          </text>
        </svg>
        <div className="s-seal-core">
          <AcademicCapIcon />
        </div>
      </div>

      <div aria-hidden className="s-float s-f-docs">
        <div className="s-f-head">
          <span className="s-f-ico s-f-ico-g"><ShieldCheckIcon /></span>
          <div>
            <div className="s-f-title">Documents verified</div>
            <div className="s-f-sub">Checked against originals</div>
          </div>
        </div>
        <ul className="s-f-checks">
          {["Degree", "B.Ed", "CTET", "Experience letter"].map((item) => (
            <li key={item}>
              {item}
              <span><CheckIcon /></span>
            </li>
          ))}
        </ul>
      </div>

      <div aria-hidden className="s-float s-float-2 s-f-demo">
        <div className="s-f-head">
          <span className="s-f-ico s-f-ico-a"><CalendarIcon /></span>
          <div>
            <div className="s-f-title">Demo class fixed</div>
            <div className="s-f-sub">Date and time in the app</div>
          </div>
        </div>
        <div className="s-f-topic">
          <b>Class XI · Laws of motion</b>
          Topic and grade shared a week ahead.
        </div>
      </div>
    </div>
  );
}
