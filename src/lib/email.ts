import "server-only";

type EnquiryEmail = {
  parentName: string;
  phone: string;
  programmeOfInterest: string;
  preferredContactMethod: string;
  message?: string | null;
};

/**
 * Optional transactional email. Enquiries are always persisted and shown in
 * the admin dashboard, so a missing or failing email provider never loses a
 * submission.
 */
export async function sendEnquiryNotification(enquiry: EnquiryEmail): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.SCHOOL_NOTIFY_EMAIL;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !to || !from) return false;

  const lines = [
    "New admission enquiry from the Treasure-Gold Academy website.",
    "",
    `Parent/guardian: ${enquiry.parentName}`,
    `Phone: ${enquiry.phone}`,
    `Programme: ${enquiry.programmeOfInterest}`,
    `Preferred contact: ${enquiry.preferredContactMethod}`,
    enquiry.message ? `Message: ${enquiry.message}` : "",
    "",
    "Open the admin dashboard to view and manage this enquiry.",
  ].filter(Boolean);

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `New admission enquiry — ${enquiry.parentName}`,
        text: lines.join("\n"),
      }),
    });
    return response.ok;
  } catch (error) {
    console.error("Enquiry notification email failed", error);
    return false;
  }
}

export async function sendApplicationNotification(application: {
  reference: string;
  parentName: string;
  phone: string;
  childName: string;
  programmeOfInterest: string;
  documents: number;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.SCHOOL_NOTIFY_EMAIL;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !to || !from) return false;

  const lines = [
    "New online admission application from the Treasure-Gold Academy website.",
    "",
    `Reference: ${application.reference}`,
    `Parent/guardian: ${application.parentName}`,
    `Phone: ${application.phone}`,
    `Child: ${application.childName}`,
    `Programme: ${application.programmeOfInterest}`,
    `Supporting documents: ${application.documents}`,
    "",
    "Sign in to the admin dashboard to review the application and its documents.",
  ];

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `New admission application — ${application.reference}`,
        text: lines.join("\n"),
      }),
    });
    return response.ok;
  } catch (error) {
    console.error("Application notification email failed", error);
    return false;
  }
}
