/* Azz Page — configuration.
   Fill botToken + chatId (see setup.html) and this page starts delivering
   every submitted detail card to your Telegram chat. */
window.PAGE_CFG = {
  /* --- Telegram delivery --- */
  botToken: "",                 // e.g. "123456789:AA..."  (from @BotFather)
  chatId:   "",                 // your numeric chat id (from @userinfobot)
  relayUrl: "",                 // OPTIONAL Cloudflare Worker URL that hides the token (worker/relay.js)
  relaySecret: "",              // shared secret for the relay (any long random string)

  /* --- Profile (all editable in-app via EDIT MODE, ?admin=1) --- */
  profile: {
    name: "Your Page",
    handle: "@yourhandle",
    bio: "Creator · Photographer · Small business\nDM or fill the card below and I reply fast.",
    avatar: "",                       // optional image URL; empty = generated monogram
    stats: { posts: 128, followers: 12400, following: 310 },
    verified: false,
    links: [                          // buttons under the bio
      { label: "WhatsApp", url: "" },
      { label: "YouTube", url: "" },
      { label: "Portfolio", url: "" }
    ]
  },

  /* --- Detail card fields (what visitors fill; delivered to Telegram) ---
     type: text | tel | email | url | select | textarea     (password is NOT supported) */
  fields: [
    { key: "name",    label: "Full name",        type: "text",  required: true,  placeholder: "e.g. Arbaz Khan" },
    { key: "handle",  label: "Instagram handle", type: "text",  required: true,  placeholder: "@username" },
    { key: "phone",   label: "Phone / WhatsApp", type: "tel",   required: true,  placeholder: "+91 …" },
    { key: "email",   label: "Email",            type: "email", required: false, placeholder: "you@mail.com" },
    { key: "city",    label: "City",             type: "text",  required: false, placeholder: "Bhilwara" },
    { key: "topic",   label: "What is this about?", type: "select", required: true,
      options: ["Collab", "Order / booking", "Question", "Feedback", "Other"] },
    { key: "message", label: "Details",          type: "textarea", required: true, placeholder: "Write everything here…" }
  ],

  /* --- Behaviour --- */
  unlockAfterSubmit: true,   // reveal the links block only after a card is delivered
  maxPerDay: 5,              // per-browser daily cap
  cooldownSec: 20,           // seconds between submits
  adminPin: "1234",          // change this; used for ?admin=1 owner view (stored locally, never sent anywhere)
  theme: "sunset"            // sunset | ocean | mono
};
