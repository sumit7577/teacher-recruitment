import {
  ArrowRightIcon,
  BellIcon,
  BriefcaseIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";

import Accent from "@/components/site/Accent";
import { cn } from "@/lib/cn";
import type { ProcessStepResp } from "@/networking/types";

/**
 * "One profile. Every vacancy you qualify for." — the teacher's steps (from the
 * panel's process steps for teachers) beside a phone showing what the app does
 * at the step that matters most: the demo class, with its topic, in advance.
 *
 * The step that mentions the demo class is the one drawn as the key step; the
 * phone is an illustration with neutral sample wording, hidden from assistive
 * tech so a screen reader does not read a fake application aloud.
 */
export default function TeacherJourney({ steps }: { steps: ProcessStepResp[] }) {
  const shown = steps
    .filter((step) => step.audience === "teacher" && step.is_published !== false)
    .sort((a, b) => a.order - b.order);
  if (!shown.length) return null;

  return (
    <section className="s-section" aria-labelledby="journey-heading">
      <div className="s-wrap s-journey">
        <div>
          <span className="eyebrow eyebrow-rule">For teachers</span>
          <h2 id="journey-heading" className="s-display s-h2 mt-4 text-ink-1">
            One profile.
            <br />
            Every vacancy you <Accent text="qualify" /> for.
          </h2>
          <p className="s-lede mt-3.5 max-w-[520px]">
            Upload your CV and certificates once. You only see posts that match your qualification, in
            the cities you said you would work in.
          </p>

          <ol className="s-steps">
            {shown.map((step, index) => {
              const key = /demo/i.test(step.title);
              return (
                <li key={step.id} className={cn("s-step", key && "s-step-key")}>
                  <span aria-hidden className="s-step-n">{index + 1}</span>
                  <div>
                    <h3>
                      {step.title}
                      {key ? <span className="s-step-tag">Only here</span> : null}
                    </h3>
                    {step.description ? <p>{step.description}</p> : null}
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="s-journey-cta">
            <Link href="/register?as=teacher" className="btn btn-accent btn-lg">
              Create your profile
              <ArrowRightIcon aria-hidden className="h-4 w-4" />
            </Link>
            <Link href="/jobs" className="btn btn-outline btn-lg">
              Browse vacancies
            </Link>
          </div>
        </div>

        <PhoneMock />
      </div>
    </section>
  );
}

function PhoneMock() {
  return (
    <div aria-hidden className="s-phone-stage">
      <div className="s-phone">
        <div className="s-screen">
          <div className="s-notch" />
          <div className="s-sbar"><span>9:41</span><span>●●● ▮</span></div>
          <div className="s-app-h">
            <small>Good morning</small>
            <b>My applications</b>
          </div>
          <div className="s-app-body">
            <div className="s-acard">
              <div className="flex items-center gap-2.5">
                <span className="avatar avatar-sq tone-0 h-9 w-9 rounded-[10px] text-xs">SS</span>
                <div>
                  <div className="s-acard-t">PGT Physics</div>
                  <div className="s-acard-s">Senior secondary school</div>
                </div>
              </div>
              <div className="s-track"><i /><em /><i /><em /><i /><em /><i className="cur" /><em className="todo" /><i className="todo" /></div>
              <div className="s-track-l"><span>Applied</span><span>Verified</span><span>Shortlist</span><span className="cur">Demo</span><span>Offer</span></div>
              <div className="s-demo-box">
                <div className="s-demo-d"><div><small>MON</small><b>12</b></div></div>
                <p><b>Demo class · 10:30 AM</b>Class XI — Laws of motion. 30 minutes, whiteboard.</p>
              </div>
            </div>
            <div className="s-acard">
              <div className="flex items-center gap-2.5">
                <span className="avatar avatar-sq tone-5 h-9 w-9 rounded-[10px] text-xs">PS</span>
                <div>
                  <div className="s-acard-t">TGT Science</div>
                  <div className="s-acard-s">Public school</div>
                </div>
              </div>
              <div className="s-track"><i /><em /><i className="cur" /><em className="todo" /><i className="todo" /><em className="todo" /><i className="todo" /><em className="todo" /><i className="todo" /></div>
              <div className="s-track-l"><span>Applied</span><span className="cur">Verified</span><span>Shortlist</span><span>Demo</span><span>Offer</span></div>
            </div>
          </div>
          <div className="s-tabbar">
            <span><MagnifyingGlassIcon />Jobs</span>
            <span className="on"><BriefcaseIcon />Applied</span>
            <span><BellIcon />Alerts</span>
            <span><UserIcon />Profile</span>
          </div>
        </div>
      </div>
      <div className="s-notif">
        <span className="s-f-ico s-f-ico-g"><CheckIcon /></span>
        <div>
          <b>You’ve been shortlisted</b>
          <small>PGT Physics — demo class topic inside.</small>
        </div>
      </div>
    </div>
  );
}
