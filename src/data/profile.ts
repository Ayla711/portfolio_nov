import type { ImageMetadata } from "astro";
import portrait from "../assets/projects/profile/headshot.png";

export const profileData = {
  name: "Yuanqian (Ayla) Liu",
  focus: ["UX", "Full Stack Development"],
  statement: {
    lead: "I design user experiences",
    action: "and build",
    product: "full-stack web apps.",
  },
  availability: "Open to internships & full-time roles",
  about: {
    greeting: "Hi, I’m",
    preferredName: "Ayla",
    field: "HCI & Information Science",
    program: {
      label: "MSI @ UMich",
      url: "https://www.si.umich.edu/programs/master-science-information",
    },
    // Replace the imported photo above to update the sidebar portrait.
    portrait: portrait as ImageMetadata | undefined,
    portraitAlt: "Yuanqian (Ayla) Liu smiling in a portrait.",
    portraitPosition: "50% 50%",
  },
} as const;
