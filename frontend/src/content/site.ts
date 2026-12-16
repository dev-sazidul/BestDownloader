import { ClipboardPaste, Download, Laptop, Link2, ListVideo, LockKeyhole, Monitor, Smartphone, Tablet, Timer, type LucideIcon } from 'lucide-react';

export type FaqItem = { question: string; answer: string };

export const homeFaq: FaqItem[] = [
  {
    question: 'How do I download a public Facebook, YouTube, or TikTok video?',
    answer: 'Copy the public video, Reel, or Short link from Facebook, YouTube, or TikTok, paste it into the input box on this page, and select Find Video. Choose one of the available qualities returned by the source and click Download to stream the file through your browser.',
  },
  {
    question: 'Is ReelFetch free?',
    answer: 'Yes, ReelFetch is free to use. There are no paywalls, subscriptions, or fees to look up a public video link and download an available file.',
  },
  {
    question: 'Do I need an account to download?',
    answer: 'No account or sign-up is required. You can paste a public link and download directly in your browser without registering or sharing personal credentials.',
  },
  {
    question: 'Which platforms are available, and which are coming soon?',
    answer: 'Facebook, YouTube, and TikTok public videos are currently Available. Instagram, X, Pinterest, and Reddit are marked Coming Soon because they currently restrict unauthenticated server lookups or require login.',
  },
  {
    question: 'What video quality will I get?',
    answer: 'ReelFetch only lists the real qualities that the source platform returns for that specific video, up to 2160p when provided. Missing or higher resolutions are never faked or upscaled; if only one stream is available, Original / Best available is offered.',
  },
  {
    question: 'Can I download private or login-only videos?',
    answer: 'No. ReelFetch does not log into source platforms or bypass access controls, so private accounts, login-only posts, deleted videos, and restricted streams cannot be downloaded.',
  },
  {
    question: 'Where is the downloaded file saved?',
    answer: 'Files stream directly to your browser’s default Downloads folder on desktop and Android. On iPhone using Safari, downloaded videos are saved in the Files app under Downloads rather than directly in the Photos gallery.',
  },
  {
    question: 'Is it legal to download videos?',
    answer: 'Only download videos that you own, created yourself, or have permission from the rights holder to save for personal offline viewing. Always respect copyright laws and the terms of service of the source platform.',
  },
];

export const moreFaq: FaqItem[] = [
  {
    question: 'Is there a maximum file size limit?',
    answer: 'Yes. Individual downloads are capped at 512 MB so server transfers remain reliable and responsive for all users.',
  },
  {
    question: 'Do I need to install any apps or browser extensions?',
    answer: 'No. ReelFetch works directly in your mobile or desktop web browser. You can also optionally install it as a Progressive Web App (PWA) from your browser menu for quick access.',
  },
  {
    question: 'Does ReelFetch store copies of downloaded videos?',
    answer: 'No. ReelFetch does not keep a media library. Temporary server files created during stream preparation are deleted immediately after your download completes or fails.',
  },
  {
    question: 'Why did my video link return an error or timeout?',
    answer: 'Verify that the URL starts with https:// or http://, belongs to an active supported platform, and is publicly viewable without signing in. Temporary platform rate limits or videos over 512 MB can also trigger an error.',
  },
];

export const steps: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Link2, title: 'Copy the video link', text: 'Copy the public URL of a video, Reel, or Short from a supported platform such as Facebook, YouTube, or TikTok.' },
  { icon: ClipboardPaste, title: 'Paste and find video', text: 'Paste the link into the box above and choose Find Video to see the qualities that source returns.' },
  { icon: Download, title: 'Save a listed file', text: 'Choose one of the listed qualities and download it directly through your browser.' },
];

export const features: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Link2, title: 'Direct platform pages', text: 'Use the downloader on the homepage or directly on each active platform guide page.' },
  { icon: Smartphone, title: 'Mobile & desktop ready', text: 'Clean, responsive interface designed for iPhone, Android, tablets, and desktop browsers.' },
  { icon: ListVideo, title: 'Genuine quality options', text: 'Lists only the resolutions the source actually provides, merging video and audio into MP4 when needed.' },
  { icon: Timer, title: 'Native browser streaming', text: 'Files stream directly through your browser download manager without buffering large videos in page memory.' },
  { icon: Monitor, title: 'Zero installation needed', text: 'Runs 100% online in your browser, with optional PWA home-screen support.' },
  { icon: LockKeyhole, title: 'No account required', text: 'Check public links without registering. Temporary files are removed after transfer. See our Privacy Policy for analytics and ad details.' },
];

export const devices: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Smartphone, title: 'Android phones', text: 'Use Chrome or another modern mobile browser. Saved files appear in your Downloads folder.' },
  { icon: Smartphone, title: 'iPhone', text: 'Safari streams downloads to the Files app (Downloads folder) on iOS.' },
  { icon: Tablet, title: 'Tablets', text: 'Uses the full responsive layout in Safari or Chrome with no separate app required.' },
  { icon: Laptop, title: 'Desktop browsers', text: 'Check links and download MP4 files directly in Chrome, Firefox, Edge, or Safari.' },
];
