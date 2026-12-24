/**
 * Treasure-Gold Academy — database seed
 *
 * Safe to run more than once:
 *   - existing pages, sections and items are left untouched
 *   - programmes and gallery photos are only created when missing
 *   - the first admin account is created only if it does not exist
 *
 * Nothing here invents school facts. Every statement below comes from the
 * school's own admission flyer or is a general description of the published
 * stages. No fees, founding dates, awards, results, testimonials or staff
 * names are invented.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const now = new Date();

/* -------------------------------------------------------------------------- */
/* Content                                                                    */
/* -------------------------------------------------------------------------- */

const pages = [
  {
    slug: "home",
    title: "Home",
    seoTitle: "Treasure-Gold Academy | Growing Bright Minds. Building Godly Character.",
    seoDescription:
      "Treasure-Gold Academy, Igoba, Akure North, Ondo State. A caring learning community for Nursery, Primary (Grade 1–5) and Junior Secondary (JSS 1–3).",
    sections: [
      {
        sectionKey: "hero",
        eyebrow: "Welcome to Treasure-Gold Academy",
        heading: "Growing Bright Minds. Building Godly Character.",
        subheading:
          "A caring learning community in Igoba, Akure North, committed to academic excellence, discipline, creativity, and values that prepare children for a brighter tomorrow.",
        imageUrl: "/images/students-group.jpg",
        imageAlt: "Pupils of Treasure-Gold Academy together in school uniform",
        buttonLabel: "Enquire About Admission",
        buttonUrl: "/admissions",
        secondaryLabel: "Explore Our School",
        secondaryUrl: "/about",
      },
      {
        sectionKey: "promises",
        heading: "A school built around your child",
        items: [
          {
            label: "Qualified, caring teachers",
            description: "Teaching shaped by care, patience and high expectations.",
            icon: "users",
          },
          {
            label: "Safe, conducive learning",
            description: "A secure environment where children can focus and flourish.",
            icon: "shield",
          },
          {
            label: "Discipline & character",
            description: "Godly values, respect and responsibility in everyday school life.",
            icon: "heart",
          },
          {
            label: "Creative, enjoyable learning",
            description: "Lessons that encourage curiosity, confidence and participation.",
            icon: "lightbulb",
          },
        ],
      },
      {
        sectionKey: "welcome",
        eyebrow: "Welcome to our school",
        heading: "A Place to Learn, Grow and Shine",
        subheading: "We partner with parents to give every child a strong academic and moral foundation.",
        body: "At Treasure-Gold Academy, every child is known, guided and encouraged. Our teachers combine clear academic expectations with the care and patience children need to build confidence.\n\nWe believe education is more than passing examinations. It is about forming character, nurturing curiosity and helping each child discover the potential God has placed within them.",
        imageUrl: "/images/school-gathering.jpg",
        imageAlt: "Pupils and staff gathered at a Treasure-Gold Academy school event",
        buttonLabel: "Discover Our Story",
        buttonUrl: "/about",
      },
      {
        sectionKey: "programmes",
        eyebrow: "Academics",
        heading: "Our Academic Programmes",
        subheading: "A clear pathway from a child's first classroom to confident junior secondary learning.",
      },
      {
        sectionKey: "why",
        eyebrow: "Why families choose us",
        heading: "Why Parents Choose Us",
        subheading: "Families choose a school for many reasons. These are the commitments that shape everyday life here.",
        imageUrl: "/images/computer-room.jpg",
        imageAlt: "Pupils learning with computers in the school computer room",
        items: [
          {
            label: "Caring teachers",
            description: "Staff who know their pupils and take time to support them.",
            icon: "users",
          },
          {
            label: "A safe learning environment",
            description: "A secure, conducive setting for learning and play.",
            icon: "shield",
          },
          {
            label: "Discipline with dignity",
            description: "Clear expectations, respectful relationships and consistent guidance.",
            icon: "heart",
          },
          {
            label: "Confidence through creativity",
            description: "Opportunities to explore, create and express ideas.",
            icon: "palette",
          },
          {
            label: "Individual attention",
            description: "Classroom practice that recognises children learn at different paces.",
            icon: "smile",
          },
          {
            label: "Values for life",
            description: "Godly character, honesty, responsibility and service.",
            icon: "crown",
          },
        ],
      },
      {
        sectionKey: "motto",
        eyebrow: "Our motto",
        heading: "God Is Our Knowledge Instructor",
        body: "Our motto reminds us that true knowledge is pursued with humility and guided by God. It shapes the tone of our school: reverent, disciplined, curious and hopeful.",
      },
      {
        sectionKey: "gallery",
        eyebrow: "Life at school",
        heading: "A Glimpse of School Life",
        subheading: "Classrooms, the computer room, play, and the moments that make our community.",
      },
      {
        sectionKey: "news",
        eyebrow: "News & updates",
        heading: "Latest from the School",
        subheading: "Announcements, events and notices from Treasure-Gold Academy.",
      },
      {
        sectionKey: "cta",
        heading: "Ready to Join Our Community?",
        subheading:
          "Tell us about your child and the stage you are considering. Our team will guide you through the admission enquiry process.",
      },
    ],
  },
  {
    slug: "about",
    title: "About Us",
    seoTitle: "About Our School",
    seoDescription:
      "Learn about Treasure-Gold Academy in Igoba, Akure North, Ondo State — our values, approach to learning and caring community.",
    sections: [
      {
        sectionKey: "hero",
        eyebrow: "About us",
        heading: "A Caring Community, A Strong Foundation",
        subheading:
          "Treasure-Gold Academy is a values-led school in Igoba, Akure North, Ondo State, where children are known, guided and encouraged to shine.",
        imageUrl: "/images/students-group.jpg",
        imageAlt: "Treasure-Gold Academy pupils together",
      },
      {
        sectionKey: "overview",
        eyebrow: "Our school",
        heading: "A Place to Learn, Grow and Shine",
        body: "Treasure-Gold Academy is a caring learning community committed to academic excellence, discipline, creativity, and values that prepare children for a brighter tomorrow. We provide education across Nursery/Pre-School, Primary School (Grade 1–5), and Junior Secondary School (JSS 1–3).\n\nLocated in Igoba, Akure North, Ondo State, the school provides a safe, secure and conducive learning environment where children can grow academically, morally and spiritually. Our teachers work closely with parents so that home and school support the same values.\n\n## Our promise\nWe will know your child, teach with care, keep our expectations clear, and communicate honestly with you about their progress.",
        imageUrl: "/images/classroom-activity.jpg",
        imageAlt: "Pupils engaged in a classroom activity at Treasure-Gold Academy",
      },
      {
        sectionKey: "vision",
        heading: "Our Vision",
        body: "To be a leading institution that nurtures God-fearing, disciplined and academically excellent individuals who contribute positively to society.",
      },
      {
        sectionKey: "mission",
        heading: "Our Mission",
        body: "To provide quality, value-based education in a safe and conducive environment that develops the intellectual, moral, spiritual and physical potential of every child.",
      },
      {
        sectionKey: "values",
        eyebrow: "What we stand for",
        heading: "Our Core Values",
        subheading: "The convictions that shape our classrooms, our relationships and our expectations of one another.",
        items: [
          { label: "Godliness", description: "Reverence for God and a conscience shaped by truth.", icon: "crown" },
          { label: "Excellence", description: "Doing one's best with diligence and integrity.", icon: "trophy" },
          { label: "Discipline", description: "Self-control, punctuality and respect for others.", icon: "shield" },
          { label: "Integrity", description: "Honesty and accountability in words and actions.", icon: "check" },
          { label: "Compassion", description: "Kindness and service to those around us.", icon: "hands" },
          { label: "Curiosity", description: "A love of learning and thoughtful questioning.", icon: "lightbulb" },
        ],
      },
      {
        sectionKey: "approach",
        eyebrow: "Our approach",
        heading: "Learning with Purpose and Care",
        subheading: "A balanced education attends to the mind, the character and the confidence of each child.",
        items: [
          { label: "Teaching with clarity", description: "Lessons explained step by step, with time for questions.", icon: "book" },
          { label: "Practice and feedback", description: "Regular exercises that show pupils what to improve.", icon: "pencil" },
          { label: "Reading and communication", description: "Attention to reading, writing and spoken confidence.", icon: "book" },
          { label: "Technology with purpose", description: "Computer-room learning that supports the curriculum.", icon: "laptop" },
          { label: "Creativity and play", description: "Music, art and activity that make learning memorable.", icon: "palette" },
          { label: "Character and service", description: "Opportunities to practise responsibility and care.", icon: "hands" },
        ],
      },
    ],
  },
  {
    slug: "academics",
    title: "Academics",
    seoTitle: "Academics",
    seoDescription:
      "Nursery, Primary and Junior Secondary programmes at Treasure-Gold Academy, Igoba, Akure North, Ondo State.",
    sections: [
      {
        sectionKey: "hero",
        eyebrow: "Academics",
        heading: "Learning That Builds Confidence",
        subheading:
          "A thoughtful pathway through Nursery, Primary and Junior Secondary, with strong foundations and caring teaching at every stage.",
        imageUrl: "/images/classroom-activity.jpg",
        imageAlt: "Classroom activity at Treasure-Gold Academy",
      },
      {
        sectionKey: "intro",
        eyebrow: "Our programmes",
        heading: "Every Stage, Carefully Planned",
        body: "Our classes are organised into three stages so that teaching, expectations and care are matched to each child's development. Children are known individually, encouraged to ask questions, and supported to grow in confidence alongside their academic work.\n\nFor the confirmed subject list, timetable and current class arrangements at any stage, please speak with the school office.",
      },
      {
        sectionKey: "approach",
        eyebrow: "How we teach",
        heading: "Support for the Whole Child",
        subheading: "Academic work is only one part of school life. We also nurture character, creativity and confidence.",
        items: [
          { label: "Teaching with clarity", description: "Lessons explained step by step, with time for questions.", icon: "book" },
          { label: "Practice and feedback", description: "Regular exercises that show pupils what to improve.", icon: "pencil" },
          { label: "Reading and communication", description: "Attention to reading, writing and spoken confidence.", icon: "book" },
          { label: "Technology with purpose", description: "Computer-room learning that supports the curriculum.", icon: "laptop" },
          { label: "Creativity and play", description: "Music, art and activity that make learning memorable.", icon: "palette" },
          { label: "Character and service", description: "Opportunities to practise responsibility and care.", icon: "hands" },
        ],
      },
    ],
  },
  {
    slug: "admissions",
    title: "Admissions",
    seoTitle: "Admissions",
    seoDescription:
      "Enquire about admission to Treasure-Gold Academy — Nursery, Primary Grade 1–5 and Junior Secondary JSS 1–3 in Igoba, Akure North, Ondo State.",
    sections: [
      {
        sectionKey: "hero",
        eyebrow: "Admissions",
        heading: "Begin Your Child's Journey With Us",
        subheading:
          "We are glad you are considering Treasure-Gold Academy. Tell us a little about your child and our team will guide you through the next steps.",
        imageUrl: "/images/students-group.jpg",
        imageAlt: "Pupils at Treasure-Gold Academy",
      },
      {
        sectionKey: "how",
        eyebrow: "How it works",
        heading: "A Simple Enquiry Process",
        subheading: "Four clear steps from your first question to your child's first day.",
        items: [
          {
            label: "Send an enquiry",
            description: "Use the form on this page or call the school. Tell us the stage you are considering.",
            icon: "pencil",
          },
          {
            label: "Speak with our team",
            description: "We will contact you using your preferred method to discuss your child and answer questions.",
            icon: "users",
          },
          {
            label: "Visit the school",
            description: "Arrange a visit to see the environment and meet the team.",
            icon: "map",
          },
          {
            label: "Complete admission",
            description: "The school will explain the confirmed requirements and next steps for your child's stage.",
            icon: "check",
          },
        ],
      },
      {
        sectionKey: "stages",
        eyebrow: "Classes available",
        heading: "Stages at Treasure-Gold Academy",
        subheading: "We welcome enquiries for each stage of the school. Contact us to confirm availability.",
      },
      {
        sectionKey: "faq",
        eyebrow: "Questions",
        heading: "Frequently Asked Questions",
        subheading: "If your question is not answered here, please call or message the school.",
        items: [
          {
            label: "Which classes do you offer?",
            description:
              "We welcome enquiries for Nursery/Pre-School, Primary School (Grade 1–5) and Junior Secondary School (JSS 1–3).",
          },
          {
            label: "How do I start an admission enquiry?",
            description:
              "Complete the admission form on this page. A member of the school team will contact you using your preferred method.",
          },
          {
            label: "Can we visit the school?",
            description:
              "Yes. Arrange a visit by calling the school so the team can receive you and answer your questions.",
          },
          {
            label: "What does the school need from us?",
            description:
              "The school will confirm the current admission requirements for your child's stage during your conversation. Requirements can change, so please rely on the school's direct guidance.",
          },
          {
            label: "Do you offer transport?",
            description:
              "Please ask the school directly. Any transport arrangement must be confirmed by the school office before it is relied upon.",
          },
          {
            label: "Will my details be published?",
            description:
              "No. Enquiries are private and visible only to authorised school staff. Read our privacy policy for details.",
          },
        ],
      },
    ],
  },
  {
    slug: "life-at-school",
    title: "Life at School",
    seoTitle: "Life at School",
    seoDescription:
      "Photos and stories from everyday life at Treasure-Gold Academy — classroom learning, the computer room, school gatherings and more.",
    sections: [
      {
        sectionKey: "hero",
        eyebrow: "Life at school",
        heading: "Where Learning Feels Alive",
        subheading:
          "A look at the everyday moments that shape our community — lessons, play, the computer room, gatherings and celebrations.",
        imageUrl: "/images/school-gathering.jpg",
        imageAlt: "Pupils and staff at a Treasure-Gold Academy school gathering",
      },
      {
        sectionKey: "intro",
        eyebrow: "Our community",
        heading: "More Than Lessons",
        subheading: "School life is built around care, curiosity and character.",
        body: "Children learn in classrooms and beyond them — in the computer room, during play, at gatherings and through creative activities. Every photograph published here is approved for use by the school.\n\nIf you would like a photograph of your child removed from the website, please contact the school and we will act promptly.",
      },
    ],
  },
  {
    slug: "contact",
    title: "Contact",
    seoTitle: "Contact Us",
    seoDescription:
      "Contact Treasure-Gold Academy, Igoba, Akure North, Ondo State. Call 08067803626 or send a message.",
    sections: [
      {
        sectionKey: "hero",
        eyebrow: "Contact us",
        heading: "We Would Love to Hear From You",
        subheading:
          "Call, message or visit the school. Our team is happy to answer questions about admissions, school life or anything else.",
      },
      {
        sectionKey: "intro",
        eyebrow: "Get in touch",
        heading: "Send Us a Message",
        subheading:
          "Complete the form and the school team will respond. For admission enquiries, please use the admissions form so we can help you faster.",
      },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    seoTitle: "Privacy Policy",
    seoDescription:
      "How Treasure-Gold Academy collects, uses and protects information submitted through this website.",
    sections: [
      {
        sectionKey: "body",
        body: "Treasure-Gold Academy respects the privacy of parents, guardians and pupils who use this website.\n\n## Information we collect\nWe collect the information you choose to provide through our admission enquiry, online application and contact forms: your name, phone number, optional email address, your child's name, date of birth, gender, current or previous school, programme of interest and any health or other notes you choose to share. If you apply online, you may also upload a birth certificate, report card or other supporting document. We also record when you gave consent to be contacted.\n\n## Documents you upload\nSupporting documents are stored privately on the school's server. Only authorised admissions staff can open them, and every download is recorded. We do not publish them or share them with third parties.\n\n## Why we collect it\nWe use this information only to respond to your enquiry, process your child's application, confirm admission requirements, arrange a visit or continue a conversation you started with the school.\n\n## Who can see it\nEnquiries, applications and uploaded documents are stored securely and are available only to authorised school staff who need them. They are never published on the website or sold to third parties.\n\n## How long we keep it\nThe school retains enquiries and applications for as long as needed to handle the admission conversation or application and for a reasonable period afterwards. You may ask the school to delete your enquiry, application or documents at any time.\n\n## Your choices\nYou can ask us to correct or delete the information you submitted by calling the school. If a photograph of your child appears on this website and you would like it removed, contact the school and we will act promptly.\n\n## Contact\nFor any privacy question, please contact the school using the phone numbers on our contact page.",
      },
    ],
  },
  {
    slug: "news",
    title: "News & Updates",
    seoTitle: "News & Updates",
    seoDescription: "Announcements, events and notices from Treasure-Gold Academy.",
    sections: [
      {
        sectionKey: "hero",
        eyebrow: "News & updates",
        heading: "From the School",
        subheading: "Verified notices, events and stories from Treasure-Gold Academy.",
      },
    ],
  },
];

const programmes = [
  {
    name: "Nursery / Pre-School",
    slug: "nursery-pre-school",
    gradeRange: "Nursery – Pre-Primary",
    shortDescription:
      "A warm, structured start where young children build confidence, language and early learning skills through care and play.",
    fullDescription:
      "## A gentle beginning\nOur Nursery and Pre-School classes give children a secure, encouraging first experience of school. Teachers focus on spoken language, early literacy and numeracy, fine motor skills, and the social habits that help children learn happily with others.\n\n## How children learn\n- Guided play and hands-on activities\n- Songs, stories and conversation\n- Early reading and number work\n- Routines that build independence and confidence\n\n## Working with parents\nWe keep communication clear and regular, so parents know how their child is settling in and how to support learning at home. Speak with the school for the confirmed daily arrangements and current admission requirements.",
    imageUrl: "/images/classroom-activity.jpg",
    imageAlt: "Young pupils taking part in a classroom activity at Treasure-Gold Academy",
    displayOrder: 1,
    status: "PUBLISHED",
    seoTitle: "Nursery / Pre-School",
    seoDescription:
      "Nursery and Pre-School at Treasure-Gold Academy, Igoba, Akure North, Ondo State — a caring, structured start to school.",
  },
  {
    name: "Primary School",
    slug: "primary-school",
    gradeRange: "Grade 1–5",
    shortDescription:
      "A strong academic foundation with caring teaching, clear expectations and opportunities to grow in character and confidence.",
    fullDescription:
      "## Building strong foundations\nOur Primary programme develops reading, writing, mathematics and reasoning, alongside curiosity about the world. Lessons are planned to move from concrete understanding to confident independent work.\n\n## Beyond the textbook\n- Reading and comprehension practice\n- Number work and problem solving\n- Computer-room learning\n- Creative and practical activities\n- Character and responsibility\n\n## Support and challenge\nTeachers observe progress closely and give pupils feedback they can act on. Parents are partners in this work. Please speak with the school for the confirmed subject list, timetable and assessment arrangements.",
    imageUrl: "/images/students-group.jpg",
    imageAlt: "Primary pupils of Treasure-Gold Academy together in school uniform",
    displayOrder: 2,
    status: "PUBLISHED",
    seoTitle: "Primary School (Grade 1–5)",
    seoDescription:
      "Primary School Grade 1–5 at Treasure-Gold Academy — strong foundations in literacy, numeracy, character and confidence.",
  },
  {
    name: "Junior Secondary School",
    slug: "junior-secondary-school",
    gradeRange: "JSS 1–3",
    shortDescription:
      "Confident junior secondary learning that prepares pupils for senior secondary education with discipline, independence and purpose.",
    fullDescription:
      "## Growing independence\nJunior secondary pupils take more responsibility for their learning while still being known and supported by their teachers. The programme strengthens subject knowledge, study habits and clear communication.\n\n## A purposeful classroom\n- Subject teaching with guided practice\n- Note-taking and study skills\n- Computer-room learning\n- Group work and discussion\n- Character, leadership and service\n\n## Preparing for the next step\nOur aim is to help pupils move into senior secondary education with confidence and good habits. For the confirmed subject list, timetable and current admission arrangements, please speak with the school office.",
    imageUrl: "/images/computer-room.jpg",
    imageAlt: "Pupils learning with computers in the school computer room",
    displayOrder: 3,
    status: "PUBLISHED",
    seoTitle: "Junior Secondary School (JSS 1–3)",
    seoDescription:
      "Junior Secondary School JSS 1–3 at Treasure-Gold Academy, Igoba, Akure North, Ondo State.",
  },
];

const gallery = [
  {
    imageUrl: "/images/students-group.jpg",
    altText: "Pupils of Treasure-Gold Academy together in school uniform",
    caption: "Our school community together",
    category: "School Gathering",
    displayOrder: 1,
    featured: true,
  },
  {
    imageUrl: "/images/classroom-activity.jpg",
    altText: "Pupils engaged in a classroom activity at Treasure-Gold Academy",
    caption: "Learning together in class",
    category: "Classroom Activities",
    displayOrder: 2,
    featured: true,
  },
  {
    imageUrl: "/images/computer-room.jpg",
    altText: "Pupils learning with computers in the school computer room",
    caption: "Building digital confidence",
    category: "Computer Room",
    displayOrder: 3,
    featured: true,
  },
  {
    imageUrl: "/images/school-gathering.jpg",
    altText: "Pupils and staff at a Treasure-Gold Academy school gathering",
    caption: "Gathering as a school community",
    category: "Events & Celebrations",
    displayOrder: 4,
    featured: true,
  },
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

async function seedPages() {
  let created = 0;
  let updated = 0;

  for (const page of pages) {
    const existing = await prisma.page.findUnique({ where: { slug: page.slug } });
    const record =
      existing ??
      (await prisma.page.create({
        data: {
          slug: page.slug,
          title: page.title,
          seoTitle: page.seoTitle ?? null,
          seoDescription: page.seoDescription ?? null,
          status: "PUBLISHED",
          publishedAt: now,
        },
      }));

    if (existing) updated += 1;
    else created += 1;

    for (const [index, section] of page.sections.entries()) {
      const current = await prisma.pageSection.findUnique({
        where: { pageId_sectionKey: { pageId: record.id, sectionKey: section.sectionKey } },
      });

      const sectionRecord =
        current ??
        (await prisma.pageSection.create({
          data: {
            pageId: record.id,
            sectionKey: section.sectionKey,
            eyebrow: section.eyebrow ?? null,
            heading: section.heading ?? null,
            subheading: section.subheading ?? null,
            body: section.body ?? null,
            imageUrl: section.imageUrl ?? null,
            imageAlt: section.imageAlt ?? null,
            buttonLabel: section.buttonLabel ?? null,
            buttonUrl: section.buttonUrl ?? null,
            secondaryLabel: section.secondaryLabel ?? null,
            secondaryUrl: section.secondaryUrl ?? null,
            displayOrder: index,
            visible: true,
          },
        }));

      if (section.items?.length) {
        const itemCount = await prisma.sectionItem.count({ where: { sectionId: sectionRecord.id } });
        if (itemCount === 0) {
          for (const [itemIndex, item] of section.items.entries()) {
            await prisma.sectionItem.create({
              data: {
                sectionId: sectionRecord.id,
                label: item.label,
                description: item.description ?? null,
                icon: item.icon ?? null,
                displayOrder: itemIndex,
                visible: true,
              },
            });
          }
        }
      }
    }
  }

  console.log(`Pages: ${created} created, ${updated} already present (left untouched).`);
}

async function seedProgrammes() {
  let created = 0;
  for (const programme of programmes) {
    const existing = await prisma.programme.findUnique({ where: { slug: programme.slug } });
    if (existing) continue;
    await prisma.programme.create({ data: programme });
    created += 1;
  }
  console.log(`Programmes: ${created} created.`);
}

async function seedGallery() {
  let created = 0;
  for (const photo of gallery) {
    const existing = await prisma.galleryImage.findFirst({ where: { imageUrl: photo.imageUrl } });
    if (existing) continue;
    await prisma.galleryImage.create({
      data: {
        ...photo,
        published: true,
        assetId: null,
      },
    });
    created += 1;
  }
  console.log(`Gallery: ${created} photos created.`);
}

async function seedSettings() {
  await prisma.schoolSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      schoolName: "Treasure-Gold Academy",
      motto: "God Is Our Knowledge Instructor",
      address: "Igoba, Akure North, Ondo State, Nigeria",
      phonePrimary: "08067803626",
      phoneSecondary: "08060178426",
      whatsappNumber: "08067803626",
      officialEmail: null,
      openingHours: null,
      mapEmbedUrl: null,
      logoUrl: "/brand/tga-crest.png",
      defaultSeoTitle: "Treasure-Gold Academy | Igoba, Akure North, Ondo State",
      defaultSeoDescription:
        "A caring learning community committed to academic excellence, discipline, creativity, and values that prepare children for a brighter tomorrow.",
    },
    update: {},
  });
  console.log("Settings: ready (existing values kept).");
}

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL ?? "admin@treasuregoldacademy.com").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "ChangeMe!2026";
  const name = process.env.ADMIN_NAME ?? "School Administrator";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin: ${email} already exists — password left unchanged.`);
    return;
  }

  if (password.length < 10) {
    throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
  }

  await prisma.user.create({
    data: {
      name,
      email,
      role: "SUPER_ADMIN",
      active: true,
      passwordHash: await bcrypt.hash(password, 12),
    },
  });
  console.log(`Admin: created ${email}. Change the password after signing in.`);
}

/* -------------------------------------------------------------------------- */

async function main() {
  await seedSettings();
  await seedPages();
  await seedProgrammes();
  await seedGallery();
  await seedAdmin();

  console.log("\nSeed complete. No news posts, testimonials, fees or awards were invented.");
  console.log("Sign in at /admin/login with the ADMIN_EMAIL / ADMIN_PASSWORD from .env.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
