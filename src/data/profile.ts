import type { ImageMetadata } from "astro";
import portrait from "../assets/projects/profile/headshot.png";

export const profileData = {
  name: "Yuanqian (Ayla) Liu",
  statement:
    "I design and build apps, wearables, and interactive prototypes, then study how people use them.",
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
