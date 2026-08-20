"use client";

import Image from "next/image";

import MobileAuthShell from "@/components/auth/mobile/mobile-auth-shell";
import { useLocale } from "@/components/providers/locale-provider";
import { MissionTargetIcon, VisionLightbulbIcon } from "./about-feature-icons";
import MobileCertificates from "./mobile-certificates";

function WhyUsItem({ image, title, body }) {
  return (
    <div className="flex flex-col items-center text-center">
      <Image src={image} alt="" width={96} height={96} className="mb-5 h-[92px] w-[92px]" unoptimized />
      <h3 className="mb-2 max-w-[320px] text-[19px] font-bold leading-[1.35] text-[#102233]">{title}</h3>
      <p className="max-w-[340px] text-[14px] font-normal leading-[22px] text-[#6B7280]">{body}</p>
    </div>
  );
}

function AboutFeatureCard({ title, body, icon: Icon }) {
  return (
    <div className="rounded-[20px] bg-[#1277BE] px-6 py-8 text-white">
      <div className="mb-5 flex justify-start text-white">
        <Icon className="h-14 w-14 shrink-0" />
      </div>
      <h3 className="mb-3 text-start text-[22px] font-bold leading-[1.35]">{title}</h3>
      <p className="text-start text-[14px] font-normal leading-[1.7] text-white">{body}</p>
    </div>
  );
}

const whyUsItems = [
  { image: "/assets/images/tag.gif", titleKey: "why_3_title", bodyKey: "why_3_body" },
  { image: "/assets/images/team.gif", titleKey: "why_2_title", bodyKey: "why_2_body" },
  { image: "/assets/images/like.gif", titleKey: "why_1_title", bodyKey: "why_1_body" },
];

export default function MobileAbout() {
  const { direction, t } = useLocale();
  const loc = (key) => t(`pages.about_us.${key}`);

  const introImage = "/assets/images/img.png";

  return (
    <MobileAuthShell backHref="/" title={loc("breadcrumb_current")} mainClassName="pt-0">
      <div className="pb-6" dir={direction}>
        <div className="relative mb-6 h-[311px] w-full overflow-hidden rounded-[24px] bg-[#E7EEF5]">
          <Image
            src={introImage}
            alt={loc("page_title")}
            fill
            className="scale-[1.2] object-cover object-[center_22%] origin-center [-webkit-mask-image:linear-gradient(to_bottom,black_0%,black_38%,rgba(0,0,0,0.6)_58%,transparent_100%)] [mask-image:linear-gradient(to_bottom,black_0%,black_38%,rgba(0,0,0,0.6)_58%,transparent_100%)]"
            unoptimized
          />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,transparent_38%,rgba(255,255,255,0.15)_60%,rgba(255,255,255,0.45)_78%,rgba(255,255,255,0.85)_92%,#ffffff_100%)]" />
        </div>

        <h2 className="mb-2 text-start text-[24px] font-bold leading-[34px] text-[#102233]">{loc("intro_title")}</h2>
        <p className="mb-6 text-start text-[14px] font-normal leading-[22px] text-[#6B7280]">{loc("intro_p1")}</p>
        <p className="text-start text-[14px] font-normal leading-[22px] text-[#6B7280]">{loc("intro_p2")}</p>

        <div className="mt-10 space-y-4">
          <AboutFeatureCard title={loc("mission_title")} body={loc("mission_body")} icon={MissionTargetIcon} />
          <AboutFeatureCard title={loc("vision_title")} body={loc("vision_body")} icon={VisionLightbulbIcon} />
        </div>

        <section className="relative mt-14 pb-10">
          <h2 className="text-center text-[24px] font-bold leading-[34px] text-[#102233]">{loc("why_title")}</h2>
          <p className="mx-auto mt-2 mb-10 max-w-[340px] text-center text-[14px] font-normal leading-[22px] text-[#6B7280]">
            {loc("why_subtitle")}
          </p>
          <div className="space-y-12">
            {whyUsItems.map((item) => (
              <WhyUsItem
                key={item.titleKey}
                image={item.image}
                title={loc(item.titleKey)}
                body={loc(item.bodyKey)}
              />
            ))}
          </div>
        </section>

        <div className="bg-white">
          <MobileCertificates className="bg-transparent pt-2" />
        </div>
      </div>
    </MobileAuthShell>
  );
}
