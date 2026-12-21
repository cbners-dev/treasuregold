import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { ArticleBody } from "@/components/ui/ArticleBody";
import { getPageBySlug, getSettings } from "@/lib/content";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("privacy");
  return {
    title: page?.seoTitle ?? "Privacy Policy",
    description:
      page?.seoDescription ??
      "How Treasure-Gold Academy collects, uses and protects information submitted through this website.",
    alternates: { canonical: "/privacy" },
  };
}

export default async function PrivacyPage() {
  const [page, settings] = await Promise.all([getPageBySlug("privacy"), getSettings()]);

  return (
    <>
      <PageHero
        eyebrow="Privacy"
        title={page?.title ?? "Privacy Policy"}
        subtitle="How we handle information shared through this website, and how parents can ask us to correct or remove it."
        breadcrumb="Privacy Policy"
      />

      <section className="section bg-white">
        <div className="container-x">
          <div className="mx-auto max-w-3xl">
            <Reveal>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-cream-50 px-5 py-4">
                <p className="inline-flex items-center gap-2 text-xs font-semibold text-navy">
                  <ShieldCheck className="h-4 w-4 text-gold-600" />
                  School-reviewed policy
                </p>
                <p className="text-[0.7rem] text-muted">Last updated {formatDate(page?.updatedAt)}</p>
              </div>
            </Reveal>

            <Reveal delay={0.06} className="mt-7 sm:mt-8">
              <ArticleBody
                content={
                  page?.sections.find((section) => section.sectionKey === "body")?.body ??
                  `Treasure-Gold Academy respects the privacy of parents, guardians and pupils who use this website.

## Information we collect
We collect the information you choose to provide through our admission enquiry, online application and contact forms: your name, phone number, optional email address, your child's name, date of birth, gender, current or previous school, programme of interest and any health or other notes you choose to share. If you apply online, you may also upload a birth certificate, report card or other supporting document. We also record when you gave consent to be contacted.

## Documents you upload
Supporting documents are stored privately on the school's server. Only authorised admissions staff can open them, and every download is recorded. We do not publish them or share them with third parties.

## Why we collect it
We use this information only to respond to your enquiry, process your child's application, confirm admission requirements, arrange a visit or continue a conversation you started with the school.

## Who can see it
Enquiries, applications and uploaded documents are stored securely and are available only to authorised school staff who need them. They are never published on the website or sold to third parties.

## How long we keep it
The school retains enquiries and applications for as long as needed to handle the admission conversation or application and for a reasonable period afterwards. You may ask the school to delete your enquiry, application or documents at any time.

## Your choices
You can ask us to correct or delete the information you submitted by calling the school. If a photograph of your child appears on this website and you would like it removed, contact the school and we will act promptly.

## Contact
For any privacy question, please contact the school using the phone numbers on our contact page.`
                }
              />
            </Reveal>

            <Reveal delay={0.1} className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-soft">
              <h2 className="font-display text-xl font-bold text-navy">Questions about this policy?</h2>
              <p className="mt-2 text-sm leading-7 text-muted">
                Call the school on {settings.phonePrimary}
                {settings.phoneSecondary ? ` or ${settings.phoneSecondary}` : ""}. You can also send a message and the team
                will respond.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/contact" className="btn-navy btn-sm">
                  Contact the school <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/admissions" className="btn-outline btn-sm">
                  Admissions
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
